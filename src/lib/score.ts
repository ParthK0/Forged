export interface StreakBadge {
  label: string;
  color: string;
  bgColor: string;
  icon: string;
}

export function getStreakBadge(streakCount: number): StreakBadge {
  if (streakCount >= 365) {
    return { label: "Legendary", color: "#ec4899", bgColor: "rgba(236, 72, 153, 0.15)", icon: "👑" };
  }
  if (streakCount >= 90) {
    return { label: "Unstoppable", color: "#a855f7", bgColor: "rgba(168, 85, 247, 0.15)", icon: "⚡" };
  }
  if (streakCount >= 30) {
    return { label: "Locked In", color: "#3b82f6", bgColor: "rgba(59, 130, 246, 0.15)", icon: "🔥" };
  }
  if (streakCount >= 7) {
    return { label: "Consistent", color: "#10b981", bgColor: "rgba(16, 185, 129, 0.15)", icon: "🌱" };
  }
  return { label: "Getting Started", color: "#6b7280", bgColor: "rgba(107, 114, 128, 0.15)", icon: "🎯" };
}

export function computeGlobalScore(
  completionsList: { onTime: boolean }[],
  tasksList: { type: string; streakCount: number; bestStreak: number }[]
) {
  let score = 0;
  let maxBestStreak = 0;

  // +10 on-time completions
  completionsList.forEach((c) => {
    if (c.onTime) score += 10;
  });

  // +2 per 7-day milestone
  tasksList.forEach((t) => {
    if (t.bestStreak > maxBestStreak) {
      maxBestStreak = t.bestStreak;
    }
    if (t.type === "habit" && t.streakCount >= 7) {
      const milestones = Math.floor(t.streakCount / 7);
      score += milestones * 2;
    }
  });

  const badge = getStreakBadge(maxBestStreak);

  return {
    score: Math.max(0, score),
    bestStreak: maxBestStreak,
    badge,
  };
}
