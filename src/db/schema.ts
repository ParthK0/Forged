import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  doublePrecision,
  pgEnum,
  AnyPgColumn,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// Enums
export const lifeAreaEnum = pgEnum("life_area", [
  "fitness",
  "coding",
  "learning",
  "finance",
  "social",
  "health",
  "career",
  "creative",
]);

export const taskTypeEnum = pgEnum("task_type", ["habit", "task", "event"]);

export const goalPeriodEnum = pgEnum("goal_period", [
  "weekly",
  "monthly",
  "yearly",
]);

export const canvasNodeTypeEnum = pgEnum("canvas_node_type", [
  "note",
  "linked_task",
]);

// Tasks Table
export const tasks = pgTable("tasks", {
  id: uuid("id").defaultRandom().primaryKey(),
  parentTaskId: uuid("parent_task_id").references((): AnyPgColumn => tasks.id, {
    onDelete: "cascade",
  }),
  title: text("title").notNull(),
  lifeArea: text("life_area").$type<typeof lifeAreaEnum.enumValues[number]>().notNull().default("coding"),
  type: text("type").$type<typeof taskTypeEnum.enumValues[number]>().notNull().default("task"),
  taskScope: text("task_scope").notNull().default("daily"), // yearly | monthly | daily
  yearScope: text("year_scope"), // 3rd-year | 4th-year
  deadlineType: text("deadline_type").default("by"), // by = complete BY date | on = complete ON date
  monthScope: text("month_scope"), // YYYY-MM format for monthly habits
  dueDate: text("due_date"), // YYYY-MM-DD
  scheduledTime: text("scheduled_time"), // HH:MM
  estimatedDuration: integer("estimated_duration"), // minutes
  recurrence: jsonb("recurrence"),
  goalId: uuid("goal_id").references(() => goals.id, { onDelete: "set null" }),
  streakCount: integer("streak_count").notNull().default(0),
  bestStreak: integer("best_streak").notNull().default(0),
  completed: boolean("completed").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Completions Table
export const completions = pgTable("completions", {
  id: uuid("id").defaultRandom().primaryKey(),
  taskId: uuid("task_id")
    .notNull()
    .references(() => tasks.id, { onDelete: "cascade" }),
  completedAt: timestamp("completed_at").defaultNow().notNull(),
  onTime: boolean("on_time").notNull().default(true),
});

// Habit Time Logs Table
export const habitTimeLogs = pgTable("habit_time_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  taskId: uuid("task_id")
    .notNull()
    .references(() => tasks.id, { onDelete: "cascade" }),
  logDate: text("log_date").notNull(), // YYYY-MM-DD
  minutes: integer("minutes").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Goals Table
export const goals = pgTable("goals", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  period: text("period").$type<typeof goalPeriodEnum.enumValues[number]>().notNull().default("monthly"), // weekly, monthly, yearly
  parentGoalId: uuid("parent_goal_id").references((): AnyPgColumn => goals.id, {
    onDelete: "cascade",
  }),
  startDate: text("start_date"),
  endDate: text("end_date"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Boards Table
export const boards = pgTable("boards", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Canvas Nodes Table
export const canvasNodes = pgTable("canvas_nodes", {
  id: uuid("id").defaultRandom().primaryKey(),
  boardId: uuid("board_id")
    .notNull()
    .references(() => boards.id, { onDelete: "cascade" }),
  type: text("type").$type<typeof canvasNodeTypeEnum.enumValues[number]>().notNull().default("note"),
  taskId: uuid("task_id").references(() => tasks.id, { onDelete: "set null" }),
  content: text("content"),
  positionX: doublePrecision("position_x").notNull().default(0),
  positionY: doublePrecision("position_y").notNull().default(0),
  width: integer("width").default(200),
  height: integer("height").default(120),
  style: jsonb("style"),
});

// Canvas Edges Table
export const canvasEdges = pgTable("canvas_edges", {
  id: uuid("id").defaultRandom().primaryKey(),
  boardId: uuid("board_id")
    .notNull()
    .references(() => boards.id, { onDelete: "cascade" }),
  sourceNodeId: uuid("source_node_id")
    .notNull()
    .references(() => canvasNodes.id, { onDelete: "cascade" }),
  targetNodeId: uuid("target_node_id")
    .notNull()
    .references(() => canvasNodes.id, { onDelete: "cascade" }),
  style: jsonb("style"),
});

// Dashboard Layout Table
export const dashboardLayout = pgTable("dashboard_layout", {
  id: uuid("id").defaultRandom().primaryKey(),
  layout: jsonb("layout").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Period Notes Table (Monthly & Yearly notes)
export const periodNotes = pgTable("period_notes", {
  id: uuid("id").defaultRandom().primaryKey(),
  scopeType: text("scope_type").notNull(), // 'monthly' | 'yearly'
  scopeKey: text("scope_key").notNull(),   // 'YYYY-MM' or '3rd-year'
  content: text("content").notNull().default(""),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Projects Table
export const projects = pgTable("projects", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  skillCategory: text("skill_category").notNull().default("frontend"), // frontend | backend | fullstack | ai_fullstack | ai
  techStack: jsonb("tech_stack").$type<string[]>().default([]),
  status: text("status").notNull().default("in_progress"), // planning | in_progress | completed | on_hold
  repoUrl: text("repo_url"),
  liveUrl: text("live_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});


// Relations
export const tasksRelations = relations(tasks, ({ one, many }) => ({
  parent: one(tasks, {
    fields: [tasks.parentTaskId],
    references: [tasks.id],
    relationName: "task_subtasks",
  }),
  subtasks: many(tasks, {
    relationName: "task_subtasks",
  }),
  completions: many(completions),
  goal: one(goals, {
    fields: [tasks.goalId],
    references: [goals.id],
  }),
}));

export const completionsRelations = relations(completions, ({ one }) => ({
  task: one(tasks, {
    fields: [completions.taskId],
    references: [tasks.id],
  }),
}));

export const habitTimeLogsRelations = relations(habitTimeLogs, ({ one }) => ({
  task: one(tasks, {
    fields: [habitTimeLogs.taskId],
    references: [tasks.id],
  }),
}));

export const goalsRelations = relations(goals, ({ one, many }) => ({
  parent: one(goals, {
    fields: [goals.parentGoalId],
    references: [goals.id],
    relationName: "goal_subgoals",
  }),
  subgoals: many(goals, {
    relationName: "goal_subgoals",
  }),
  tasks: many(tasks),
}));

export const boardsRelations = relations(boards, ({ many }) => ({
  nodes: many(canvasNodes),
  edges: many(canvasEdges),
}));

export const canvasNodesRelations = relations(canvasNodes, ({ one }) => ({
  board: one(boards, {
    fields: [canvasNodes.boardId],
    references: [boards.id],
  }),
  task: one(tasks, {
    fields: [canvasNodes.taskId],
    references: [tasks.id],
  }),
}));

export const canvasEdgesRelations = relations(canvasEdges, ({ one }) => ({
  board: one(boards, {
    fields: [canvasEdges.boardId],
    references: [boards.id],
  }),
}));
