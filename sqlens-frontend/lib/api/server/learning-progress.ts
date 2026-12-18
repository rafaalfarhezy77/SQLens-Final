import "server-only";

import {
  moduleProgressItemSchema,
  moduleProgressListResponseSchema,
  type ModuleProgressItem,
  type ModuleProgressUpdateRequest,
} from "@/lib/api/contracts/learning-progress";
import { BffRequestError } from "@/lib/api/server/errors";
import { callAuthenticatedFastApi } from "@/lib/api/server/fastapi-client";

export async function listLearningProgressForCurrentUser(): Promise<
  ModuleProgressItem[]
> {
  const response = await callAuthenticatedFastApi("/v1/learning/progress", {
    method: "GET",
  });

  if (!response.ok) {
    throw new BffRequestError(response.status, {
      code: "LEARNING_PROGRESS_FETCH_FAILED",
      message: "Gagal memuat progres modul pembelajaran.",
    });
  }

  const parsed = moduleProgressListResponseSchema.safeParse(response.body);
  if (!parsed.success) {
    console.error("Learning progress list validation failed:", parsed.error);
    throw new BffRequestError(502, {
      code: "BACKEND_RESPONSE_INVALID",
      message: "Format progres pembelajaran dari server tidak valid.",
    });
  }

  return parsed.data.items;
}

export async function updateLearningProgressForCurrentUser(
  moduleId: string,
  payload: ModuleProgressUpdateRequest,
): Promise<ModuleProgressItem> {
  const cleanId = moduleId.trim();
  if (!cleanId) {
    throw new BffRequestError(400, {
      code: "INVALID_MODULE_ID",
      message: "ID modul tidak valid.",
    });
  }

  const response = await callAuthenticatedFastApi(
    `/v1/learning/progress/${encodeURIComponent(cleanId)}`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
  );

  if (!response.ok) {
    throw new BffRequestError(response.status, {
      code: "LEARNING_PROGRESS_UPDATE_FAILED",
      message: "Gagal menyimpan progres modul pembelajaran.",
    });
  }

  const parsed = moduleProgressItemSchema.safeParse(response.body);
  if (!parsed.success) {
    console.error("Learning progress item validation failed:", parsed.error);
    throw new BffRequestError(502, {
      code: "BACKEND_RESPONSE_INVALID",
      message: "Format respons progres modul dari server tidak valid.",
    });
  }

  return parsed.data;
}
