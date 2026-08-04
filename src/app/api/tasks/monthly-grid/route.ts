import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { initDb } from "@/db/init";
import { tasks, completions } from "@/db/schema";
import { eq, and, inArray, gte, lte } from "drizzle-orm";
import { sql } from "drizzle-orm";

export async function GET(req: NextRequest) {
  try {
    await initDb();
    const url = new URL(req.url);
    const month = url.searchParams.get("month"); // YYYY-MM
    if (!month) {
      return NextResponse.json(
        { error: "month query param required (YYYY-MM)" },
        { status: 400 }
      );
    }

    // 1. Get monthly tasks for this month
    const monthlyTasks = await db
      .select()
      .from(tasks)
      .where(
        and(eq(tasks.taskScope, "monthly"), eq(tasks.monthScope, month))
      );

    // 2. Get completions for these tasks directly from DB
    const taskIds = monthlyTasks.map((t) => t.id);
    const completionMap: Record<string, string[]> = {};
    const timeLogMap: Record<string, Record<string, number>> = {};

    if (taskIds.length > 0) {
      const [yearStr, monthStr] = month.split("-");
      const startDate = new Date(parseInt(yearStr), parseInt(monthStr) - 1, 1);
      const endDate = new Date(parseInt(yearStr), parseInt(monthStr), 0, 23, 59, 59);
      const startDateStr = `${month}-01`;
      const endDateStr = `${month}-${String(endDate.getDate()).padStart(2, "0")}`;

      const filteredCompletions = await db
        .select()
        .from(completions)
        .where(
          and(
            inArray(completions.taskId, taskIds),
            gte(completions.completedAt, startDate),
            lte(completions.completedAt, endDate)
          )
        );

      filteredCompletions.forEach((c) => {
        const dateStr = new Date(c.completedAt).toISOString().split("T")[0];
        if (!completionMap[c.taskId]) {
          completionMap[c.taskId] = [];
        }
        if (!completionMap[c.taskId].includes(dateStr)) {
          completionMap[c.taskId].push(dateStr);
        }
      });

      // 3. Fetch time logs for these tasks and this month
      const taskIdList = taskIds.map((id) => `'${id}'`).join(", ");
      const timeLogs = await db.execute(
        sql.raw(
          `SELECT task_id, log_date, minutes FROM habit_time_logs
           WHERE task_id IN (${taskIdList})
             AND log_date >= '${startDateStr}'
             AND log_date <= '${endDateStr}'`
        )
      );

      (timeLogs.rows as { task_id: string; log_date: string; minutes: number }[]).forEach((row) => {
        if (!timeLogMap[row.task_id]) timeLogMap[row.task_id] = {};
        timeLogMap[row.task_id][row.log_date] = row.minutes;
      });

      // Auto-default past completed days (dateStr < todayStr) without time log to 0 for active tasks
      const todayStr = new Date().toISOString().split("T")[0];
      monthlyTasks.forEach((t) => {
        if (!timeLogMap[t.id]) timeLogMap[t.id] = {};

        let startDay = 1;
        if (t.createdAt) {
          const cDate = new Date(t.createdAt);
          const cYear = cDate.getFullYear();
          const cMonth = String(cDate.getMonth() + 1).padStart(2, "0");
          const cKey = `${cYear}-${cMonth}`;

          if (cKey === month) {
            startDay = cDate.getDate();
          } else if (cKey > month) {
            startDay = 999;
          }
        }

        const [yStr, mStr] = month.split("-");
        const maxDay = new Date(parseInt(yStr), parseInt(mStr), 0).getDate();
        for (let d = startDay; d <= maxDay; d++) {
          const dayStr = `${month}-${String(d).padStart(2, "0")}`;
          if (dayStr < todayStr && timeLogMap[t.id][dayStr] === undefined) {
            timeLogMap[t.id][dayStr] = 0;
          }
        }
      });
    }

    // 4. Calculate completion stats
    const [yearStr, monthStr] = month.split("-");
    const daysInMonth = new Date(
      parseInt(yearStr),
      parseInt(monthStr),
      0
    ).getDate();
    const today = new Date();
    const todayStr = today.toISOString().split("T")[0];
    const isCurrentMonth = month === todayStr.substring(0, 7);
    const daysSoFar = isCurrentMonth ? today.getDate() : daysInMonth;

    let totalPossible = 0;
    monthlyTasks.forEach((t) => {
      let startDay = 1;
      if (t.createdAt) {
        const cDate = new Date(t.createdAt);
        const cYear = cDate.getFullYear();
        const cMonth = String(cDate.getMonth() + 1).padStart(2, "0");
        const cKey = `${cYear}-${cMonth}`;

        if (cKey === month) {
          startDay = cDate.getDate();
        } else if (cKey > month) {
          startDay = 999; // didn't exist yet in this past month
        }
      }

      const taskEligibleDays = Math.max(0, daysSoFar - (startDay - 1));
      totalPossible += taskEligibleDays;
    });

    let totalCompleted = 0;
    Object.values(completionMap).forEach((dates) => {
      totalCompleted += dates.filter((d) => d >= `${month}-01` && d <= `${month}-${String(daysInMonth).padStart(2, "0")}`).length;
    });

    const overallPercent =
      totalPossible > 0 ? Math.round((totalCompleted / totalPossible) * 100) : 0;

    // Today's completion rate
    let todayEligibleHabits = 0;
    let todayCompletedHabits = 0;

    if (isCurrentMonth) {
      const todayDay = today.getDate();
      monthlyTasks.forEach((t) => {
        let startDay = 1;
        if (t.createdAt) {
          const cDate = new Date(t.createdAt);
          const cYear = cDate.getFullYear();
          const cMonth = String(cDate.getMonth() + 1).padStart(2, "0");
          if (`${cYear}-${cMonth}` === month) startDay = cDate.getDate();
        }
        if (todayDay >= startDay) {
          todayEligibleHabits++;
          const completionsForTask = completionMap[t.id] || [];
          if (completionsForTask.includes(todayStr)) {
            todayCompletedHabits++;
          }
        }
      });
    }

    const todayPercent =
      todayEligibleHabits > 0
        ? Math.round((todayCompletedHabits / todayEligibleHabits) * 100)
        : 0;

    return NextResponse.json({
      tasks: monthlyTasks,
      completions: completionMap,
      timeLogs: timeLogMap,
      stats: {
        overallPercent,
        todayPercent,
        totalTasks: monthlyTasks.length,
        daysInMonth,
        daysSoFar,
      },
    });
  } catch (error) {
    console.error("GET /api/tasks/monthly-grid error:", error);
    return NextResponse.json(
      { error: "Failed to fetch monthly grid" },
      { status: 500 }
    );
  }
}

