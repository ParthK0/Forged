import { NextResponse } from "next/server";
import { db } from "@/db";
import { initDb } from "@/db/init";
import { tasks } from "@/db/schema";
import { eq } from "drizzle-orm";
import { createTaskSchema } from "@/lib/validation";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await initDb();
    const { id } = await params;
    const children = await db
      .select()
      .from(tasks)
      .where(eq(tasks.parentTaskId, id));
    return NextResponse.json(children);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch children" }, { status: 500 });
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await initDb();
    const { id } = await params;
    const body = await req.json();

    const validation = createTaskSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation failed", details: validation.error.flatten() },
        { status: 400 }
      );
    }

    const [newChild] = await db
      .insert(tasks)
      .values({
        ...validation.data,
        parentTaskId: id,
      })
      .returning();

    return NextResponse.json(newChild, { status: 201 });
  } catch (error) {
    console.error("POST /api/tasks/[id]/children error:", error);
    return NextResponse.json({ error: "Failed to create subtask" }, { status: 500 });
  }
}
