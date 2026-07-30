import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { initDb } from "@/db/init";
import { tasks, completions } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";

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

    // 2. Get completions for these tasks
    const taskIds = monthlyTasks.map((t) => t.id);
    const completionMap: Record<string, string[]> = {};

    if (taskIds.length > 0) {
      const allCompletions = await db.select().from(completions);
      
      // Filter to only completions for our monthly tasks
      const relevantCompletions = allCompletions.filter((c) =>
        taskIds.includes(c.taskId)
      );

      relevantCompletions.forEach((c) => {
        const dateStr = new Date(c.completedAt).toISOString().split("T")[0];
        if (!completionMap[c.taskId]) {
          completionMap[c.taskId] = [];
        }
        if (!completionMap[c.taskId].includes(dateStr)) {
          completionMap[c.taskId].push(dateStr);
        }
      });
    }

    // 3. Calculate completion stats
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

    let totalPossible = monthlyTasks.length * daysSoFar;
    let totalCompleted = 0;
    Object.values(completionMap).forEach((dates) => {
      totalCompleted += dates.filter((d) => d >= `${month}-01` && d <= `${month}-${String(daysInMonth).padStart(2, "0")}`).length;
    });

    const overallPercent =
      totalPossible > 0 ? Math.round((totalCompleted / totalPossible) * 100) : 0;

    // Today's completion
    let todayCompleted = 0;
    if (isCurrentMonth) {
      Object.values(completionMap).forEach((dates) => {
        if (dates.includes(todayStr)) todayCompleted++;
      });
    }
    const todayPercent =
      monthlyTasks.length > 0
        ? Math.round((todayCompleted / monthlyTasks.length) * 100)
        : 0;

    return NextResponse.json({
      tasks: monthlyTasks,
      completions: completionMap,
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
