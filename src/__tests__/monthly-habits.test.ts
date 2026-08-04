import { describe, it, expect } from "vitest";
import { resolveHabitTimeLog, computeMonthlyHabitStats } from "@/lib/monthly-habits";

describe("Monthly Habits Time Log Auto-Zero Defaulting", () => {
  const taskId = "task-1";
  const todayStr = "2026-08-04";
  const createdAt = "2026-08-01";

  it("returns explicit logged minutes if present", () => {
    const timeLogMap = { "task-1": { "2026-08-02": 45 } };
    const res = resolveHabitTimeLog(taskId, "2026-08-02", timeLogMap, todayStr, createdAt);
    expect(res.minutes).toBe(45);
    expect(res.isExplicit).toBe(true);
    expect(res.isAutoZero).toBe(false);
  });

  it("considers past unlogged completed day as 0 minutes", () => {
    const timeLogMap = {};
    // August 2nd is in the past relative to August 4th
    const res = resolveHabitTimeLog(taskId, "2026-08-02", timeLogMap, todayStr, createdAt);
    expect(res.minutes).toBe(0);
    expect(res.isExplicit).toBe(false);
    expect(res.isAutoZero).toBe(true);
  });

  it("does not auto-zero future days", () => {
    const timeLogMap = {};
    // August 5th is in the future relative to August 4th
    const res = resolveHabitTimeLog(taskId, "2026-08-05", timeLogMap, todayStr, createdAt);
    expect(res.minutes).toBe(0);
    expect(res.isExplicit).toBe(false);
    expect(res.isAutoZero).toBe(false);
  });

  it("does not auto-zero days before task creation date", () => {
    const timeLogMap = {};
    // August 1st task creation date; July 31st is before creation
    const res = resolveHabitTimeLog(taskId, "2026-07-31", timeLogMap, todayStr, createdAt);
    expect(res.minutes).toBe(0);
    expect(res.isAutoZero).toBe(false);
  });

  it("computes monthly habit stats including auto-zero days", () => {
    const tasks = [{ id: "task-1", createdAt: "2026-08-01", lifeArea: "coding" }];
    const timeLogMap = { "task-1": { "2026-08-01": 30 } };
    // Days 2 and 3 are past completed days without log -> auto 0 (2 days)
    const stats = computeMonthlyHabitStats(tasks, timeLogMap, "2026-08", todayStr);
    expect(stats.totalLoggedMinutes).toBe(30);
    expect(stats.autoZeroCount).toBe(2);
  });
});
