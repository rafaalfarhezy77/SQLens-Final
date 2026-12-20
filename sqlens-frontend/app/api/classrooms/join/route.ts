import { NextResponse } from "next/server";
import { joinClassroomSchema } from "@/lib/api/contracts/classrooms";
import { joinClassroomByCode } from "@/lib/api/server/classrooms";
import { toSafeBffError } from "@/lib/api/server/errors";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { code: "INVALID_JSON", message: "Body JSON tidak valid." },
      { status: 400 },
    );
  }

  const parsed = joinClassroomSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: "VALIDATION_ERROR",
        message: "Kode kelas tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  try {
    const classroom = await joinClassroomByCode(parsed.data.joinCode);
    return NextResponse.json(classroom, { status: 200 });
  } catch (error) {
    const safeError = toSafeBffError(error);
    return NextResponse.json(safeError.payload, { status: safeError.status });
  }
}
