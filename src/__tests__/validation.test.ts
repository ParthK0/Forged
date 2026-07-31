import { describe, it, expect } from "vitest";
import { createTaskSchema, createGoalSchema } from "@/lib/validation";

describe("Validation Schemas", () => {
  it("validates a correct task payload", () => {
    const payload = {
      title: "Write unit tests",
      lifeArea: "coding",
      type: "task",
      taskScope: "daily",
      dueDate: "2026-07-30",
    };
    const result = createTaskSchema.safeParse(payload);
    expect(result.success).toBe(true);
  });

  it("rejects an empty task title", () => {
    const payload = {
      title: "",
      lifeArea: "coding",
    };
    const result = createTaskSchema.safeParse(payload);
    expect(result.success).toBe(false);
  });

  it("validates a correct goal payload", () => {
    const payload = {
      title: "Graduate with honors",
      period: "yearly",
    };
    const result = createGoalSchema.safeParse(payload);
    expect(result.success).toBe(true);
  });
});
