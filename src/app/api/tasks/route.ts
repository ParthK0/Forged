import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { initDb } from "@/db/init";
import { tasks } from "@/db/schema";
import { createTaskSchema } from "@/lib/validation";
import { eq, and } from "drizzle-orm";

export async function GET(req: NextRequest) {
  try {
    await initDb();
    const url = new URL(req.url);
    const scope = url.searchParams.get("scope");
    const yearScope = url.searchParams.get("yearScope");

    let query = db.select().from(tasks);
    
    if (scope && yearScope) {
      const allTasks = await db
        .select()
        .from(tasks)
        .where(and(eq(tasks.taskScope, scope), eq(tasks.yearScope, yearScope)));
      return NextResponse.json(allTasks);
    } else if (scope) {
      const allTasks = await db
        .select()
        .from(tasks)
        .where(eq(tasks.taskScope, scope));
      return NextResponse.json(allTasks);
    }

    const allTasks = await query;
    return NextResponse.json(allTasks);
  } catch (error) {
    console.error("GET /api/tasks error:", error);
    return NextResponse.json({ error: "Failed to fetch tasks" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await initDb();
    const json = await req.json();
    const parseResult = createTaskSchema.safeParse(json);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parseResult.error.flatten() },
        { status: 400 }
      );
    }

    const [newTask] = await db.insert(tasks).values(parseResult.data).returning();
    return NextResponse.json(newTask, { status: 201 });
  } catch (error) {
    console.error("POST /api/tasks error:", error);
    return NextResponse.json({ error: "Failed to create task" }, { status: 500 });
  }
}
