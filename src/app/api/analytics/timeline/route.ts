import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { initDb } from "@/db/init";
import { sql } from "drizzle-orm";
import { buildTimelineSeries } from "@/lib/timeline";

const AREA_COLORS: Record<string, string> = {
  coding: "#4ae176",
  fitness: "#ffb3ad",
  learning: "#4d8eff",
  career: "#8b5cf6",
  finance: "#10b981",
  social: "#ec4899",
  health: "#14b8a6",
  creative: "#f59e0b",
};

export async function GET(req: NextRequest) {
  try {
    await initDb();
    const url = new URL(req.url);

    const now = new Date();
    const currentYear = now.getFullYear();
    const todayStr = `${currentYear}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

    // Default start date is August 1st of current year (e.g. 2026-08-01) or as requested by user
    const defaultStart = `${currentYear}-08-01`;
    const startDate = url.searchParams.get("startDate") || defaultStart;
    const requestedEndDate = url.searchParams.get("endDate");

    // Fetch all logs from habit_time_logs with task details
    const result = await db.execute(
      sql.raw(`
        SELECT 
          h.task_id as "taskId",
          h.log_date as "date",
          h.minutes as "minutes",
          COALESCE(t.title, 'Habit') as "title",
          COALESCE(t.life_area, 'coding') as "lifeArea"
        FROM habit_time_logs h
        LEFT JOIN tasks t ON h.task_id = t.id
        WHERE h.log_date >= '${startDate}'
        ORDER BY h.log_date ASC
      `)
    );

    const rawLogs = (result.rows as {
      taskId: string;
      date: string;
      minutes: number;
      title: string;
      lifeArea: string;
    }[]).map((r) => ({
      taskId: r.taskId,
      date: r.date,
      minutes: Number(r.minutes) || 0,
      title: r.title,
      lifeArea: r.lifeArea,
    }));

    // Find the latest date among logs or todayStr (to support future dates seamlessly if entered)
    const maxLogDate = rawLogs.length > 0 ? rawLogs.reduce((max, l) => (l.date > max ? l.date : max), todayStr) : todayStr;
    const endDate = requestedEndDate || (maxLogDate > todayStr ? maxLogDate : todayStr);

    const { timeline, summary } = buildTimelineSeries(startDate, endDate, rawLogs, AREA_COLORS);

    return NextResponse.json({
      startDate,
      endDate,
      todayStr,
      timeline,
      summary,
    });
  } catch (error) {
    console.error("GET /api/analytics/timeline error:", error);
    return NextResponse.json(
      { error: "Failed to fetch timeline analytics" },
      { status: 500 }
    );
  }
}
