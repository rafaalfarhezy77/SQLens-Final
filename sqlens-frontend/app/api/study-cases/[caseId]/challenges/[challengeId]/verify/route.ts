import { NextResponse } from "next/server";
import { z } from "zod";
import { callAuthenticatedFastApi } from "@/lib/api/server/fastapi-client";
import { toSafeBffError } from "@/lib/api/server/errors";

export const runtime = "nodejs";

const verifyRequestSchema = z.object({
  query: z.string().trim().min(5, "Query SQL minimal 5 karakter").max(500),
});

export async function POST(
  request: Request,
  {
    params,
  }: { params: Promise<{ caseId: string; challengeId: string }> },
): Promise<NextResponse> {
  const { caseId, challengeId } = await params;
  try {
    const body = await request.json();
    const parsed = verifyRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          code: "INVALID_QUERY",
          message:
            parsed.error.flatten().fieldErrors.query?.[0] ||
            "Query SQL tidak valid.",
        },
        { status: 400 },
      );
    }

    const response = await callAuthenticatedFastApi(
      `/v1/study-cases/${encodeURIComponent(caseId)}/challenges/${encodeURIComponent(challengeId)}/verify`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      },
    );

    return NextResponse.json(response.body, { status: response.status });
  } catch (error) {
    const safeError = toSafeBffError(error);
    return NextResponse.json(safeError.payload, { status: safeError.status });
  }
}
