import { NextResponse } from "next/server";
import { db } from "@/db";
import { initDb } from "@/db/init";
import { tasks } from "@/db/schema";
import { eq } from "drizzle-orm";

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

    const [newChild] = await db
      .insert(tasks)
      .values({
        ...body,
        parentTaskId: id,
      })
      .returning();

    return NextResponse.json(newChild, { status: 201 });
  } catch (error) {
    console.error("POST /api/tasks/[id]/children error:", error);
    return NextResponse.json({ error: "Failed to create subtask" }, { status: 500 });
  }
}
