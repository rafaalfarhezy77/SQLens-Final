import { NextResponse } from "next/server";
import { classroomCreateSchema } from "@/lib/api/contracts/classrooms";
import {
  createClassroom,
  listMyClassrooms,
} from "@/lib/api/server/classrooms";
import { toSafeBffError } from "@/lib/api/server/errors";
import { requireDosenApiSession } from "@/lib/auth/guards";

export const runtime = "nodejs";

export async function GET(): Promise<NextResponse> {
  try {
    const items = await listMyClassrooms();
    return NextResponse.json({ items });
  } catch (error) {
    const safeError = toSafeBffError(error);
    return NextResponse.json(safeError.payload, { status: safeError.status });
  }
}

export async function POST(request: Request): Promise<NextResponse> {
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

  const parsed = classroomCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: "VALIDATION_ERROR",
        message: "Data kelas tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  try {
    const created = await createClassroom(parsed.data);
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    const safeError = toSafeBffError(error);
    return NextResponse.json(safeError.payload, { status: safeError.status });
  }
}
