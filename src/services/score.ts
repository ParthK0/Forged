import { db } from "@/db";
import { initDb } from "@/db/init";
import { tasks, completions } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { getStreakBadge } from "@/lib/score";

export async function calculateGlobalScore() {
  await initDb();

  // 1. Get count of on-time completions (10 XP each)
  const [completionCountRes] = await db
    .select({
      count: sql<number>`count(*)`,
    })
    .from(completions)
    .where(eq(completions.onTime, true));

  const totalCompletions = Number(completionCountRes?.count || 0);

  // 2. Get max best streak and milestone sum for habits
  const habitStatsRes = await db
    .select({
      maxBestStreak: sql<number>`COALESCE(MAX(${tasks.bestStreak}), 0)`,
      milestoneXP: sql<number>`COALESCE(SUM(FLOOR(${tasks.streakCount} / 7) * 2), 0)`,
    })
    .from(tasks)
    .where(eq(tasks.type, "habit"));

  const bestStreak = Number(habitStatsRes[0]?.maxBestStreak || 0);
  const milestoneXP = Number(habitStatsRes[0]?.milestoneXP || 0);

  const score = totalCompletions * 10 + milestoneXP;
  const badge = getStreakBadge(bestStreak);

  return {
    score: Math.max(0, score),
    bestStreak,
    badge,
  };
}
