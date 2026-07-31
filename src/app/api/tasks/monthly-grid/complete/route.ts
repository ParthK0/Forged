import { NextResponse } from "next/server";
import { db } from "@/db";
import { initDb } from "@/db/init";
import { completions } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(req: Request) {
  try {
    await initDb();
    const { taskId, date, completed } = await req.json();

    if (!taskId || !date) {
      return NextResponse.json({ error: "taskId and date are required" }, { status: 400 });
    }

    if (completed) {
      const allCompletions = await db
        .select()
        .from(completions)
        .where(eq(completions.taskId, taskId));

      const existing = allCompletions.find((c) => {
        const cDate = new Date(c.completedAt).toISOString().split("T")[0];
        return cDate === date;
      });

      if (!existing) {
        const completedDate = new Date(`${date}T12:00:00Z`);
        await db.insert(completions).values({
          taskId,
          completedAt: completedDate,
          onTime: true,
        });
      }
    } else {
      const allCompletions = await db
        .select()
        .from(completions)
        .where(eq(completions.taskId, taskId));

      const match = allCompletions.find((c) => {
        const cDate = new Date(c.completedAt).toISOString().split("T")[0];
        return cDate === date;
      });

      if (match) {
        await db.delete(completions).where(eq(completions.id, match.id));
      }
    }

    return NextResponse.json({ success: true, taskId, date, completed });
  } catch (error) {
    console.error("POST /api/tasks/monthly-grid/complete error:", error);
    return NextResponse.json({ error: "Failed to toggle monthly completion" }, { status: 500 });
  }
}
