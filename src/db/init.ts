import { db } from "./index";
import { sql } from "drizzle-orm";

let initPromise: Promise<void> | null = null;

export function initDb(): Promise<void> {
  if (!initPromise) {
    initPromise = runInitDb().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

async function runInitDb() {
  console.log("🛠️ Initializing database tables & indexes...");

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
      task_scope TEXT NOT NULL DEFAULT 'daily',
      year_scope TEXT,
      deadline_type TEXT DEFAULT 'by',
      month_scope TEXT,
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

    `CREATE TABLE IF NOT EXISTS habit_time_logs (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
      log_date TEXT NOT NULL,
      minutes INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );`,

    `CREATE TABLE IF NOT EXISTS period_notes (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      scope_type TEXT NOT NULL,
      scope_key TEXT NOT NULL,
      content TEXT NOT NULL DEFAULT '',
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    );`,

    `CREATE TABLE IF NOT EXISTS projects (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      skill_category TEXT NOT NULL DEFAULT 'frontend',
      tech_stack JSONB DEFAULT '[]'::jsonb,
      status TEXT NOT NULL DEFAULT 'in_progress',
      repo_url TEXT,
      live_url TEXT,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    );`,
  ];

  for (const statement of createTablesStatements) {
    await db.execute(sql.raw(statement));
  }

  const migrations = [
    `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS task_scope TEXT NOT NULL DEFAULT 'daily';`,
    `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS year_scope TEXT;`,
    `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS deadline_type TEXT DEFAULT 'by';`,
    `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS month_scope TEXT;`,
    `CREATE INDEX IF NOT EXISTS idx_tasks_scope ON tasks(task_scope);`,
    `CREATE INDEX IF NOT EXISTS idx_tasks_month ON tasks(month_scope);`,
    `CREATE INDEX IF NOT EXISTS idx_tasks_year ON tasks(year_scope);`,
    `CREATE INDEX IF NOT EXISTS idx_tasks_due ON tasks(due_date);`,
    `CREATE INDEX IF NOT EXISTS idx_tasks_parent ON tasks(parent_task_id);`,
    `CREATE INDEX IF NOT EXISTS idx_tasks_life_area ON tasks(life_area);`,
    `CREATE INDEX IF NOT EXISTS idx_completions_task ON completions(task_id);`,
    `CREATE INDEX IF NOT EXISTS idx_completions_date ON completions(completed_at);`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_completions_task_date ON completions (task_id, (completed_at::date));`,
    `CREATE INDEX IF NOT EXISTS idx_habit_time_logs_task ON habit_time_logs(task_id);`,
    `CREATE INDEX IF NOT EXISTS idx_habit_time_logs_date ON habit_time_logs(log_date);`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_habit_time_logs_task_date ON habit_time_logs(task_id, log_date);`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_period_notes_scope ON period_notes (scope_type, scope_key);`,
    `CREATE INDEX IF NOT EXISTS idx_projects_skill ON projects(skill_category);`,
  ];

  for (const migration of migrations) {
    try {
      await db.execute(sql.raw(migration));
    } catch (e: any) {
      if (!e?.message?.includes("already exists")) {
        console.error("Migration warning/notice:", e?.message || e);
      }
    }
  }

  console.log("✅ Schema & indexes verified successfully.");
}
