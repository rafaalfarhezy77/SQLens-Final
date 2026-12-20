import { z } from "zod";

export const classroomMemberSchema = z
  .object({
    id: z.string().min(1),
    userId: z.string().min(1),
    name: z.string().min(1),
    email: z.string().email(),
    role: z.enum(["mahasiswa", "dosen"]),
    joinedAt: z.string().datetime({ offset: true }),
  })
  .strict();

export const classroomSummarySchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    description: z.string(),
    courseCode: z.string(),
    joinCode: z.string().min(1),
    teacherId: z.string().min(1),
    teacherName: z.string().min(1),
    memberCount: z.number().int().nonnegative(),
    materialCount: z.number().int().nonnegative(),
    datasetCount: z.number().int().nonnegative(),
    createdAt: z.string().datetime({ offset: true }),
  })
  .strict();

export const classroomDetailSchema = classroomSummarySchema.extend({
  members: z.array(classroomMemberSchema),
});

export const classroomListSchema = z
  .object({
    items: z.array(classroomSummarySchema),
  })
  .strict();

export const classroomCreateSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, "Nama kelas minimal 3 karakter")
      .max(150, "Nama kelas maksimal 150 karakter"),
    description: z.string().trim().max(1000).optional().default(""),
    courseCode: z.string().trim().max(60).optional().default(""),
  })
  .strict();

export const classroomUpdateSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, "Nama kelas minimal 3 karakter")
      .max(150, "Nama kelas maksimal 150 karakter")
      .optional(),
    description: z.string().trim().max(1000).optional(),
    courseCode: z.string().trim().max(60).optional(),
  })
  .strict();

export const joinClassroomSchema = z
  .object({
    joinCode: z
      .string()
      .trim()
      .min(4, "Kode kelas minimal 4 karakter")
      .max(12, "Kode kelas maksimal 12 karakter"),
  })
  .strict();

export type ClassroomMember = z.infer<typeof classroomMemberSchema>;
export type ClassroomSummary = z.infer<typeof classroomSummarySchema>;
export type ClassroomDetail = z.infer<typeof classroomDetailSchema>;
export type ClassroomList = z.infer<typeof classroomListSchema>;
export type ClassroomCreateInput = z.infer<typeof classroomCreateSchema>;
export type ClassroomUpdateInput = z.infer<typeof classroomUpdateSchema>;
export type JoinClassroomInput = z.infer<typeof joinClassroomSchema>;
