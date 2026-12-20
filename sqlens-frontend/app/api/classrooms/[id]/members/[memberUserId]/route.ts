import { NextResponse } from "next/server";
import { removeClassroomMember } from "@/lib/api/server/classrooms";
import { toSafeBffError } from "@/lib/api/server/errors";
import { requireDosenApiSession } from "@/lib/auth/guards";

export const runtime = "nodejs";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; memberUserId: string }> },
): Promise<NextResponse> {
  try {
    await requireDosenApiSession();
  } catch (error) {
    const safeError = toSafeBffError(error);
    return NextResponse.json(safeError.payload, { status: safeError.status });
  }

  const { id, memberUserId } = await context.params;
  try {
    await removeClassroomMember(id, memberUserId);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    const safeError = toSafeBffError(error);
    return NextResponse.json(safeError.payload, { status: safeError.status });
  }
}
