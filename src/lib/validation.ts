import { z } from "zod";

export const createRequestSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Title must contain at least 3 characters")
      .max(120, "Title cannot exceed 120 characters"),

    priority: z.number().int().min(1).max(3),

    skill: z.enum(["api", "ui", "data", "security"]),

    effortPoints: z.number().int().min(1).max(5),
  })
  .strict();

export type CreateRequestInput = z.infer<typeof createRequestSchema>;
