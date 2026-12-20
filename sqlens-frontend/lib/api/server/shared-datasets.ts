import "server-only";

import { z } from "zod";
import {
  sharedDatasetDetailSchema,
  sharedDatasetListSchema,
  type SharedDataset,
  type SharedDatasetDetail,
  type UploadSharedCsvInput,
  type UploadSharedSqlInput,
} from "@/lib/api/contracts/shared-datasets";
import { callAuthenticatedFastApi } from "@/lib/api/server/fastapi-client";
import { BffRequestError } from "@/lib/api/server/errors";

const uuidSchema = z.string().uuid();

export async function getSharedDatasets(
  classroomId?: string,
): Promise<SharedDataset[]> {
  const query = classroomId
    ? `?classroomId=${encodeURIComponent(classroomId)}`
    : "";
  const response = await callAuthenticatedFastApi(
    `/v1/shared-datasets${query}`,
    {
      method: "GET",
    },
  );

  if (!response.ok) {
    throw new BffRequestError(response.status, {
      code: "SHARED_DATASETS_FETCH_FAILED",
      message: "Daftar dataset kelas bersama tidak dapat dimuat.",
    });
  }

  const parsed = sharedDatasetListSchema.safeParse(response.body);
  if (!parsed.success) {
    console.error("Shared dataset list schema validation failed:", parsed.error);
    throw new BffRequestError(502, {
      code: "BACKEND_RESPONSE_INVALID",
      message: "Format daftar dataset bersama dari server tidak valid.",
    });
  }

  return parsed.data.items;
}

export async function getSharedDatasetDetail(
  datasetId: string,
): Promise<SharedDatasetDetail | null> {
  const parsedId = uuidSchema.safeParse(datasetId);
  if (!parsedId.success) {
    return null;
  }

  const response = await callAuthenticatedFastApi(
    `/v1/shared-datasets/${encodeURIComponent(parsedId.data)}`,
    {
      method: "GET",
    },
  );

  if (!response.ok) {
    return null;
  }

  const parsed = sharedDatasetDetailSchema.safeParse(response.body);
  if (!parsed.success) {
    console.error("Shared dataset detail schema validation failed:", parsed.error);
    throw new BffRequestError(502, {
      code: "BACKEND_RESPONSE_INVALID",
      message: "Format detail dataset bersama dari server tidak valid.",
    });
  }

  return parsed.data;
}

export async function uploadSharedCsv(
  input: UploadSharedCsvInput,
): Promise<SharedDatasetDetail> {
  const response = await callAuthenticatedFastApi(
    "/v1/lecturer/shared-datasets/upload-csv",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    },
  );

  if (!response.ok) {
    const errorBody = response.body as {
      message?: string;
      code?: string;
    } | null;
    throw new BffRequestError(response.status, {
      code: errorBody?.code || "UPLOAD_SHARED_CSV_FAILED",
      message:
        errorBody?.message || "Gagal mengunggah file CSV dataset bersama.",
    });
  }

  const parsed = sharedDatasetDetailSchema.safeParse(response.body);
  if (!parsed.success) {
    throw new BffRequestError(502, {
      code: "INVALID_BACKEND_RESPONSE",
      message: "Respon server tidak valid setelah upload dataset bersama.",
    });
  }

  return parsed.data;
}

export async function uploadSharedSql(
  input: UploadSharedSqlInput,
): Promise<SharedDatasetDetail> {
  const response = await callAuthenticatedFastApi(
    "/v1/lecturer/shared-datasets/upload-sql",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    },
  );

  if (!response.ok) {
    const errorBody = response.body as {
      message?: string;
      code?: string;
    } | null;
    throw new BffRequestError(response.status, {
      code: errorBody?.code || "UPLOAD_SHARED_SQL_FAILED",
      message:
        errorBody?.message || "Gagal mengunggah skrip SQL dataset bersama.",
    });
  }

  const parsed = sharedDatasetDetailSchema.safeParse(response.body);
  if (!parsed.success) {
    throw new BffRequestError(502, {
      code: "INVALID_BACKEND_RESPONSE",
      message: "Respon server tidak valid setelah upload dataset bersama.",
    });
  }

  return parsed.data;
}

export async function deleteSharedDataset(datasetId: string): Promise<void> {
  const parsedId = uuidSchema.safeParse(datasetId);
  if (!parsedId.success) {
    throw new BffRequestError(400, {
      code: "INVALID_DATASET_ID",
      message: "ID dataset bersama tidak valid.",
    });
  }

  const response = await callAuthenticatedFastApi(
    `/v1/lecturer/shared-datasets/${encodeURIComponent(parsedId.data)}`,
    {
      method: "DELETE",
    },
  );

  if (!response.ok && response.status !== 204) {
    const errorBody = response.body as {
      message?: string;
      code?: string;
    } | null;
    throw new BffRequestError(response.status, {
      code: errorBody?.code || "DELETE_FAILED",
      message: errorBody?.message || "Gagal menghapus dataset bersama.",
    });
  }
}
