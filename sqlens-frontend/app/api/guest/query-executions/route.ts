import { NextResponse } from "next/server";

import { queryExecutionRequestSchema } from "@/lib/api/contracts/query-execution";
import { toSafeBffError } from "@/lib/api/server/errors";
import { executeGuestQuery } from "@/lib/api/server/guest";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        code: "INVALID_REQUEST",
        message: "Body JSON tidak valid.",
        hint: "Pastikan permintaan mengirim objek JSON dengan field 'query'.",
      },
      { status: 400 },
    );
  }

  const input = queryExecutionRequestSchema.safeParse(body);
  if (!input.success) {
    const queryErr =
      input.error.flatten().fieldErrors.query?.[0] || "Query SQL tidak valid.";
    return NextResponse.json(
      {
        code: "INVALID_QUERY",
        message: queryErr,
        hint: "Tulis satu perintah SELECT atau WITH ... SELECT minimal 5 karakter (contoh: SELECT * FROM students;).",
        fieldErrors: input.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const forwardedFor = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  const clientIp =
    forwardedFor?.split(",")[0]?.trim() || realIp?.trim() || undefined;

  try {
    const response = await executeGuestQuery(input.data, clientIp);
    return NextResponse.json(response.payload, { status: response.status });
  } catch (error) {
    const safeError = toSafeBffError(error);
    return NextResponse.json(safeError.payload, { status: safeError.status });
  }
}
