import { describe, it, expect } from "vitest";
import { buildTaskTree, TaskRecord } from "@/lib/task-tree";

describe("buildTaskTree", () => {
  it("builds a nested task hierarchy with subtask progress", () => {
    const rawTasks: TaskRecord[] = [
      {
        id: "p1",
        parentTaskId: null,
        title: "Parent Goal",
        lifeArea: "coding",
        type: "task",
        taskScope: "daily",
        yearScope: null,
        deadlineType: "by",
        monthScope: null,
        dueDate: null,
        scheduledTime: null,
        estimatedDuration: null,
        recurrence: null,
        goalId: null,
        streakCount: 0,
        bestStreak: 0,
        completed: false,
        sortOrder: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "c1",
        parentTaskId: "p1",
        title: "Child 1",
        lifeArea: "coding",
        type: "task",
        taskScope: "daily",
        yearScope: null,
        deadlineType: "by",
        monthScope: null,
        dueDate: null,
        scheduledTime: null,
        estimatedDuration: null,
        recurrence: null,
        goalId: null,
        streakCount: 0,
        bestStreak: 0,
        completed: true,
        sortOrder: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "c2",
        parentTaskId: "p1",
        title: "Child 2",
        lifeArea: "coding",
        type: "task",
        taskScope: "daily",
        yearScope: null,
        deadlineType: "by",
        monthScope: null,
        dueDate: null,
        scheduledTime: null,
        estimatedDuration: null,
        recurrence: null,
        goalId: null,
        streakCount: 0,
        bestStreak: 0,
        completed: false,
        sortOrder: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    const tree = buildTaskTree(rawTasks);
    expect(tree).toHaveLength(1);
    expect(tree[0].id).toBe("p1");
    expect(tree[0].children).toHaveLength(2);
    expect(tree[0].totalChildrenCount).toBe(2);
    expect(tree[0].completedChildrenCount).toBe(1);
    expect(tree[0].progressPercentage).toBe(50);
  });
});
