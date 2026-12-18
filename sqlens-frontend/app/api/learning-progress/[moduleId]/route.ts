import { NextResponse } from "next/server";
import { moduleProgressUpdateRequestSchema } from "@/lib/api/contracts/learning-progress";
import { toSafeBffError } from "@/lib/api/server/errors";
import { updateLearningProgressForCurrentUser } from "@/lib/api/server/learning-progress";
import { getSession } from "@/lib/auth/session";

export const runtime = "nodejs";

export async function PUT(
  request: Request,
  context: { params: Promise<{ moduleId: string }> },
): Promise<NextResponse> {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { code: "UNAUTHORIZED", message: "Sesi pengguna tidak tersedia." },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { code: "INVALID_REQUEST", message: "Body JSON tidak valid." },
      { status: 400 },
    );
  }

  const parsed = moduleProgressUpdateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: "VALIDATION_ERROR",
        message: "Data progres modul tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  try {
    const { moduleId } = await context.params;
    const updated = await updateLearningProgressForCurrentUser(
      moduleId,
      parsed.data,
    );
    return NextResponse.json(updated);
  } catch (error) {
    const safeError = toSafeBffError(error);
    return NextResponse.json(safeError.payload, { status: safeError.status });
  }
}
