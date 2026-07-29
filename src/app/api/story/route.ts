import { NextResponse } from "next/server";
import { db } from "@/db";
import { initDb } from "@/db/init";
import { tasks, completions } from "@/db/schema";

export async function GET() {
  try {
    await initDb();
    const allTasks = await db.select().from(tasks);
    const allCompletions = await db.select().from(completions);

    const completedTasks = allTasks.filter((t) => t.completed);
    const activeHabits = allTasks.filter((t) => t.type === "habit" && t.streakCount > 0);

    const dateStr = new Date().toLocaleDateString("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
    });

    let storyText = `Today is ${dateStr}. `;

    if (completedTasks.length === 0) {
      storyText += "You are standing at the starting line. Pick your first high-impact task to forge momentum!";
    } else {
      storyText += `You have conquered ${completedTasks.length} task(s) so far. `;
      if (activeHabits.length > 0) {
        const topHabit = activeHabits[0];
        storyText += `Your habit '${topHabit.title}' is blazing with a ${topHabit.streakCount}-day streak! `;
      }
      storyText += "Keep the momentum going to achieve maximum productivity!";
    }

    return NextResponse.json({ story: storyText });
  } catch (error) {
    return NextResponse.json({ story: "Welcome to Forged. Track tasks, decompose projects, and conquer your goals." });
  }
}
