import "server-only";

import { z } from "zod";
import { apiErrorSchema } from "@/lib/api/contracts/api-error";
import {
  classroomDetailSchema,
  classroomListSchema,
  type ClassroomCreateInput,
  type ClassroomDetail,
  type ClassroomSummary,
  type ClassroomUpdateInput,
} from "@/lib/api/contracts/classrooms";
import { BffRequestError } from "@/lib/api/server/errors";
import { callAuthenticatedFastApi } from "@/lib/api/server/fastapi-client";

const uuidSchema = z.string().uuid();

function parseBackendError(
  status: number,
  body: unknown,
  fallbackCode: string,
  fallbackMessage: string,
): BffRequestError {
  const parsed = apiErrorSchema.safeParse(body);
  return new BffRequestError(
    status,
    parsed.success
      ? parsed.data
      : { code: fallbackCode, message: fallbackMessage },
  );
}

export async function listMyClassrooms(): Promise<ClassroomSummary[]> {
  const response = await callAuthenticatedFastApi("/v1/classrooms", {
    method: "GET",
  });
  if (!response.ok) {
    throw parseBackendError(
      response.status,
      response.body,
      "CLASSROOMS_FETCH_FAILED",
      "Gagal memuat daftar kelas.",
    );
  }
  const parsed = classroomListSchema.safeParse(response.body);
  if (!parsed.success) {
    console.error("Classroom list schema validation failed:", parsed.error);
    throw new BffRequestError(502, {
      code: "BACKEND_RESPONSE_INVALID",
      message: "Format daftar kelas dari server tidak valid.",
    });
  }
  return parsed.data.items;
}

export async function getClassroomDetail(
  classroomId: string,
): Promise<ClassroomDetail | null> {
  const parsedId = uuidSchema.safeParse(classroomId);
  if (!parsedId.success) {
    return null;
  }
  const response = await callAuthenticatedFastApi(
    `/v1/classrooms/${encodeURIComponent(parsedId.data)}`,
    { method: "GET" },
  );
  if (response.status === 404 || response.status === 403) {
    return null;
  }
  if (!response.ok) {
    throw parseBackendError(
      response.status,
      response.body,
      "CLASSROOM_FETCH_FAILED",
      "Gagal memuat detail kelas.",
    );
  }
  const parsed = classroomDetailSchema.safeParse(response.body);
  if (!parsed.success) {
    console.error("Classroom detail schema validation failed:", parsed.error);
    throw new BffRequestError(502, {
      code: "BACKEND_RESPONSE_INVALID",
      message: "Format detail kelas dari server tidak valid.",
    });
  }
  return parsed.data;
}

export async function createClassroom(
  input: ClassroomCreateInput,
): Promise<ClassroomDetail> {
  const response = await callAuthenticatedFastApi("/v1/classrooms", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    throw parseBackendError(
      response.status,
      response.body,
      "CLASSROOM_CREATE_FAILED",
      "Gagal membuat kelas baru.",
    );
  }
  const parsed = classroomDetailSchema.safeParse(response.body);
  if (!parsed.success) {
    throw new BffRequestError(502, {
      code: "BACKEND_RESPONSE_INVALID",
      message: "Format respon kelas baru tidak valid.",
    });
  }
  return parsed.data;
}

export async function updateClassroom(
  classroomId: string,
  input: ClassroomUpdateInput,
): Promise<ClassroomDetail> {
  const parsedId = uuidSchema.safeParse(classroomId);
  if (!parsedId.success) {
    throw new BffRequestError(400, {
      code: "INVALID_CLASSROOM_ID",
      message: "ID kelas tidak valid.",
    });
  }
  const response = await callAuthenticatedFastApi(
    `/v1/classrooms/${encodeURIComponent(parsedId.data)}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    },
  );
  if (!response.ok) {
    throw parseBackendError(
      response.status,
      response.body,
      "CLASSROOM_UPDATE_FAILED",
      "Gagal memperbarui informasi kelas.",
    );
  }
  const parsed = classroomDetailSchema.safeParse(response.body);
  if (!parsed.success) {
    throw new BffRequestError(502, {
      code: "BACKEND_RESPONSE_INVALID",
      message: "Format respon pembaruan kelas tidak valid.",
    });
  }
  return parsed.data;
}

export async function deleteClassroom(classroomId: string): Promise<void> {
  const parsedId = uuidSchema.safeParse(classroomId);
  if (!parsedId.success) {
    throw new BffRequestError(400, {
      code: "INVALID_CLASSROOM_ID",
      message: "ID kelas tidak valid.",
    });
  }
  const response = await callAuthenticatedFastApi(
    `/v1/classrooms/${encodeURIComponent(parsedId.data)}`,
    { method: "DELETE" },
  );
  if (!response.ok && response.status !== 204) {
    throw parseBackendError(
      response.status,
      response.body,
      "CLASSROOM_DELETE_FAILED",
      "Gagal menghapus kelas.",
    );
  }
}

export async function resetClassroomJoinCode(
  classroomId: string,
): Promise<ClassroomDetail> {
  const parsedId = uuidSchema.safeParse(classroomId);
  if (!parsedId.success) {
    throw new BffRequestError(400, {
      code: "INVALID_CLASSROOM_ID",
      message: "ID kelas tidak valid.",
    });
  }
  const response = await callAuthenticatedFastApi(
    `/v1/classrooms/${encodeURIComponent(parsedId.data)}/reset-code`,
    { method: "POST" },
  );
  if (!response.ok) {
    throw parseBackendError(
      response.status,
      response.body,
      "CLASSROOM_RESET_CODE_FAILED",
      "Gagal mereset kode kelas.",
    );
  }
  const parsed = classroomDetailSchema.safeParse(response.body);
  if (!parsed.success) {
    throw new BffRequestError(502, {
      code: "BACKEND_RESPONSE_INVALID",
      message: "Format respon reset kode kelas tidak valid.",
    });
  }
  return parsed.data;
}

export async function joinClassroomByCode(
  joinCode: string,
): Promise<ClassroomDetail> {
  const response = await callAuthenticatedFastApi("/v1/classrooms/join", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ joinCode }),
  });
  if (!response.ok) {
    throw parseBackendError(
      response.status,
      response.body,
      "CLASSROOM_JOIN_FAILED",
      "Gagal bergabung ke kelas.",
    );
  }
  const parsed = classroomDetailSchema.safeParse(response.body);
  if (!parsed.success) {
    throw new BffRequestError(502, {
      code: "BACKEND_RESPONSE_INVALID",
      message: "Format respon gabung kelas tidak valid.",
    });
  }
  return parsed.data;
}

export async function leaveClassroom(classroomId: string): Promise<void> {
  const parsedId = uuidSchema.safeParse(classroomId);
  if (!parsedId.success) {
    throw new BffRequestError(400, {
      code: "INVALID_CLASSROOM_ID",
      message: "ID kelas tidak valid.",
    });
  }
  const response = await callAuthenticatedFastApi(
    `/v1/classrooms/${encodeURIComponent(parsedId.data)}/leave`,
    { method: "DELETE" },
  );
  if (!response.ok && response.status !== 204) {
    throw parseBackendError(
      response.status,
      response.body,
      "CLASSROOM_LEAVE_FAILED",
      "Gagal keluar dari kelas.",
    );
  }
}

export async function removeClassroomMember(
  classroomId: string,
  memberUserId: string,
): Promise<void> {
  const parsedClassId = uuidSchema.safeParse(classroomId);
  const parsedUserId = uuidSchema.safeParse(memberUserId);
  if (!parsedClassId.success || !parsedUserId.success) {
    throw new BffRequestError(400, {
      code: "INVALID_ID",
      message: "ID kelas atau anggota tidak valid.",
    });
  }
  const response = await callAuthenticatedFastApi(
    `/v1/classrooms/${encodeURIComponent(parsedClassId.data)}/members/${encodeURIComponent(parsedUserId.data)}`,
    { method: "DELETE" },
  );
  if (!response.ok && response.status !== 204) {
    throw parseBackendError(
      response.status,
      response.body,
      "MEMBER_REMOVE_FAILED",
      "Gagal mengeluarkan anggota dari kelas.",
    );
  }
}
