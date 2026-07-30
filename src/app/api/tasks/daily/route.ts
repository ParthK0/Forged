import { NextResponse } from "next/server";
import { db } from "@/db";
import { initDb } from "@/db/init";
import { tasks } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";

export async function GET() {
  try {
    await initDb();
    const today = new Date().toISOString().split("T")[0];
    const currentMonth = today.substring(0, 7); // YYYY-MM

    // 1. Monthly habits active for this month
    const monthlyHabits = await db
      .select()
      .from(tasks)
      .where(
        and(eq(tasks.taskScope, "monthly"), eq(tasks.monthScope, currentMonth))
      );

    // 2. Daily tasks: deadlineType="on" AND dueDate = today
    const onDateTasks = await db
      .select()
      .from(tasks)
      .where(
        and(
          eq(tasks.taskScope, "daily"),
          eq(tasks.deadlineType, "on"),
          eq(tasks.dueDate, today)
        )
      );

    // 3. Daily tasks: deadlineType="by" AND dueDate >= today (deadline countdown)
    const byDeadlineTasks = await db
      .select()
      .from(tasks)
      .where(
        and(
          eq(tasks.taskScope, "daily"),
          eq(tasks.deadlineType, "by"),
          sql`${tasks.completed} = false`
        )
      );

    // Filter to only include tasks where dueDate >= today
    const filteredByTasks = byDeadlineTasks.filter(
      (t) => t.dueDate && t.dueDate >= today
    );

    return NextResponse.json({
      monthlyHabits,
      onDateTasks,
      deadlineTasks: filteredByTasks,
      today,
      currentMonth,
    });
  } catch (error) {
    console.error("GET /api/tasks/daily error:", error);
    return NextResponse.json(
      { error: "Failed to fetch daily tasks" },
      { status: 500 }
    );
  }
}
