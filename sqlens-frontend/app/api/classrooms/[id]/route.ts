import { NextResponse } from "next/server";
import { classroomUpdateSchema } from "@/lib/api/contracts/classrooms";
import {
  deleteClassroom,
  getClassroomDetail,
  updateClassroom,
} from "@/lib/api/server/classrooms";
import { toSafeBffError } from "@/lib/api/server/errors";
import { requireDosenApiSession } from "@/lib/auth/guards";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(
  _request: Request,
  context: RouteContext,
): Promise<NextResponse> {
  const { id } = await context.params;
  try {
    const classroom = await getClassroomDetail(id);
    if (!classroom) {
      return NextResponse.json(
        { code: "CLASSROOM_NOT_FOUND", message: "Kelas tidak ditemukan." },
        { status: 404 },
      );
    }
    return NextResponse.json(classroom);
  } catch (error) {
    const safeError = toSafeBffError(error);
    return NextResponse.json(safeError.payload, { status: safeError.status });
  }
}

export async function PATCH(
  request: Request,
  context: RouteContext,
): Promise<NextResponse> {
  try {
    await requireDosenApiSession();
  } catch (error) {
    const safeError = toSafeBffError(error);
    return NextResponse.json(safeError.payload, { status: safeError.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { code: "INVALID_JSON", message: "Body JSON tidak valid." },
      { status: 400 },
    );
  }

  const parsed = classroomUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: "VALIDATION_ERROR",
        message: "Data pembaruan kelas tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const { id } = await context.params;
  try {
    const updated = await updateClassroom(id, parsed.data);
    return NextResponse.json(updated);
  } catch (error) {
    const safeError = toSafeBffError(error);
    return NextResponse.json(safeError.payload, { status: safeError.status });
  }
}

export async function DELETE(
  _request: Request,
  context: RouteContext,
): Promise<NextResponse> {
  try {
    await requireDosenApiSession();
  } catch (error) {
    const safeError = toSafeBffError(error);
    return NextResponse.json(safeError.payload, { status: safeError.status });
  }

  const { id } = await context.params;
  try {
    await deleteClassroom(id);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    const safeError = toSafeBffError(error);
    return NextResponse.json(safeError.payload, { status: safeError.status });
  }
}
