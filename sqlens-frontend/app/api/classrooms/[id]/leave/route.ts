import { NextResponse } from "next/server";
import { leaveClassroom } from "@/lib/api/server/classrooms";
import { toSafeBffError } from "@/lib/api/server/errors";

export const runtime = "nodejs";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const { id } = await context.params;
  try {
    await leaveClassroom(id);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    const safeError = toSafeBffError(error);
    return NextResponse.json(safeError.payload, { status: safeError.status });
  }
}
