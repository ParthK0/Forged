import { z } from "zod";

export const createTaskSchema = z.object({
  title: z.string().min(1, "Title is required").max(500, "Title too long"),
  lifeArea: z
    .enum([
      "coding",
      "fitness",
      "learning",
      "finance",
      "social",
      "health",
      "career",
      "creative",
    ])
    .default("coding"),
  type: z.enum(["task", "habit", "event"]).default("task"),
  taskScope: z.enum(["daily", "monthly", "yearly"]).default("daily"),
  yearScope: z.enum(["3rd-year", "4th-year"]).nullable().optional(),
  deadlineType: z.enum(["by", "on"]).default("by"),
  monthScope: z
    .string()
    .regex(/^\d{4}-\d{2}$/, "Invalid month format YYYY-MM")
    .nullable()
    .optional(),
  dueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format YYYY-MM-DD")
    .nullable()
    .optional(),
  scheduledTime: z.string().nullable().optional(),
  estimatedDuration: z.number().nullable().optional(),
  recurrence: z.any().nullable().optional(),
  goalId: z.string().uuid().nullable().optional(),
  parentTaskId: z.string().uuid().nullable().optional(),
});

export const createGoalSchema = z.object({
  title: z.string().min(1, "Title is required").max(500, "Title too long"),
  period: z.enum(["weekly", "monthly", "yearly"]).default("monthly"),
  parentGoalId: z.string().uuid().nullable().optional(),
  startDate: z.string().nullable().optional(),
  endDate: z.string().nullable().optional(),
});
