import "server-only";

import { z } from "zod";
import {
  materialAttachmentSchema,
  materialSchema,
  type Material,
  type MaterialAttachment,
  type MaterialUpdateInput,
  type MaterialWriteInput,
} from "@/lib/api/contracts/lecturer";
import { apiErrorSchema } from "@/lib/api/contracts/api-error";
import {
  callAuthenticatedFastApi,
  callAuthenticatedFastApiRaw,
} from "@/lib/api/server/fastapi-client";
import { BffRequestError } from "@/lib/api/server/errors";

const materialListResponseSchema = z.object({
  items: z.array(materialSchema),
});
const uuidSchema = z.string().uuid();

export async function listMaterialsForCurrentUser(
  classroomId?: string,
): Promise<Material[]> {
  const query = classroomId
    ? `?classroomId=${encodeURIComponent(classroomId)}`
    : "";
  const response = await callAuthenticatedFastApi(`/v1/materials${query}`, {
    method: "GET",
  });

  if (!response.ok) {
    throw new BffRequestError(response.status, {
      code: "MATERIALS_FETCH_FAILED",
      message: "Gagal memuat materi pembelajaran.",
    });
  }

  const parsed = materialListResponseSchema.safeParse(response.body);
  if (!parsed.success) {
    console.error("Materials list schema validation failed:", parsed.error);
    throw new BffRequestError(502, {
      code: "BACKEND_RESPONSE_INVALID",
      message: "Format daftar materi dari server tidak valid.",
    });
  }

  return parsed.data.items;
}

export async function getMaterialByIdForCurrentUser(
  id: string,
): Promise<Material | null> {
  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return null;
  }

  const response = await callAuthenticatedFastApi(
    `/v1/materials/${encodeURIComponent(parsedId.data)}`,
    {
      method: "GET",
    },
  );

  if (!response.ok) {
    return null;
  }

  const parsed = materialSchema.safeParse(response.body);
  if (!parsed.success) {
    console.error("Material detail schema validation failed:", parsed.error);
    throw new BffRequestError(502, {
      code: "BACKEND_RESPONSE_INVALID",
      message: "Format detail materi dari server tidak valid.",
    });
  }
  return parsed.data;
}

export async function createMaterialForCurrentUser(
  data: MaterialWriteInput,
): Promise<Material> {
  const response = await callAuthenticatedFastApi("/v1/materials", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const publicError = apiErrorSchema.safeParse(response.body);
    throw new BffRequestError(
      response.status,
      publicError.success
        ? publicError.data
        : {
            code: "MATERIAL_CREATE_FAILED",
            message: "Gagal membuat materi pembelajaran.",
          },
    );
  }

  const parsed = materialSchema.safeParse(response.body);
  if (!parsed.success) {
    throw new BffRequestError(500, {
      code: "INVALID_RESPONSE",
      message: "Format materi baru tidak valid.",
    });
  }

  return parsed.data;
}

export async function updateMaterialForCurrentUser(
  id: string,
  data: MaterialUpdateInput,
): Promise<Material> {
  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    throw new BffRequestError(400, {
      code: "INVALID_MATERIAL_ID",
      message: "ID materi tidak valid.",
    });
  }

  const response = await callAuthenticatedFastApi(
    `/v1/materials/${encodeURIComponent(parsedId.data)}`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    },
  );

  if (!response.ok) {
    const publicError = apiErrorSchema.safeParse(response.body);
    throw new BffRequestError(
      response.status,
      publicError.success
        ? publicError.data
        : {
            code: "MATERIAL_UPDATE_FAILED",
            message: "Gagal memperbarui materi pembelajaran.",
          },
    );
  }

  const parsed = materialSchema.safeParse(response.body);
  if (!parsed.success) {
    throw new BffRequestError(500, {
      code: "INVALID_RESPONSE",
      message: "Format materi diperbarui tidak valid.",
    });
  }

  return parsed.data;
}

export async function deleteMaterialForCurrentUser(id: string): Promise<void> {
  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    throw new BffRequestError(400, {
      code: "INVALID_MATERIAL_ID",
      message: "ID materi tidak valid.",
    });
  }

  const response = await callAuthenticatedFastApi(
    `/v1/materials/${encodeURIComponent(parsedId.data)}`,
    {
      method: "DELETE",
    },
  );

  if (!response.ok && response.status !== 204) {
    throw new BffRequestError(response.status, {
      code: "MATERIAL_DELETE_FAILED",
      message: "Gagal menghapus materi pembelajaran.",
    });
  }
}

export async function uploadMaterialAttachmentForCurrentUser(
  materialId: string,
  payload: { fileName: string; contentType?: string; dataBase64: string },
): Promise<MaterialAttachment> {
  const parsedId = uuidSchema.safeParse(materialId);
  if (!parsedId.success) {
    throw new BffRequestError(400, {
      code: "INVALID_MATERIAL_ID",
      message: "ID materi tidak valid.",
    });
  }

  const response = await callAuthenticatedFastApi(
    `/v1/materials/${encodeURIComponent(parsedId.data)}/attachments`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      timeoutMs: 30_000,
    },
  );

  if (!response.ok) {
    const publicError = apiErrorSchema.safeParse(response.body);
    throw new BffRequestError(
      response.status,
      publicError.success
        ? publicError.data
        : {
            code: "ATTACHMENT_UPLOAD_FAILED",
            message: "Gagal mengunggah lampiran materi.",
          },
    );
  }

  const parsed = materialAttachmentSchema.safeParse(response.body);
  if (!parsed.success) {
    throw new BffRequestError(502, {
      code: "BACKEND_RESPONSE_INVALID",
      message: "Format metadata lampiran dari server tidak valid.",
    });
  }

  return parsed.data;
}

export async function deleteMaterialAttachmentForCurrentUser(
  materialId: string,
  attachmentId: string,
): Promise<void> {
  const parsedMaterialId = uuidSchema.safeParse(materialId);
  const parsedAttachmentId = uuidSchema.safeParse(attachmentId);
  if (!parsedMaterialId.success || !parsedAttachmentId.success) {
    throw new BffRequestError(400, {
      code: "INVALID_ID",
      message: "ID materi atau lampiran tidak valid.",
    });
  }

  const response = await callAuthenticatedFastApi(
    `/v1/materials/${encodeURIComponent(parsedMaterialId.data)}/attachments/${encodeURIComponent(parsedAttachmentId.data)}`,
    {
      method: "DELETE",
    },
  );

  if (!response.ok && response.status !== 204) {
    const publicError = apiErrorSchema.safeParse(response.body);
    throw new BffRequestError(
      response.status,
      publicError.success
        ? publicError.data
        : {
            code: "ATTACHMENT_DELETE_FAILED",
            message: "Gagal menghapus lampiran materi.",
          },
    );
  }
}

export async function downloadMaterialAttachmentForCurrentUser(
  materialId: string,
  attachmentId: string,
  inline: boolean,
): Promise<Response> {
  const parsedMaterialId = uuidSchema.safeParse(materialId);
  const parsedAttachmentId = uuidSchema.safeParse(attachmentId);
  if (!parsedMaterialId.success || !parsedAttachmentId.success) {
    throw new BffRequestError(400, {
      code: "INVALID_ID",
      message: "ID materi atau lampiran tidak valid.",
    });
  }

  const query = inline ? "?inline=true" : "";
  const response = await callAuthenticatedFastApiRaw(
    `/v1/materials/${encodeURIComponent(parsedMaterialId.data)}/attachments/${encodeURIComponent(parsedAttachmentId.data)}/download${query}`,
    {
      method: "GET",
      timeoutMs: 30_000,
    },
  );

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const publicError = apiErrorSchema.safeParse(body);
    throw new BffRequestError(
      response.status,
      publicError.success
        ? publicError.data
        : {
            code: "ATTACHMENT_DOWNLOAD_FAILED",
            message: "Gagal mengunduh lampiran materi.",
          },
    );
  }

  return response;
}
