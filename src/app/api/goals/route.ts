import { NextResponse } from "next/server";
import { db } from "@/db";
import { initDb } from "@/db/init";
import { goals } from "@/db/schema";

export async function GET() {
  try {
    await initDb();
    const allGoals = await db.select().from(goals);
    return NextResponse.json(allGoals);
  } catch (error) {
    console.error("GET /api/goals error:", error);
    return NextResponse.json({ error: "Failed to fetch goals" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await initDb();
    const body = await req.json();
    const [newGoal] = await db.insert(goals).values(body).returning();
    return NextResponse.json(newGoal, { status: 201 });
  } catch (error) {
    console.error("POST /api/goals error:", error);
    return NextResponse.json({ error: "Failed to create goal" }, { status: 500 });
  }
}
