import { z } from "zod";

export const materialDatasetTypeSchema = z.enum(["study_case", "shared"]);

export const materialAttachmentSchema = z
  .object({
    id: z.string(),
    fileName: z.string().min(1),
    contentType: z.string().min(1),
    fileSize: z.number().int().nonnegative(),
    createdAt: z.string().datetime({ offset: true }),
  })
  .strict();

export const materialSchema = z
  .object({
    id: z.string(),
    title: z.string().min(3),
    topic: z.string().min(2),
    difficulty: z.enum(["Dasar", "Menengah", "Lanjut"]),
    content: z.string().min(5),
    sampleSql: z.string().min(6),
    status: z.enum(["draft", "published"]),
    datasetType: materialDatasetTypeSchema.nullable().optional(),
    datasetId: z.string().min(1).max(100).nullable().optional(),
    classroomId: z.string().min(1).max(36).nullable().optional(),
    attachments: z.array(materialAttachmentSchema).optional(),
  })
  .strict();

const materialWriteBaseSchema = z
  .object({
    title: z.string().trim().min(3).max(255),
    topic: z.string().trim().min(2).max(100),
    difficulty: z.enum(["Dasar", "Menengah", "Lanjut"]),
    content: z.string().trim().min(5),
    sampleSql: z.string().trim().min(6),
    status: z.enum(["draft", "published"]),
    datasetType: materialDatasetTypeSchema.nullable().optional(),
    datasetId: z.string().trim().min(1).max(100).nullable().optional(),
    classroomId: z.string().trim().min(1).max(36).nullable().optional(),
  })
  .strict();

export const materialWriteSchema = materialWriteBaseSchema.superRefine(
  (value, ctx) => {
    const hasType = Boolean(value.datasetType);
    const hasId = Boolean(value.datasetId);
    if (hasType !== hasId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "datasetType dan datasetId harus diisi bersama atau keduanya kosong.",
        path: [hasType ? "datasetId" : "datasetType"],
      });
    }
  },
);

export const materialUpdateSchema = materialWriteBaseSchema
  .partial()
  .superRefine((value, ctx) => {
    const hasTypeKey = "datasetType" in value;
    const hasIdKey = "datasetId" in value;
    if (hasTypeKey && hasIdKey && Boolean(value.datasetType) !== Boolean(value.datasetId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "datasetType dan datasetId harus diisi bersama atau keduanya kosong.",
        path: [value.datasetType ? "datasetId" : "datasetType"],
      });
    }
  });

export const studentActivitySchema = z
  .object({
    id: z.string(),
    studentName: z.string(),
    email: z.string().email(),
    query: z.string(),
    status: z.enum(["success", "error"]),
    occurredAt: z.string().datetime({ offset: true }),
    count: z.number().int().nonnegative(),
  })
  .strict();
export const studentProgressSchema = z
  .object({
    id: z.string(),
    studentName: z.string(),
    successfulQueries: z.number().int().nonnegative(),
    progressPercent: z.number().int().min(0).max(100),
    latestActivity: z.string().datetime({ offset: true }).nullable(),
  })
  .strict();

export type MaterialDatasetType = z.infer<typeof materialDatasetTypeSchema>;
export type MaterialAttachment = z.infer<typeof materialAttachmentSchema>;
export type Material = z.infer<typeof materialSchema>;
export type MaterialWriteInput = z.infer<typeof materialWriteSchema>;
export type MaterialUpdateInput = z.infer<typeof materialUpdateSchema>;
export type StudentActivity = z.infer<typeof studentActivitySchema>;
export type StudentProgress = z.infer<typeof studentProgressSchema>;
