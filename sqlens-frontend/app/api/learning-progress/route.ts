import { NextResponse } from "next/server";
import { toSafeBffError } from "@/lib/api/server/errors";
import { getStudentProgressForLecturer } from "@/lib/api/server/lecturer";
import { requireDosenApiSession } from "@/lib/auth/guards";

export const runtime = "nodejs";

export async function GET(): Promise<NextResponse> {
  try {
    await requireDosenApiSession();
    const progress = await getStudentProgressForLecturer();
    return NextResponse.json(progress);
  } catch (error) {
    const safeError = toSafeBffError(error);
    return NextResponse.json(safeError.payload, { status: safeError.status });
  }
}
