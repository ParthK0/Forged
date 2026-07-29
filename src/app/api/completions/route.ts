import { NextResponse } from "next/server";
import { db } from "@/db";
import { initDb } from "@/db/init";
import { tasks, completions } from "@/db/schema";
import { eq, and } from "drizzle-orm";

export async function POST(req: Request) {
  try {
    await initDb();
    const { taskId, onTime = true } = await req.json();

    if (!taskId) {
      return NextResponse.json({ error: "taskId is required" }, { status: 400 });
    }

    const [task] = await db.select().from(tasks).where(eq(tasks.id, taskId));
    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    const isCompleting = !task.completed;

    let newStreakCount = task.streakCount;
    let newBestStreak = task.bestStreak;

    if (isCompleting && task.type === "habit") {
      newStreakCount += 1;
      if (newStreakCount > newBestStreak) {
        newBestStreak = newStreakCount;
      }
    }

    // 1. Update target task
    const [updatedTask] = await db
      .update(tasks)
      .set({
        completed: isCompleting,
        streakCount: newStreakCount,
        bestStreak: newBestStreak,
        updatedAt: new Date(),
      })
      .where(eq(tasks.id, taskId))
      .returning();

    // 2. Insert completion log if completing
    let completionRecord = null;
    if (isCompleting) {
      [completionRecord] = await db
        .insert(completions)
        .values({
          taskId,
          onTime,
        })
        .returning();
    }

    // 3. Parent completion rollup check
    let parentAutoCompleted = false;
    if (updatedTask.parentTaskId) {
      const siblings = await db
        .select()
        .from(tasks)
        .where(eq(tasks.parentTaskId, updatedTask.parentTaskId));

      const allSiblingsCompleted = siblings.length > 0 && siblings.every((s) => s.completed);

      if (allSiblingsCompleted) {
        await db
          .update(tasks)
          .set({ completed: true, updatedAt: new Date() })
          .where(eq(tasks.id, updatedTask.parentTaskId));
        parentAutoCompleted = true;
      } else {
        await db
          .update(tasks)
          .set({ completed: false, updatedAt: new Date() })
          .where(eq(tasks.id, updatedTask.parentTaskId));
      }
    }

    return NextResponse.json({
      task: updatedTask,
      completion: completionRecord,
      parentAutoCompleted,
      isStreakMilestone: newStreakCount > 0 && newStreakCount % 7 === 0,
    });
  } catch (error) {
    console.error("POST /api/completions error:", error);
    return NextResponse.json({ error: "Failed to process completion" }, { status: 500 });
  }
}
