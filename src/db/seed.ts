import { db } from "./index";
import { initDb } from "./init";
import { tasks, goals, boards, canvasNodes, dashboardLayout } from "./schema";

async function main() {
  console.log("🌱 Starting seed...");
  await initDb();

  try {
    // 1. Create a test yearly goal
    const [yearlyGoal] = await db
      .insert(goals)
      .values({
        title: "Master Full-Stack Architecture 2026",
        period: "yearly",
        startDate: "2026-01-01",
        endDate: "2026-12-31",
      })
      .returning();

    console.log("✅ Seeded Goal:", yearlyGoal.title);

    // 2. Create a parent task (Project)
    const [parentTask] = await db
      .insert(tasks)
      .values({
        title: "Build Forged Personal Productivity App",
        lifeArea: "coding",
        type: "task",
        dueDate: new Date().toISOString().split("T")[0],
        goalId: yearlyGoal.id,
        streakCount: 3,
        bestStreak: 7,
      })
      .returning();

    // 3. Create subtasks under parentTask
    const [subtask1] = await db
      .insert(tasks)
      .values({
        parentTaskId: parentTask.id,
        title: "Setup Next.js + Drizzle database schema",
        lifeArea: "coding",
        type: "task",
        dueDate: new Date().toISOString().split("T")[0],
        completed: true,
      })
      .returning();

    const [subtask2] = await db
      .insert(tasks)
      .values({
        parentTaskId: parentTask.id,
        title: "Implement Task CRUD and sound effects system",
        lifeArea: "coding",
        type: "task",
        dueDate: new Date().toISOString().split("T")[0],
        completed: false,
      })
      .returning();

    console.log(
      "✅ Seeded Parent Task + Subtasks:",
      parentTask.title,
      `[Subtasks: ${subtask1.title}, ${subtask2.title}]`
    );

    // 4. Create a test habit
    const [habitTask] = await db
      .insert(tasks)
      .values({
        title: "Morning 30-min Coding Focus",
        lifeArea: "coding",
        type: "habit",
        dueDate: new Date().toISOString().split("T")[0],
        streakCount: 5,
        bestStreak: 12,
        completed: false,
      })
      .returning();

    console.log("✅ Seeded Habit:", habitTask.title);

    // 5. Create initial Flow Board
    const [board] = await db
      .insert(boards)
      .values({
        name: "Q3 System Architecture",
      })
      .returning();

    await db.insert(canvasNodes).values([
      {
        boardId: board.id,
        type: "note",
        content: "Refactor core task tree rollup engine",
        positionX: 100,
        positionY: 100,
        width: 220,
        height: 120,
      },
      {
        boardId: board.id,
        type: "linked_task",
        taskId: parentTask.id,
        positionX: 400,
        positionY: 100,
        width: 250,
        height: 140,
      },
    ]);

    console.log("✅ Seeded Board:", board.name);

    // 6. Create default Dashboard Layout
    await db.insert(dashboardLayout).values({
      layout: [
        { i: "score", x: 0, y: 0, w: 4, h: 2 },
        { i: "timeline", x: 4, y: 0, w: 8, h: 4 },
        { i: "balance", x: 0, y: 2, w: 4, h: 4 },
        { i: "projects", x: 0, y: 6, w: 6, h: 4 },
        { i: "story", x: 6, y: 6, w: 6, h: 4 },
      ],
    });

    console.log("✅ Seeded Dashboard Layout");
    console.log("🚀 Seed completed successfully!");
  } catch (error) {
    console.error("❌ Seed failed:", error);
    process.exit(1);
  }
}

main();
