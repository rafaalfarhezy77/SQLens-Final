import type { Metadata } from "next";
import Link from "next/link";
import { Award, ArrowRight, BookOpen, Paperclip } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { stripMarkdownPreview } from "@/components/learning/markdown-content";
import { getAllModules } from "@/lib/data/learning";
import { getDashboardSummary } from "@/lib/data/dashboard";
import { listLearningProgressForCurrentUser } from "@/lib/api/server/learning-progress";
import { listMaterialsForCurrentUser } from "@/lib/api/server/materials";
import { buildMaterialPlaygroundUrl } from "@/lib/learning/material-links";
import type { Material } from "@/lib/api/contracts/lecturer";

export const metadata: Metadata = {
  title: "Materi & Modul Pembelajaran",
  description:
    "Kurikulum terstruktur belajar basis data relasional langkah demi langkah.",
};

export default async function LearningPage() {
  let modules = await getAllModules();
  let completedCount = 0;
  let totalPercent = 0;
  try {
    const summary = await getDashboardSummary();
    modules = summary.modules;
    completedCount = summary.completedModulesCount;
    totalPercent = summary.overallProgressPercent;
  } catch {
    completedCount = modules.filter((m) => m.status === "Selesai").length;
    totalPercent =
      modules.length > 0
        ? Math.round((completedCount / modules.length) * 100)
        : 0;
  }

  let lecturerMaterials: Material[] = [];
  try {
    lecturerMaterials = await listMaterialsForCurrentUser();
  } catch {
    lecturerMaterials = [];
  }

  const progressRecords = await listLearningProgressForCurrentUser().catch(
    () => [],
  );
  const progressByModuleId = new Map(
    progressRecords.map((item) => [item.moduleId, item]),
  );

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <PageHeader
        title="Modul Pembelajaran SQL"
        badge="KURIKULUM RESMI"
        description="Jalur belajar terstruktur untuk menguasai basis data relasional dari proyeksi dasar hingga nested subquery."
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="yellow">Kurikulum SQL Dasar–Lanjut</Badge>
          </div>
        }
      />

      {/* Progress Summary Card */}
      <div className="border-3 border-[#111111] bg-[#FFFFFF] p-6 shadow-[6px_6px_0px_0px_#111111] flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Award size={20} className="text-[#FFD600]" />
            <span className="font-mono text-xs font-bold uppercase text-black/60">
              Pencapaian Kurikulum Mahasiswa
            </span>
          </div>
          <h2 className="text-xl md:text-2xl font-black uppercase text-[#111111]">
            {completedCount} dari {modules.length} Modul Selesai Dipelajari
          </h2>
          <p className="text-xs md:text-sm font-medium text-black/70">
            Pilih modul untuk mempelajari konsep kunci dan uji coba kueri
            langsung di playground.
          </p>
        </div>

        <div className="w-full md:w-64 space-y-2 shrink-0">
          <div className="flex justify-between text-xs font-mono font-bold">
            <span>Progress Total</span>
            <span>{totalPercent}%</span>
          </div>
          <div className="w-full bg-[#F7F7F2] border-2 border-[#111111] h-4 p-0.5 shadow-[2px_2px_0px_0px_#111111]">
            <div
              className="bg-[#FFD600] h-full transition-all duration-300"
              style={{ width: `${totalPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Live Materials Published by Lecturer */}
      {lecturerMaterials.length > 0 && (
        <section aria-labelledby="lecturer-materials-heading" className="space-y-4">
          <div className="flex items-center justify-between border-b-2 border-[#111111] pb-2">
            <h2
              id="lecturer-materials-heading"
              className="text-lg md:text-xl font-black uppercase tracking-tight text-[#111111] flex items-center gap-2"
            >
              <BookOpen size={18} />
              <span>Materi dari Dosen Pengampu</span>
            </h2>
            <Badge variant="success">
              {lecturerMaterials.length} Materi Tersedia
            </Badge>
          </div>

          <div className="space-y-4">
            {lecturerMaterials.map((material) => {
              const matStatus = progressByModuleId.get(material.id)?.status;
              return (
              <Card key={material.id} variant="white" interactive>
                <div className="p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Badge variant="yellow">{material.topic}</Badge>
                      <Badge variant="soft-yellow">{material.difficulty}</Badge>
                      {(material.attachments?.length ?? 0) > 0 ? (
                        <Badge
                          variant="outline"
                          className="inline-flex items-center gap-1"
                        >
                          <Paperclip size={11} />
                          <span>{material.attachments?.length} Lampiran</span>
                        </Badge>
                      ) : null}
                      {matStatus === "completed" ? (
                        <Badge variant="success">Selesai</Badge>
                      ) : matStatus === "in_progress" ? (
                        <Badge variant="yellow">Sedang Berjalan</Badge>
                      ) : null}
                    </div>
                    <h3 className="font-black text-lg uppercase tracking-tight text-[#111111]">
                      <Link
                        href={`/dashboard/learning/${material.id}`}
                        className="hover:underline"
                      >
                        {material.title}
                      </Link>
                    </h3>
                    <p className="text-xs md:text-sm font-medium text-black/70 max-w-3xl line-clamp-2">
                      {stripMarkdownPreview(material.content)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 md:pt-0">
                    <Button
                      href={`/dashboard/learning/${material.id}`}
                      variant="primary"
                      size="sm"
                      icon={<ArrowRight size={14} />}
                    >
                      Buka Materi
                    </Button>
                    <Button
                      href={buildMaterialPlaygroundUrl(material)}
                      variant="secondary"
                      size="sm"
                    >
                      Coba di Playground
                    </Button>
                  </div>
                </div>
              </Card>
              );
            })}
          </div>
        </section>
      )}

      {/* Module List Grid */}
      <div className="space-y-4">
        {modules.map((m) => (
          <Card key={m.id} variant="white" interactive>
            <div className="p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-2 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-xs font-bold text-black/60 bg-[#F7F7F2] px-2 py-0.5 border border-[#111111]">
                    {m.id}
                  </span>
                  <Badge
                    variant={
                      m.status === "Selesai"
                        ? "success"
                        : m.status === "Sedang Berjalan"
                          ? "yellow"
                          : "outline"
                    }
                  >
                    {m.status}
                  </Badge>
                  <Badge variant="soft-yellow">{m.difficulty}</Badge>
                </div>

                <h3 className="font-black text-lg uppercase tracking-tight text-[#111111]">
                  <Link
                    href={`/dashboard/learning/${m.slug}`}
                    className="hover:underline hover:text-[#FFD600]"
                  >
                    {m.title}
                  </Link>
                </h3>

                <p className="text-xs md:text-sm font-medium text-black/70 max-w-3xl">
                  {m.description}
                </p>
              </div>

              <div className="flex items-center gap-4 shrink-0 pt-2 md:pt-0">
                <div className="hidden lg:block text-right font-mono text-xs">
                  <span className="block text-black/40">KEMAJUAN</span>
                  <strong>{m.progressPercent}%</strong>
                </div>

                <Button
                  href={`/dashboard/learning/${m.slug}`}
                  variant={
                    m.status === "Sedang Berjalan" ? "primary" : "secondary"
                  }
                  size="sm"
                  icon={<ArrowRight size={14} />}
                >
                  Buka Materi
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
