import { NextResponse } from "next/server";
import { getSharedDatasets } from "@/lib/api/server/shared-datasets";
import { toSafeBffError } from "@/lib/api/server/errors";

export const runtime = "nodejs";

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const classroomId = searchParams.get("classroomId") || undefined;
    const items = await getSharedDatasets(classroomId);
    return NextResponse.json({ items });
  } catch (error) {
    const safeError = toSafeBffError(error);
    return NextResponse.json(safeError.payload, { status: safeError.status });
  }
}
