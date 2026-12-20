import { NextResponse } from "next/server";
import { toSafeBffError } from "@/lib/api/server/errors";
import { getStudentActivitiesForLecturer } from "@/lib/api/server/lecturer";
import { requireDosenApiSession } from "@/lib/auth/guards";

export const runtime = "nodejs";

export async function GET(request: Request): Promise<NextResponse> {
  try {
    await requireDosenApiSession();
    const { searchParams } = new URL(request.url);
    const classroomId = searchParams.get("classroomId") || undefined;
    const activities = await getStudentActivitiesForLecturer(classroomId);
    return NextResponse.json(activities);
  } catch (error) {
    const safeError = toSafeBffError(error);
    return NextResponse.json(safeError.payload, { status: safeError.status });
  }
}
