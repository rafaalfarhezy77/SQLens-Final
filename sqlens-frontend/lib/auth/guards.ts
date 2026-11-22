import "server-only";

import { redirect } from "next/navigation";
import { BffRequestError } from "@/lib/api/server/errors";
import { getSession, type SessionUser } from "@/lib/auth/session";

export async function requireSession(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) redirect("/login?unauthorized=1");
  return session;
}

export async function requireDosen(): Promise<SessionUser> {
  const session = await requireSession();
  if (session.role !== "dosen") redirect("/dashboard?forbidden=lecturer");
  return session;
}

export async function requireDosenApiSession(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) {
    throw new BffRequestError(401, {
      code: "UNAUTHORIZED",
      message: "Sesi pengguna tidak tersedia.",
    });
  }
  if (session.role !== "dosen") {
    throw new BffRequestError(403, {
      code: "FORBIDDEN",
      message: "Akses khusus dosen.",
    });
  }
  return session;
}
