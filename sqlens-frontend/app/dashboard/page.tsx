import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { DashboardMetrics } from "@/components/dashboard/dashboard-metrics";
import { LearningProgress } from "@/components/dashboard/learning-progress";
import { ContinueLearningCard } from "@/components/dashboard/continue-learning-card";
import { RecentQueriesTable } from "@/components/dashboard/recent-queries-table";
import { WeeklyActivityChart } from "@/components/dashboard/weekly-activity-chart";
import { TopicsToReview } from "@/components/dashboard/topics-to-review";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { getDashboardSummary } from "@/lib/data/dashboard";
import {
  buildDashboardSummary,
  type DashboardSummary,
} from "@/lib/data/dashboard-summary";
import { getAllModules } from "@/lib/data/learning";

export const metadata: Metadata = {
  title: "Dashboard Belajar",
  description:
    "Pantau progres belajar SQL kamu, lihat riwayat query terbaru, dan lanjutkan materi yang belum selesai di Dashboard Belajar SQLens.",
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams?: Promise<{ forbidden?: string }>;
}) {
  const resolvedParams = searchParams ? await searchParams : undefined;
  const isForbiddenLecturer = resolvedParams?.forbidden === "lecturer";

  let unavailable = false;
  let summary: DashboardSummary;
  try {
    summary = await getDashboardSummary();
  } catch {
    unavailable = true;
    const baseModules = await getAllModules();
    summary = buildDashboardSummary([], baseModules);
  }

  return (
    <div className="space-y-8">
      {isForbiddenLecturer && (
        <div
          role="alert"
          className="border-3 border-[#111111] bg-[#FFE6E6] p-4 shadow-[4px_4px_0_#111111] flex items-start gap-3 text-xs sm:text-sm font-mono text-[#991B1B]"
        >
          <ShieldAlert size={18} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-black uppercase">Akses Portal Dosen Dibatasi</p>
            <p className="font-medium mt-0.5 text-[#111111]">
              Halaman Portal Dosen hanya tersedia untuk akun dengan peran Dosen.
              Kamu dialihkan kembali ke Dashboard Mahasiswa.
            </p>
          </div>
        </div>
      )}
      {/* Section 1: Welcome Hero Section */}
      <section
        className="neo-card-yellow p-6 sm:p-8 lg:p-10 relative overflow-hidden"
        aria-labelledby="hero-title"
      >
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-8 relative z-10">
          <div className="space-y-4 max-w-2xl">
            <div className="inline-flex items-center gap-2 flex-wrap">
              <span className="neo-badge neo-badge-dark text-xs py-1 px-2.5">
                Topik Berikutnya: {summary.nextModule.title}
              </span>
              <span className="font-mono text-xs font-bold bg-white px-2.5 py-1 border-2 border-[#111111] shadow-[2px_2px_0_#111111] hidden sm:inline-block">
                {summary.nextModule.id} &bull; {summary.overallProgressPercent}%
                Selesai
              </span>
            </div>

            <h1
              id="hero-title"
              className="text-3xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight leading-tight text-[#111111]"
            >
              SELAMAT DATANG KEMBALI. <br />
              SIAP MENULIS QUERY?
            </h1>

            <p className="text-sm sm:text-base text-[#111111] font-semibold leading-relaxed">
              Lanjutkan progres belajar SQL kamu, uji coba logika eksekusi
              query, dan pelajari relasi antar tabel dengan simulasi visual
              interaktif.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href={`/dashboard/learning/${summary.nextModule.slug}`}
                className="neo-btn neo-btn-dark text-xs sm:text-sm py-2.5 px-5"
              >
                LANJUT BELAJAR &rarr;
              </Link>
              <Link
                href="/dashboard/playground"
                className="neo-btn neo-btn-white text-xs sm:text-sm py-2.5 px-5"
              >
                BUKA SQL PLAYGROUND
              </Link>
            </div>
          </div>

          {/* Quick Target / Status Widget on the Right */}
          <div className="bg-white border-3 border-[#111111] p-5 sm:p-6 shadow-[5px_5px_0_#111111] max-w-sm w-full space-y-3.5 font-mono text-xs shrink-0 self-start xl:self-center">
            <div className="flex items-center justify-between border-b-2 border-[#111111] pb-2.5">
              <span className="font-black uppercase tracking-wider text-[#111111] flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#00D084] animate-pulse" />
                RINGKASAN SESI
              </span>
              <span className="text-[10px] font-bold bg-[#FFF3A3] px-2 py-0.5 border border-[#111111]">
                AKTIF
              </span>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs gap-2">
                <span className="text-[#666666]">Modul Aktif:</span>
                <span className="font-bold text-[#111111] text-right">
                  {summary.nextModule.id} ({summary.nextModule.difficulty})
                </span>
              </div>
              <div className="flex justify-between items-center text-xs gap-2">
                <span className="text-[#666666]">Query Berhasil:</span>
                <span className="font-bold text-[#111111]">
                  {summary.successfulQueries} / {summary.totalQueries} (
                  {summary.successRate}%)
                </span>
              </div>
              <div className="flex justify-between items-center text-xs gap-2">
                <span className="text-[#666666]">Perlu Review:</span>
                <span className="font-bold text-[#FF5A5F]">
                  {summary.failedQueries} Query Gagal
                </span>
              </div>
            </div>
            <div className="pt-2 border-t-2 border-[#111111]">
              <Link
                href={`/dashboard/playground?q=${encodeURIComponent(summary.nextModule.sampleQuery)}`}
                className="neo-btn text-xs py-2 px-3 w-full text-center block hover:bg-[#FFD600]"
              >
                LATIHAN SEKARANG &rarr;
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Summary Metrics (4 Cards) */}
      <DashboardMetrics
        queriesCount={summary.totalQueries}
        completedCount={summary.completedModulesCount}
        streakDays={summary.activeDaysStreak}
        reviewCount={summary.failedQueries}
      />

      {/* Section 3: Dual Grid (Learning Progress & Continue Learning) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7">
          <LearningProgress
            modules={summary.modules}
            overallPercent={summary.overallProgressPercent}
            unavailable={unavailable}
          />
        </div>

        <div className="lg:col-span-5">
          <ContinueLearningCard
            module={summary.nextModule}
            completedCount={summary.completedModulesCount}
            totalModules={summary.modules.length}
          />
        </div>
      </div>

      {/* Section 4: Recent Queries & Interactive Filter */}
      <RecentQueriesTable initialActivities={summary.recentActivities} />

      {/* Section 5: Topics to Review & Weekly Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5">
          <TopicsToReview
            totalQueries={summary.totalQueries}
            failedQueries={summary.failedQueries}
            recentActivities={summary.recentActivities}
            nextModule={summary.nextModule}
          />
        </div>

        <div className="lg:col-span-7">
          <WeeklyActivityChart
            days={summary.weeklyDays}
            totalQueries={summary.weeklyTotal}
            peakDay={summary.peakDayLabel}
          />
        </div>
      </div>

      {/* Section 6: Quick Actions */}
      <QuickActions />
    </div>
  );
}
