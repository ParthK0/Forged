import { NextResponse } from "next/server";
import { db } from "@/db";
import { initDb } from "@/db/init";
import { goals } from "@/db/schema";
import { createGoalSchema } from "@/lib/validation";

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
    const json = await req.json();
    const parseResult = createGoalSchema.safeParse(json);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parseResult.error.flatten() },
        { status: 400 }
      );
    }

    const [newGoal] = await db.insert(goals).values(parseResult.data).returning();
    return NextResponse.json(newGoal, { status: 201 });
  } catch (error) {
    console.error("POST /api/goals error:", error);
    return NextResponse.json({ error: "Failed to create goal" }, { status: 500 });
  }
}
