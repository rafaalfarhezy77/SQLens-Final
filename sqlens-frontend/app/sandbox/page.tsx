import type { Metadata } from "next";
import Link from "next/link";
import { toDatasetTables } from "@/lib/api/contracts/study-cases";
import {
  FALLBACK_ACADEMIC_TABLES,
  GUEST_DEFAULT_PRESETS,
  GUEST_DEFAULT_QUERY,
  getGuestAcademicStudyCase,
} from "@/lib/api/server/guest";
import { getSession } from "@/lib/auth/session";
import { GuestSandboxClient } from "@/components/sandbox/guest-sandbox-client";

export const metadata: Metadata = {
  title: "SQL Guest Sandbox — Coba SQLens Tanpa Login",
  description:
    "Jalankan query SQL langsung di browser pada dataset akademik dengan visualisasi Packet Tracer Topology tanpa perlu login.",
};

export default async function GuestSandboxPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [resolvedParams, session, studyCase] = await Promise.all([
    searchParams,
    getSession(),
    getGuestAcademicStudyCase(),
  ]);

  const tables =
    studyCase && studyCase.tables.length > 0
      ? toDatasetTables(studyCase.tables)
      : FALLBACK_ACADEMIC_TABLES;

  const initialQuery = resolvedParams.q || GUEST_DEFAULT_QUERY;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F2] text-[#111111] bg-grid-pattern selection:bg-[#FFD600] selection:text-[#111111]">
      {/* Public Top Bar */}
      <header className="sticky top-0 z-40 bg-white border-b-4 border-[#111111] shadow-[0_4px_0_#111111]">
        <div className="dashboard-container flex items-center justify-between h-16 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="flex items-center gap-2.5 group shrink-0"
            >
              <div className="w-9 h-9 bg-[#FFD600] border-2 border-[#111111] shadow-[2px_2px_0_#111111] flex items-center justify-center font-mono font-black text-base">
                SQ
              </div>
              <span className="font-black tracking-tight text-lg leading-none">
                SQLENS
              </span>
            </Link>
            <span className="hidden sm:inline-block neo-badge neo-badge-yellow text-[10px]">
              GUEST SANDBOX
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {session ? (
              <Link
                href="/dashboard"
                className="neo-btn text-xs py-2 px-3.5 shadow-[2px_2px_0_#111111]"
              >
                Buka Dashboard Penuh &rarr;
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-3 py-1.5 font-mono font-bold text-xs uppercase text-[#111111] hover:bg-[#FFF3A3] border-2 border-transparent hover:border-[#111111] transition-all"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="neo-btn text-xs py-2 px-3.5 shadow-[2px_2px_0_#111111]"
                >
                  Daftar Gratis
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="dashboard-container flex-1 w-full py-6 sm:py-8">
        <GuestSandboxClient
          initialQuery={initialQuery}
          tables={tables}
          presets={GUEST_DEFAULT_PRESETS}
          isAuthenticated={Boolean(session)}
        />
      </main>
    </div>
  );
}
