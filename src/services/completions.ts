import { db } from "@/db";
import { initDb } from "@/db/init";
import { tasks, completions } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";

export async function toggleTaskCompletion(taskId: string, onTime: boolean = true) {
  await initDb();

  return await db.transaction(async (tx) => {
    const [task] = await tx.select().from(tasks).where(eq(tasks.id, taskId));
    if (!task) {
      throw new Error("Task not found");
    }

    const isCompleting = !task.completed;
    const todayStr = new Date().toISOString().split("T")[0];

    // Idempotency check for daily habit completions
    if (isCompleting) {
      const existingToday = await tx
        .select()
        .from(completions)
        .where(
          and(
            eq(completions.taskId, taskId),
            sql`DATE(${completions.completedAt}) = DATE(${todayStr})`
          )
        );

      if (existingToday.length > 0 && task.type === "habit") {
        // Already completed today, return existing state to prevent duplicate score
        return {
          task,
          completion: existingToday[0],
          alreadyCompletedToday: true,
          parentAutoCompleted: false,
          isStreakMilestone: false,
        };
      }
    }

    let newStreakCount = task.streakCount;
    let newBestStreak = task.bestStreak;

    if (isCompleting && task.type === "habit") {
      newStreakCount += 1;
      if (newStreakCount > newBestStreak) {
        newBestStreak = newStreakCount;
      }
    } else if (!isCompleting && task.type === "habit" && newStreakCount > 0) {
      newStreakCount -= 1;
    }

    // 1. Update target task
    const [updatedTask] = await tx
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
      [completionRecord] = await tx
        .insert(completions)
        .values({
          taskId,
          onTime,
        })
        .returning();
    } else {
      // Remove latest completion entry if unchecking
      await tx
        .delete(completions)
        .where(
          and(
            eq(completions.taskId, taskId),
            sql`DATE(${completions.completedAt}) = DATE(${todayStr})`
          )
        );
    }

    // 3. Recursive parent completion rollup check
    let currentParentId = updatedTask.parentTaskId;
    let parentAutoCompleted = false;

    while (currentParentId) {
      const siblings = await tx
        .select()
        .from(tasks)
        .where(eq(tasks.parentTaskId, currentParentId));

      const allSiblingsCompleted =
        siblings.length > 0 && siblings.every((s) => s.completed);

      const [parentTask] = await tx
        .select()
        .from(tasks)
        .where(eq(tasks.id, currentParentId));

      if (!parentTask) break;

      if (allSiblingsCompleted && !parentTask.completed) {
        await tx
          .update(tasks)
          .set({ completed: true, updatedAt: new Date() })
          .where(eq(tasks.id, currentParentId));
        parentAutoCompleted = true;
      } else if (!allSiblingsCompleted && parentTask.completed) {
        await tx
          .update(tasks)
          .set({ completed: false, updatedAt: new Date() })
          .where(eq(tasks.id, currentParentId));
      }

      currentParentId = parentTask.parentTaskId;
    }

    return {
      task: updatedTask,
      completion: completionRecord,
      parentAutoCompleted,
      isStreakMilestone: newStreakCount > 0 && newStreakCount % 7 === 0,
    };
  });
}
