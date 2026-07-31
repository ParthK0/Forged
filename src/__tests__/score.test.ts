import { describe, it, expect } from "vitest";
import { getStreakBadge, computeGlobalScore } from "@/lib/score";

describe("Score & Badges", () => {
  it("returns correct badges for streak milestones", () => {
    expect(getStreakBadge(0).label).toBe("Getting Started");
    expect(getStreakBadge(7).label).toBe("Consistent");
    expect(getStreakBadge(30).label).toBe("Locked In");
    expect(getStreakBadge(90).label).toBe("Unstoppable");
    expect(getStreakBadge(365).label).toBe("Legendary");
  });

  it("calculates global score accurately", () => {
    const completions = [{ onTime: true }, { onTime: true }, { onTime: false }];
    const tasks = [
      { type: "habit", streakCount: 14, bestStreak: 14 },
      { type: "task", streakCount: 0, bestStreak: 0 },
    ];

    const result = computeGlobalScore(completions, tasks);
    expect(result.score).toBe(24); // 20 from on-time completions + 4 from 2x 7-day milestone
    expect(result.bestStreak).toBe(14);
    expect(result.badge.label).toBe("Consistent");
  });
});
