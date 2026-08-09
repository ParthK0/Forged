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

    const dbNodes = await db
      .select()
      .from(canvasNodes)
      .where(eq(canvasNodes.boardId, id));

    const dbEdges = await db
      .select()
      .from(canvasEdges)
      .where(eq(canvasEdges.boardId, id));

    // Reconstruct ReactFlow nodes
    const nodes = dbNodes.map((n) => {
      const savedData = (n.style as any)?.data || {};
      const savedStyle = (n.style as any)?.style || {};
      return {
        id: n.id,
        type: n.type || "customCanvasNode",
        position: { x: n.positionX, y: n.positionY },
        width: n.width || 220,
        height: n.height || 140,
        data: {
          ...savedData,
          content: n.content || savedData.content || "",
          taskId: n.taskId || savedData.taskId || null,
        },
        style: savedStyle,
      };
    });

    // Reconstruct ReactFlow edges
    const edges = dbEdges.map((e) => {
      const savedStyle = (e.style as any) || {};
      return {
        id: e.id,
        source: e.sourceNodeId,
        target: e.targetNodeId,
        animated: savedStyle.animated !== undefined ? savedStyle.animated : true,
        label: savedStyle.label || "",
        style: savedStyle.style || { stroke: "var(--accent-blue)", strokeWidth: 2 },
        type: savedStyle.type || "customEdge",
      };
    });

    return NextResponse.json({ board, nodes, edges });
  } catch (error) {
    console.error("GET /api/boards/[id] error:", error);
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
      // Clear existing nodes & edges for this board
      await tx.delete(canvasEdges).where(eq(canvasEdges.boardId, id));
      await tx.delete(canvasNodes).where(eq(canvasNodes.boardId, id));

      // Map valid UUID node IDs
      const nodeMap = new Map<string, string>();
      const nodeInsertValues: any[] = [];

      if (Array.isArray(nodes)) {
        for (const n of nodes) {
          const isValidUUID =
            typeof n.id === "string" &&
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(n.id);

          const finalNodeId = isValidUUID ? n.id : crypto.randomUUID();
          nodeMap.set(n.id, finalNodeId);

          nodeInsertValues.push({
            id: finalNodeId,
            boardId: id,
            type: n.type || "customCanvasNode",
            taskId: n.data?.taskId || null,
            content: n.data?.content || n.data?.title || "",
            positionX: typeof n.position?.x === "number" ? n.position.x : 0,
            positionY: typeof n.position?.y === "number" ? n.position.y : 0,
            width: n.width || n.style?.width || 220,
            height: n.height || n.style?.height || 140,
            style: { style: n.style || {}, data: n.data || {} },
          });
        }

        if (nodeInsertValues.length > 0) {
          await tx.insert(canvasNodes).values(nodeInsertValues);
        }
      }

      // Save edges with mapped valid node IDs
      if (Array.isArray(edges) && edges.length > 0) {
        const edgeInsertValues = edges
          .map((e: any) => {
            const sourceId = nodeMap.get(e.source) || e.source;
            const targetId = nodeMap.get(e.target) || e.target;

            const isSourceValid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sourceId);
            const isTargetValid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetId);

            if (!isSourceValid || !isTargetValid) return null;

            return {
              boardId: id,
              sourceNodeId: sourceId,
              targetNodeId: targetId,
              style: {
                animated: e.animated !== undefined ? e.animated : true,
                label: e.label || "",
                style: e.style || {},
                type: e.type || "customEdge",
              },
            };
          })
          .filter((item): item is NonNullable<typeof item> => item !== null);

        if (edgeInsertValues.length > 0) {
          await tx.insert(canvasEdges).values(edgeInsertValues);
        }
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
