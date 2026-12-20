import { NextResponse } from "next/server";
import { resetClassroomJoinCode } from "@/lib/api/server/classrooms";
import { toSafeBffError } from "@/lib/api/server/errors";
import { requireDosenApiSession } from "@/lib/auth/guards";

export const runtime = "nodejs";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    await requireDosenApiSession();
  } catch (error) {
    const safeError = toSafeBffError(error);
    return NextResponse.json(safeError.payload, { status: safeError.status });
  }

  const { id } = await context.params;
  try {
    const updated = await resetClassroomJoinCode(id);
    return NextResponse.json(updated);
  } catch (error) {
    const safeError = toSafeBffError(error);
    return NextResponse.json(safeError.payload, { status: safeError.status });
  }
}
