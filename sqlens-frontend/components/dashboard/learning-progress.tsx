import Link from "next/link";
import type { LessonModule } from "@/lib/data/learning";

export interface LearningProgressProps {
  modules: LessonModule[];
  overallPercent: number;
  unavailable?: boolean;
}

export function LearningProgress({
  modules,
  overallPercent,
  unavailable = false,
}: LearningProgressProps) {
  return (
    <section
      className="neo-card p-6 sm:p-7 bg-white space-y-6"
      aria-labelledby="progress-section-heading"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b-2 border-[#111111]">
        <div>
          <h2
            id="progress-section-heading"
            className="text-2xl font-black uppercase tracking-tight text-[#111111]"
          >
            PROGRES BELAJAR
          </h2>
          <p className="text-xs sm:text-sm text-[#555555] font-medium">
            Progres penyelesaian modul kurikulum dan mini-quiz SQL kamu.
          </p>
        </div>
        <span className="neo-badge neo-badge-dark text-xs">
          {overallPercent}% SELESAI
        </span>
      </div>

      {/* Horizontal Progress Bar */}
      <div className="space-y-1.5">
        <div className="w-full h-5 bg-[#F7F7F2] border-2 border-[#111111] p-0.5 shadow-[2px_2px_0_#111111]">
          <div
            className="h-full bg-[#00D084] border border-[#111111] transition-all duration-500"
            style={{ width: `${overallPercent}%` }}
            role="progressbar"
            aria-valuenow={overallPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Progres Belajar Keseluruhan ${overallPercent}%`}
          />
        </div>
      </div>

      {unavailable ? (
        <p role="alert" className="text-xs font-mono text-red-600">
          Kemajuan belum dapat dimuat dari layanan SQLens.
        </p>
      ) : null}

      {/* Topics List */}
      <ul
        className="space-y-2.5 pt-2 font-mono text-xs"
        aria-label="Daftar Modul Pembelajaran SQL"
      >
        {modules.map((topic) => {
          const badgeVariant =
            topic.status === "Selesai"
              ? "neo-badge-green"
              : topic.status === "Sedang Berjalan"
                ? "neo-badge"
                : "neo-badge-white";
          const statusLabel =
            topic.status === "Selesai"
              ? "SELESAI"
              : topic.status === "Sedang Berjalan"
                ? "SEDANG BERJALAN"
                : "BELUM DIMULAI";

          return (
            <li key={topic.id}>
              <Link
                href={`/dashboard/learning/${topic.slug}`}
                className="flex items-center justify-between gap-3 p-3 bg-[#F7F7F2] border-2 border-[#111111] shadow-[2px_2px_0_#111111] hover:bg-white transition-colors"
              >
                <span className="font-bold text-[#111111] leading-snug">
                  {topic.id} · {topic.title}
                </span>
                <span className={`shrink-0 neo-badge ${badgeVariant} text-[10px]`}>
                  {statusLabel}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
