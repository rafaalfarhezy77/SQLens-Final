import { NextResponse } from "next/server";
import { toSafeBffError } from "@/lib/api/server/errors";
import { listLearningProgressForCurrentUser } from "@/lib/api/server/learning-progress";
import { getSession } from "@/lib/auth/session";

export const runtime = "nodejs";

export async function GET(): Promise<NextResponse> {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { code: "UNAUTHORIZED", message: "Sesi pengguna tidak tersedia." },
      { status: 401 },
    );
  }

  try {
    const items = await listLearningProgressForCurrentUser();
    return NextResponse.json({ items });
  } catch (error) {
    const safeError = toSafeBffError(error);
    return NextResponse.json(safeError.payload, { status: safeError.status });
  }
}
