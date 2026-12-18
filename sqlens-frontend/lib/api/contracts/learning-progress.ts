import { z } from "zod";

export const moduleProgressStatusSchema = z.enum([
  "not_started",
  "in_progress",
  "completed",
]);

export const moduleProgressItemSchema = z
  .object({
    moduleId: z.string(),
    status: moduleProgressStatusSchema,
    quizScore: z.number().int().nonnegative().nullable(),
    quizTotal: z.number().int().nonnegative().nullable(),
    startedAt: z.string().datetime({ offset: true }),
    completedAt: z.string().datetime({ offset: true }).nullable(),
    updatedAt: z.string().datetime({ offset: true }),
  })
  .strict();

export const moduleProgressListResponseSchema = z
  .object({
    items: z.array(moduleProgressItemSchema),
  })
  .strict();

export const moduleProgressUpdateRequestSchema = z
  .object({
    status: z.enum(["in_progress", "completed"]),
    quizScore: z.number().int().nonnegative().nullable().optional(),
    quizTotal: z.number().int().nonnegative().nullable().optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.quizScore == null ||
      data.quizTotal == null ||
      data.quizScore <= data.quizTotal,
    {
      message: "Skor kuis tidak boleh melebihi jumlah soal.",
      path: ["quizScore"],
    },
  );

export type ModuleProgressStatus = z.infer<typeof moduleProgressStatusSchema>;
export type ModuleProgressItem = z.infer<typeof moduleProgressItemSchema>;
export type ModuleProgressUpdateRequest = z.infer<
  typeof moduleProgressUpdateRequestSchema
>;
