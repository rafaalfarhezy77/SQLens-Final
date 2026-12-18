import Link from "next/link";
import type { LessonModule } from "@/lib/data/learning";

export interface ContinueLearningCardProps {
  module: LessonModule;
  completedCount: number;
  totalModules: number;
}

export function ContinueLearningCard({
  module,
  completedCount,
  totalModules,
}: ContinueLearningCardProps) {
  const statusBadge =
    module.status === "Selesai"
      ? "SEMUA MODUL SELESAI"
      : module.status === "Sedang Berjalan"
        ? "SEDANG BERJALAN"
        : "SELANJUTNYA";
  const overallPercent =
    totalModules > 0 ? Math.round((completedCount / totalModules) * 100) : 0;

  return (
    <section
      id="continue"
      className="neo-card p-6 sm:p-7 bg-[#FFF3A3] flex flex-col justify-between space-y-6"
      aria-labelledby="continue-heading"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="neo-badge neo-badge-dark text-[10px]">
            {statusBadge}
          </span>
          <span className="font-mono text-xs font-bold text-[#666666]">
            {module.id}
          </span>
        </div>

        <div>
          <h2
            id="continue-heading"
            className="font-mono text-xs font-bold uppercase tracking-wider text-[#555555]"
          >
            LANJUTKAN BELAJAR
          </h2>
          <h3 className="text-2xl font-black uppercase tracking-tight text-[#111111] mt-1">
            {module.title}
          </h3>
          <span className="font-mono text-xs font-bold text-[#444444] block mt-0.5">
            Tingkat: {module.difficulty}
          </span>
        </div>

        <p className="text-xs sm:text-sm text-[#222222] font-medium leading-relaxed">
          {module.description}
        </p>

        <div className="p-3 bg-white border-2 border-[#111111] space-y-1.5 shadow-[2px_2px_0_#111111]">
          <div className="flex items-center justify-between text-xs font-mono font-bold">
            <span>
              {completedCount} / {totalModules} modul selesai
            </span>
            <span>{overallPercent}%</span>
          </div>
          <div className="w-full h-2.5 bg-[#F7F7F2] border border-[#111111]">
            <div
              className="h-full bg-[#FFD600]"
              style={{ width: `${overallPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Card Action Buttons */}
      <div className="pt-4 border-t-2 border-[#111111] space-y-2.5">
        <Link
          href={`/dashboard/learning/${module.slug}`}
          className="neo-btn text-xs py-2.5 px-4 w-full text-center"
        >
          BUKA MODUL &rarr;
        </Link>
        <Link
          href={`/dashboard/playground?q=${encodeURIComponent(module.sampleQuery)}`}
          className="neo-btn neo-btn-white text-xs py-2 px-4 w-full text-center"
        >
          LATIHAN DI PLAYGROUND
        </Link>
      </div>
    </section>
  );
}
