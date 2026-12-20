import { NextResponse } from "next/server";
import { materialWriteSchema } from "@/lib/api/contracts/lecturer";
import { toSafeBffError } from "@/lib/api/server/errors";
import {
  listMaterialsForCurrentUser,
  createMaterialForCurrentUser,
} from "@/lib/api/server/materials";
import { requireDosenApiSession } from "@/lib/auth/guards";

export const runtime = "nodejs";

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const classroomId = searchParams.get("classroomId") || undefined;
    const materials = await listMaterialsForCurrentUser(classroomId);
    return NextResponse.json(materials);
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
      { code: "INVALID_REQUEST", message: "Body JSON tidak valid." },
      { status: 400 },
    );
  }

  const parsed = materialWriteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: "VALIDATION_ERROR",
        message: "Data materi tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  try {
    const newMaterial = await createMaterialForCurrentUser(parsed.data);
    return NextResponse.json(newMaterial, { status: 201 });
  } catch (error) {
    const safeError = toSafeBffError(error);
    return NextResponse.json(safeError.payload, { status: safeError.status });
  }
}
