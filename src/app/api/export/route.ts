import { NextResponse } from "next/server";
import { db } from "@/db";
import { initDb } from "@/db/init";
import { tasks, completions, goals, boards, canvasNodes, canvasEdges } from "@/db/schema";

export async function GET() {
  try {
    await initDb();
    const [allTasks, allCompletions, allGoals, allBoards, allNodes, allEdges] = await Promise.all([
      db.select().from(tasks),
      db.select().from(completions),
      db.select().from(goals),
      db.select().from(boards),
      db.select().from(canvasNodes),
      db.select().from(canvasEdges),
    ]);

    const backupData = {
      version: "1.0.0",
      exportedAt: new Date().toISOString(),
      tasks: allTasks,
      completions: allCompletions,
      goals: allGoals,
      boards: allBoards,
      canvasNodes: allNodes,
      canvasEdges: allEdges,
    };

    return new Response(JSON.stringify(backupData, null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="forged-backup-${new Date().toISOString().split("T")[0]}.json"`,
      },
    });
  } catch (error) {
    return NextResponse.json({ error: "Failed to export backup" }, { status: 500 });
  }
}
