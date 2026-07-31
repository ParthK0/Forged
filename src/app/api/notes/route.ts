import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { periodNotes } from "@/db/schema";
import { initDb } from "@/db/init";
import { and, eq, sql } from "drizzle-orm";

export async function GET(req: NextRequest) {
  try {
    await initDb();
    const url = new URL(req.url);
    const scopeType = url.searchParams.get("type"); // 'monthly' | 'yearly'
    const scopeKey = url.searchParams.get("key");   // e.g. '2026-07' or '3rd-year'

    if (!scopeType || !scopeKey) {
      return NextResponse.json(
        { error: "type and key query params required" },
        { status: 400 }
      );
    }

    const note = await db
      .select()
      .from(periodNotes)
      .where(and(eq(periodNotes.scopeType, scopeType), eq(periodNotes.scopeKey, scopeKey)))
      .limit(1);

    return NextResponse.json({
      content: note.length > 0 ? note[0].content : "",
    });
  } catch (error) {
    console.error("GET /api/notes error:", error);
    return NextResponse.json({ error: "Failed to fetch note" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await initDb();
    const body = await req.json();
    const { type, key, content } = body;

    if (!type || !key) {
      return NextResponse.json(
        { error: "type and key are required" },
        { status: 400 }
      );
    }

    const cleanContent = typeof content === "string" ? content : "";

    await db.execute(sql`
      INSERT INTO period_notes (scope_type, scope_key, content, updated_at)
      VALUES (${type}, ${key}, ${cleanContent}, NOW())
      ON CONFLICT (scope_type, scope_key)
      DO UPDATE SET content = EXCLUDED.content, updated_at = NOW();
    `);

    return NextResponse.json({ success: true, content: cleanContent });
  } catch (error) {
    console.error("POST /api/notes error:", error);
    return NextResponse.json({ error: "Failed to save note" }, { status: 500 });
  }
}
