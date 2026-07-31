import { NextResponse } from "next/server";
import { db } from "@/db";
import { initDb } from "@/db/init";
import { boards, canvasNodes, canvasEdges } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await initDb();
    const { id } = await params;
    const [board] = await db.select().from(boards).where(eq(boards.id, id));
    if (!board) {
      return NextResponse.json({ error: "Board not found" }, { status: 404 });
    }

    const nodes = await db
      .select()
      .from(canvasNodes)
      .where(eq(canvasNodes.boardId, id));

    const edges = await db
      .select()
      .from(canvasEdges)
      .where(eq(canvasEdges.boardId, id));

    return NextResponse.json({ board, nodes, edges });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch board canvas" }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await initDb();
    const { id } = await params;
    const { nodes, edges } = await req.json();

    await db.transaction(async (tx) => {
      // Clear existing nodes & edges for this board atomically
      await tx.delete(canvasEdges).where(eq(canvasEdges.boardId, id));
      await tx.delete(canvasNodes).where(eq(canvasNodes.boardId, id));

      // Save new nodes
      if (Array.isArray(nodes) && nodes.length > 0) {
        await tx.insert(canvasNodes).values(
          nodes.map((n: any) => ({
            boardId: id,
            type: n.type || "note",
            taskId: n.data?.taskId || null,
            content: n.data?.content || "",
            positionX: typeof n.position?.x === "number" ? n.position.x : 0,
            positionY: typeof n.position?.y === "number" ? n.position.y : 0,
            width: n.width || 200,
            height: n.height || 120,
          }))
        );
      }

      // Save new edges
      if (Array.isArray(edges) && edges.length > 0) {
        await tx.insert(canvasEdges).values(
          edges.map((e: any) => ({
            boardId: id,
            sourceNodeId: e.source,
            targetNodeId: e.target,
          }))
        );
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("PUT /api/boards/[id] error:", error);
    return NextResponse.json({ error: "Failed to update canvas" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await initDb();
    const { id } = await params;
    await db.delete(boards).where(eq(boards.id, id));
    return NextResponse.json({ success: true, deletedId: id });
  } catch (error) {
    return NextResponse.json({ error: "Failed to delete board" }, { status: 500 });
  }
}
