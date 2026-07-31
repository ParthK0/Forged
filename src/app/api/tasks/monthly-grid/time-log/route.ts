import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { initDb } from "@/db/init";
import { sql } from "drizzle-orm";
import { z } from "zod";

const TimeLogSchema = z.object({
  taskId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  minutes: z.number().int().min(0).max(1440),
});

export async function POST(req: NextRequest) {
  try {
    await initDb();
    const body = await req.json();
    const parsed = TimeLogSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
    }

    const { taskId, date, minutes } = parsed.data;

    if (minutes === 0) {
      // Remove the log entry
      await db.execute(
        sql.raw(`DELETE FROM habit_time_logs WHERE task_id = '${taskId}' AND log_date = '${date}'`)
      );
    } else {
      // Upsert: insert or update if already exists
      await db.execute(
        sql.raw(
          `INSERT INTO habit_time_logs (task_id, log_date, minutes)
           VALUES ('${taskId}', '${date}', ${minutes})
           ON CONFLICT (task_id, log_date)
           DO UPDATE SET minutes = ${minutes}`
        )
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("POST /api/tasks/monthly-grid/time-log error:", err);
    return NextResponse.json({ error: "Failed to save time log" }, { status: 500 });
  }
}
