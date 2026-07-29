import { NextResponse } from "next/server";
import { db } from "@/db";
import { initDb } from "@/db/init";
import { boards } from "@/db/schema";

export async function GET() {
  try {
    await initDb();
    const allBoards = await db.select().from(boards);
    return NextResponse.json(allBoards);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch boards" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await initDb();
    const { name } = await req.json();
    const [newBoard] = await db
      .insert(boards)
      .values({ name: name || "Untitled Board" })
      .returning();
    return NextResponse.json(newBoard, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to create board" }, { status: 500 });
  }
}
