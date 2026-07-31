import { NextResponse } from "next/server";
import { db } from "@/db";
import { initDb } from "@/db/init";
import { completions } from "@/db/schema";
import { toggleTaskCompletion } from "@/services/completions";

export async function GET() {
  try {
    await initDb();
    const allCompletions = await db.select().from(completions);
    return NextResponse.json(allCompletions);
  } catch (error) {
    console.error("GET /api/completions error:", error);
    return NextResponse.json({ error: "Failed to fetch completions" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { taskId, onTime = true } = await req.json();

    if (!taskId) {
      return NextResponse.json({ error: "taskId is required" }, { status: 400 });
    }

    const result = await toggleTaskCompletion(taskId, onTime);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error("POST /api/completions error:", error);
    if (error?.message === "Task not found") {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }
    return NextResponse.json({ error: "Failed to process completion" }, { status: 500 });
  }
}
