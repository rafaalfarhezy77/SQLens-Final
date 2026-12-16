import "server-only";

import {
  studyCaseDetailSchema,
  studyCaseListResponseSchema,
  type StudyCaseDetail,
  type StudyCaseSummary,
} from "@/lib/api/contracts/study-cases";
import { callAuthenticatedFastApi } from "@/lib/api/server/fastapi-client";
import { BffRequestError } from "@/lib/api/server/errors";

export async function getStudyCases(): Promise<StudyCaseSummary[]> {
  const response = await callAuthenticatedFastApi("/v1/study-cases", {
    method: "GET",
  });

  if (!response.ok) {
    throw new BffRequestError(response.status, {
      code: "STUDY_CASES_UNAVAILABLE",
      message: "Daftar studi kasus tidak dapat dimuat.",
    });
  }

  const parsed = studyCaseListResponseSchema.safeParse(response.body);
  if (!parsed.success) {
    console.error("Study cases list schema validation failed:", parsed.error);
    throw new BffRequestError(502, {
      code: "BACKEND_RESPONSE_INVALID",
      message: "Format daftar studi kasus dari server tidak valid.",
    });
  }

  return parsed.data.items;
}

const CASE_ID_REGEX = /^[a-z0-9_-]{1,64}$/i;

export async function getStudyCaseDetail(
  caseId: string,
): Promise<StudyCaseDetail | null> {
  if (!CASE_ID_REGEX.test(caseId)) {
    return null;
  }

  const response = await callAuthenticatedFastApi(
    `/v1/study-cases/${encodeURIComponent(caseId)}`,
    {
      method: "GET",
    },
  );

  if (!response.ok) {
    return null;
  }

  const parsed = studyCaseDetailSchema.safeParse(response.body);
  if (!parsed.success) {
    console.error("Study case detail schema validation failed:", parsed.error);
    throw new BffRequestError(502, {
      code: "BACKEND_RESPONSE_INVALID",
      message: "Format detail studi kasus dari server tidak valid.",
    });
  }

  return parsed.data;
}
