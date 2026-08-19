import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { initDb } from "@/db/init";
import { projects } from "@/db/schema";
import { createProjectSchema } from "@/lib/validation";
import { eq, desc } from "drizzle-orm";

export async function GET(req: NextRequest) {
  try {
    await initDb();
    const url = new URL(req.url);
    const category = url.searchParams.get("category");

    if (category && category !== "all") {
      const filtered = await db
        .select()
        .from(projects)
        .where(eq(projects.skillCategory, category))
        .orderBy(desc(projects.updatedAt));
      return NextResponse.json(filtered);
    }

    const allProjects = await db
      .select()
      .from(projects)
      .orderBy(desc(projects.updatedAt));

    return NextResponse.json(allProjects);
  } catch (error) {
    console.error("GET /api/projects error:", error);
    return NextResponse.json({ error: "Failed to fetch projects" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await initDb();
    const json = await req.json();
    const parseResult = createProjectSchema.safeParse(json);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parseResult.error.flatten() },
        { status: 400 }
      );
    }

    const [newProject] = await db.insert(projects).values(parseResult.data).returning();
    return NextResponse.json(newProject, { status: 201 });
  } catch (error) {
    console.error("POST /api/projects error:", error);
    return NextResponse.json({ error: "Failed to create project" }, { status: 500 });
  }
}
