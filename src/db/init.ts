import { db } from "./index";
import { sql } from "drizzle-orm";

export async function initDb() {
  console.log("🛠️ Initializing database tables...");

  const createTablesStatements = [
    `CREATE TABLE IF NOT EXISTS goals (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      title TEXT NOT NULL,
      period TEXT NOT NULL DEFAULT 'monthly',
      parent_goal_id UUID REFERENCES goals(id) ON DELETE CASCADE,
      start_date TEXT,
      end_date TEXT,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );`,

    `CREATE TABLE IF NOT EXISTS tasks (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      parent_task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      life_area TEXT NOT NULL DEFAULT 'coding',
      type TEXT NOT NULL DEFAULT 'task',
      due_date TEXT,
      scheduled_time TEXT,
      estimated_duration INTEGER,
      recurrence JSONB,
      goal_id UUID REFERENCES goals(id) ON DELETE SET NULL,
      streak_count INTEGER NOT NULL DEFAULT 0,
      best_streak INTEGER NOT NULL DEFAULT 0,
      completed BOOLEAN NOT NULL DEFAULT FALSE,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    );`,

    `CREATE TABLE IF NOT EXISTS completions (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
      completed_at TIMESTAMP NOT NULL DEFAULT NOW(),
      on_time BOOLEAN NOT NULL DEFAULT TRUE
    );`,

    `CREATE TABLE IF NOT EXISTS boards (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name TEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    );`,

    `CREATE TABLE IF NOT EXISTS canvas_nodes (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      board_id UUID NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
      type TEXT NOT NULL DEFAULT 'note',
      task_id UUID REFERENCES tasks(id) ON DELETE SET NULL,
      content TEXT,
      position_x DOUBLE PRECISION NOT NULL DEFAULT 0,
      position_y DOUBLE PRECISION NOT NULL DEFAULT 0,
      width INTEGER DEFAULT 200,
      height INTEGER DEFAULT 120,
      style JSONB
    );`,

    `CREATE TABLE IF NOT EXISTS canvas_edges (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      board_id UUID NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
      source_node_id UUID NOT NULL REFERENCES canvas_nodes(id) ON DELETE CASCADE,
      target_node_id UUID NOT NULL REFERENCES canvas_nodes(id) ON DELETE CASCADE,
      style JSONB
    );`,

    `CREATE TABLE IF NOT EXISTS dashboard_layout (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      layout JSONB NOT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    );`,
  ];

  for (const statement of createTablesStatements) {
    await db.execute(sql.raw(statement));
  }

  console.log("✅ All database tables created/verified successfully.");

  // Migration: Add scheduler columns to tasks table
  const migrations = [
    `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS task_scope TEXT NOT NULL DEFAULT 'daily';`,
    `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS year_scope TEXT;`,
    `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS deadline_type TEXT DEFAULT 'by';`,
    `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS month_scope TEXT;`,
  ];

  for (const migration of migrations) {
    try {
      await db.execute(sql.raw(migration));
    } catch (e: any) {
      // Ignore "column already exists" errors
      if (!e?.message?.includes("already exists")) {
        console.error("Migration error:", e);
      }
    }
  }

  console.log("✅ Schema migrations applied successfully.");
}
