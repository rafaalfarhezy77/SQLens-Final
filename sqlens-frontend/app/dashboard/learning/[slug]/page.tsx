import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Terminal,
  CheckCircle2,
  Lightbulb,
  Play,
  AlertTriangle,
  Clock,
  Cpu,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ModuleQuizPanel } from "@/components/learning/module-quiz-panel";
import { MarkdownContent } from "@/components/learning/markdown-content";
import { MaterialAttachmentsViewer } from "@/components/learning/material-attachments-viewer";
import { getAllModules, getModuleBySlug } from "@/lib/data/learning";
import { getMaterialByIdForCurrentUser } from "@/lib/api/server/materials";
import { listLearningProgressForCurrentUser } from "@/lib/api/server/learning-progress";
import { buildMaterialPlaygroundUrl } from "@/lib/learning/material-links";
import type { MaterialAttachment } from "@/lib/api/contracts/lecturer";

async function resolveLesson(slug: string) {
  const staticModule = await getModuleBySlug(slug);
  if (staticModule) {
    return {
      lesson: staticModule,
      progressKey: staticModule.id,
      isLecturerMaterial: false,
      materialId: null as string | null,
      attachments: [] as MaterialAttachment[],
      datasetType: null as "study_case" | "shared" | null,
      datasetId: null as string | null,
    };
  }

  try {
    const material = await getMaterialByIdForCurrentUser(slug);
    if (!material) {
      return null;
    }

    return {
      progressKey: material.id,
      isLecturerMaterial: true,
      materialId: material.id,
      attachments: material.attachments ?? [],
      datasetType: material.datasetType ?? null,
      datasetId: material.datasetId ?? null,
      lesson: {
        id: material.topic,
        slug: material.id,
        title: material.title,
        difficulty: material.difficulty,
        description: `Materi kelas topik ${material.topic}`,
        overview: material.content,
        estimatedMinutes: 10,
        executionOrderNote: "",
        detailedSections: [],
        commonPitfalls: [],
        keyConcepts: [material.topic, `Tingkat ${material.difficulty}`],
        sampleQuery: material.sampleSql,
        queryExplanation:
          "Contoh kueri dari dosen pengampu yang dapat langsung dijalankan di SQL Playground.",
        quiz: [],
      },
    };
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const resolved = await resolveLesson(slug);

  if (!resolved) {
    return {
      title: "Modul Tidak Ditemukan",
      description: "Modul pembelajaran tidak terdaftar dalam kurikulum.",
    };
  }

  return {
    title: resolved.lesson.title,
    description: resolved.lesson.description,
  };
}

export default async function LessonDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const resolved = await resolveLesson(slug);

  if (!resolved) {
    notFound();
  }

  const {
    lesson: lessonModule,
    progressKey,
    isLecturerMaterial,
    materialId,
    attachments,
    datasetType,
    datasetId,
  } = resolved;

  const [allModules, progressItems] = await Promise.all([
    getAllModules(),
    listLearningProgressForCurrentUser().catch(() => []),
  ]);

  const progressRecord = progressItems.find(
    (item) => item.moduleId === progressKey,
  );
  const initialStatus = progressRecord?.status ?? "not_started";

  const currentIdx = allModules.findIndex((m) => m.slug === lessonModule.slug);
  const prevModule = currentIdx > 0 ? allModules[currentIdx - 1] : undefined;
  const nextModule =
    currentIdx >= 0 && currentIdx + 1 < allModules.length
      ? allModules[currentIdx + 1]
      : undefined;

  const playgroundUrl = isLecturerMaterial
    ? buildMaterialPlaygroundUrl({
        sampleSql: lessonModule.sampleQuery,
        datasetType,
        datasetId,
      })
    : `/dashboard/playground?q=${encodeURIComponent(lessonModule.sampleQuery)}`;

  return (
    <div className="space-y-8">
      {/* Top Navigation & Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard/learning"
          className="inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wider text-[#111111] hover:underline bg-white px-3 py-1.5 border-2 border-[#111111] shadow-[2px_2px_0px_0px_#111111] active:translate-x-0.5 active:translate-y-0.5 transition-all"
        >
          <ArrowLeft size={14} />
          <span>Kembali ke Kurikulum</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="inline-flex items-center gap-1">
            <Clock size={12} />
            <span>~{lessonModule.estimatedMinutes} Menit</span>
          </Badge>
          <Badge variant="soft-yellow">{lessonModule.difficulty}</Badge>
          <Badge variant="yellow">{lessonModule.id}</Badge>
        </div>
      </div>

      {/* Main Module Content Card */}
      <Card variant="white">
        <CardHeader className="bg-[#FFF3A3]">
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-mono text-xs font-bold text-black/60">
              <BookOpen size={14} />
              <span>MODUL PEMBELAJARAN SQLENS</span>
            </div>
            <CardTitle className="text-2xl md:text-3xl">
              {lessonModule.title}
            </CardTitle>
            <CardDescription className="text-black/80 font-medium text-sm md:text-base">
              {lessonModule.description}
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="p-6 md:p-8 space-y-8">
          {/* Overview Section */}
          <div className="space-y-3">
            <h3 className="font-black text-base uppercase text-[#111111]">
              {isLecturerMaterial ? "Materi Pembelajaran" : "Ringkasan Konseptual"}
            </h3>
            {isLecturerMaterial ? (
              <MarkdownContent content={lessonModule.overview} />
            ) : (
              <p className="text-xs md:text-sm text-black/80 leading-relaxed font-medium">
                {lessonModule.overview}
              </p>
            )}
          </div>

          {isLecturerMaterial && materialId && attachments.length > 0 ? (
            <MaterialAttachmentsViewer
              materialId={materialId}
              attachments={attachments}
            />
          ) : null}

          {/* Logical Execution Order Callout */}
          {lessonModule.executionOrderNote && (
            <div className="border-2 border-[#111111] bg-[#FFF3A3]/45 p-4 shadow-[3px_3px_0px_0px_#111111] space-y-1.5">
              <h3 className="font-mono text-xs font-black uppercase text-[#111111] flex items-center gap-2">
                <Cpu size={15} />
                <span>Urutan Eksekusi Logis Mesin Database</span>
              </h3>
              <p className="text-xs md:text-sm font-semibold text-[#111111] leading-relaxed">
                {lessonModule.executionOrderNote}
              </p>
            </div>
          )}

          {/* Detailed Sections */}
          {lessonModule.detailedSections.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-black text-base uppercase text-[#111111]">
                Pembahasan Mendalam
              </h3>
              <div className="space-y-4">
                {lessonModule.detailedSections.map((section) => (
                  <div
                    key={section.heading}
                    className="border-2 border-[#111111] bg-[#F7F7F2] p-4 sm:p-5 space-y-3"
                  >
                    <h4 className="font-black text-sm uppercase text-[#111111]">
                      {section.heading}
                    </h4>
                    <p className="text-xs md:text-sm text-black/80 leading-relaxed font-medium">
                      {section.body}
                    </p>
                    {section.codeExample && (
                      <pre className="p-3 bg-[#181818] text-[#00D084] border-2 border-[#111111] font-mono text-xs overflow-x-auto leading-relaxed">
                        {section.codeExample}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Key Concepts List */}
          <div className="space-y-3">
            <h3 className="font-black text-base uppercase text-[#111111] flex items-center gap-2">
              <Lightbulb size={18} className="text-[#111111]" />
              Kompetensi Kunci yang Dipelajari:
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {lessonModule.keyConcepts.map((concept) => (
                <div
                  key={concept}
                  className="p-3 bg-[#F7F7F2] border-2 border-[#111111] font-mono text-xs flex items-start gap-2 shadow-[2px_2px_0px_0px_#111111]"
                >
                  <CheckCircle2
                    size={16}
                    className="text-[#22c55e] shrink-0 mt-0.5"
                  />
                  <span className="font-bold text-[#111111]">{concept}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Common Pitfalls */}
          {lessonModule.commonPitfalls.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-black text-base uppercase text-[#111111] flex items-center gap-2">
                <AlertTriangle size={18} className="text-[#D97706]" />
                Kesalahan Umum Pemula (Wajib Dihindari)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {lessonModule.commonPitfalls.map((pitfall) => (
                  <div
                    key={pitfall.mistake}
                    className="border-2 border-[#111111] bg-white p-4 shadow-[2px_2px_0px_0px_#111111] space-y-2"
                  >
                    <p className="font-mono text-xs font-black text-[#991B1B] bg-[#FFE6E6] px-2 py-1 border border-[#111111]">
                      Salah: {pitfall.mistake}
                    </p>
                    <p className="text-xs text-black/80 leading-relaxed">
                      {pitfall.explanation}
                    </p>
                    <p className="text-xs font-mono font-bold text-[#065F46] bg-[#D4F4DD] px-2 py-1 border border-[#111111]">
                      Solusi: {pitfall.fix}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Sample Query Playground Link Box */}
          <div className="border-2 border-[#111111] bg-[#F7F7F2] p-5 shadow-[4px_4px_0px_0px_#111111] space-y-4">
            <div className="flex items-center justify-between border-b border-[#111111] pb-2">
              <div className="flex items-center gap-2">
                <Terminal size={16} />
                <span className="font-mono text-xs font-bold uppercase">
                  Contoh Kueri Demonstrasi
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {datasetType && datasetId ? (
                  <Badge variant="outline">
                    {datasetType === "shared" ? "Dataset Kelas" : "Studi Kasus"}:{" "}
                    {datasetId}
                  </Badge>
                ) : null}
                <Badge variant="yellow">Interactive Sandbox Ready</Badge>
              </div>
            </div>

            <pre className="p-4 bg-white border-2 border-[#111111] font-mono text-xs md:text-sm text-[#111111] overflow-x-auto leading-relaxed">
              {lessonModule.sampleQuery}
            </pre>

            <p className="text-xs font-medium text-black/70">
              <strong>Penjelasan:</strong> {lessonModule.queryExplanation}
            </p>

            <div className="pt-2">
              <Button
                href={playgroundUrl}
                variant="primary"
                size="md"
                icon={<Play size={14} />}
              >
                Uji Coba Kueri Ini di SQL Playground
              </Button>
            </div>
          </div>

          {/* Interactive Mini-Quiz & Progress Completion */}
          <ModuleQuizPanel
            moduleId={progressKey}
            initialStatus={initialStatus}
            initialQuizScore={progressRecord?.quizScore ?? null}
            initialQuizTotal={progressRecord?.quizTotal ?? null}
            quiz={lessonModule.quiz}
            nextModuleHref={
              nextModule ? `/dashboard/learning/${nextModule.slug}` : undefined
            }
            nextModuleTitle={nextModule?.id}
          />

          {/* Bottom Module Navigation */}
          {(prevModule || nextModule) && (
            <nav
              aria-label="Navigasi Antar Modul"
              className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t-2 border-[#111111]"
            >
              {prevModule ? (
                <Link
                  href={`/dashboard/learning/${prevModule.slug}`}
                  className="neo-btn neo-btn-white text-xs py-2 px-4 flex items-center gap-2"
                >
                  <ArrowLeft size={14} />
                  <span>
                    Sebelumnya: {prevModule.id} — {prevModule.title}
                  </span>
                </Link>
              ) : (
                <span />
              )}

              {nextModule ? (
                <Link
                  href={`/dashboard/learning/${nextModule.slug}`}
                  className="neo-btn neo-btn-dark text-xs py-2 px-4 flex items-center gap-2 ml-auto"
                >
                  <span>
                    Berikutnya: {nextModule.id} — {nextModule.title}
                  </span>
                  <ArrowRight size={14} />
                </Link>
              ) : null}
            </nav>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
