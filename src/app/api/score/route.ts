import { NextResponse } from "next/server";
import { db } from "@/db";
import { initDb } from "@/db/init";
import { tasks, completions } from "@/db/schema";
import { computeGlobalScore } from "@/lib/score";

export async function GET() {
  try {
    await initDb();
    const allTasks = await db.select().from(tasks);
    const allCompletions = await db.select().from(completions);

    const scoreData = computeGlobalScore(allCompletions, allTasks);
    return NextResponse.json(scoreData);
  } catch (error) {
    console.error("GET /api/score error:", error);
    return NextResponse.json({
      score: 0,
      bestStreak: 0,
      badge: { label: "Getting Started", color: "#6b7280", bgColor: "rgba(107, 114, 128, 0.15)", icon: "🎯" },
    });
  }
}
