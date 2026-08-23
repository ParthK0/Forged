import { describe, it, expect } from "vitest";
import {
  formatMinutes,
  formatDisplayDate,
  generateDateRange,
  buildTimelineSeries,
} from "@/lib/timeline";

describe("Timeline Helper Utilities", () => {
  it("formats minutes into readable hour and minute strings", () => {
    expect(formatMinutes(0)).toBe("0m");
    expect(formatMinutes(45)).toBe("45m");
    expect(formatMinutes(60)).toBe("1h");
    expect(formatMinutes(135)).toBe("2h 15m");
  });

  it("formats YYYY-MM-DD into short display dates", () => {
    expect(formatDisplayDate("2026-08-01")).toBe("Aug 1");
    expect(formatDisplayDate("2026-08-23")).toBe("Aug 23");
    expect(formatDisplayDate("2026-09-05")).toBe("Sep 5");
  });

  it("generates complete continuous date range from 1 Aug across months into future", () => {
    const dates = generateDateRange("2026-08-01", "2026-08-05");
    expect(dates).toEqual([
      "2026-08-01",
      "2026-08-02",
      "2026-08-03",
      "2026-08-04",
      "2026-08-05",
    ]);

    // Cross-month continuous sequence (Aug to Sep)
    const crossMonthDates = generateDateRange("2026-08-30", "2026-09-02");
    expect(crossMonthDates).toEqual([
      "2026-08-30",
      "2026-08-31",
      "2026-09-01",
      "2026-09-02",
    ]);
  });

  it("builds aggregated timeline series with peak day, active count, and breakdowns", () => {
    const rawLogs = [
      { taskId: "t1", title: "Coding Habit", lifeArea: "coding", date: "2026-08-01", minutes: 60 },
      { taskId: "t2", title: "Gym Workout", lifeArea: "fitness", date: "2026-08-01", minutes: 45 },
      { taskId: "t1", title: "Coding Habit", lifeArea: "coding", date: "2026-08-03", minutes: 120 },
    ];

    const result = buildTimelineSeries("2026-08-01", "2026-08-04", rawLogs);

    expect(result.timeline).toHaveLength(4);
    // Day 1 (Aug 1): 60 + 45 = 105 mins
    expect(result.timeline[0].totalMinutes).toBe(105);
    expect(result.timeline[0].hours).toBe(1.75);
    expect(result.timeline[0].habitsCount).toBe(2);
    expect(result.timeline[0].breakdown).toHaveLength(2);

    // Day 2 (Aug 2): 0 mins (seamless gap fill)
    expect(result.timeline[1].totalMinutes).toBe(0);

    // Day 3 (Aug 3): 120 mins (peak day)
    expect(result.timeline[2].totalMinutes).toBe(120);

    // Summary calculations
    expect(result.summary.totalMinutes).toBe(225); // 105 + 120
    expect(result.summary.totalDays).toBe(4);
    expect(result.summary.activeDaysCount).toBe(2);
    expect(result.summary.peakDay?.date).toBe("2026-08-03");
    expect(result.summary.peakDay?.minutes).toBe(120);
    expect(result.summary.byLifeArea.coding.minutes).toBe(180);
    expect(result.summary.byLifeArea.fitness.minutes).toBe(45);
  });
});
