"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  HelpCircle,
  Loader2,
  RotateCcw,
  XCircle,
} from "lucide-react";
import type { ModuleProgressStatus } from "@/lib/api/contracts/learning-progress";
import type { LessonQuizQuestion } from "@/lib/data/learning";
import { cn } from "@/lib/utils/cn";

function renderInlineCode(text: string): React.ReactNode {
  if (!text.includes("`")) return text;
  const parts = text.split(/(`[^`]+`)/g);
  let cursor = 0;
  return parts.map((part) => {
    const start = cursor;
    cursor += part.length;
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={`code-${start}-${part.length}`}
          className="bg-[#181818] text-[#00D084] font-mono text-[0.9em] px-1.5 py-0.5 border border-[#111111] mx-0.5 rounded-none"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={`text-${start}-${part.length}`}>{part}</span>;
  });
}

export interface ModuleQuizPanelProps {
  moduleId: string;
  initialStatus: ModuleProgressStatus;
  initialQuizScore?: number | null;
  initialQuizTotal?: number | null;
  quiz: LessonQuizQuestion[];
  nextModuleHref?: string;
  nextModuleTitle?: string;
}

export function ModuleQuizPanel({
  moduleId,
  initialStatus,
  initialQuizScore = null,
  initialQuizTotal = null,
  quiz,
  nextModuleHref,
  nextModuleTitle,
}: ModuleQuizPanelProps) {
  const router = useRouter();
  const hasMarkedInProgressRef = useRef(false);

  const [status, setStatus] = useState<ModuleProgressStatus>(initialStatus);
  const [savedScore, setSavedScore] = useState<number | null>(initialQuizScore);
  const [savedTotal, setSavedTotal] = useState<number | null>(initialQuizTotal);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const passThreshold =
    quiz.length > 0 ? Math.ceil((quiz.length * 2) / 3) : 0;

  useEffect(() => {
    if (hasMarkedInProgressRef.current) return;
    if (initialStatus !== "not_started") return;
    hasMarkedInProgressRef.current = true;

    void fetch(
      `/api/learning-progress/${encodeURIComponent(moduleId)}`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "in_progress" }),
      },
    )
      .then((res) => {
        if (res.ok) {
          setStatus((prev) => (prev === "not_started" ? "in_progress" : prev));
        }
      })
      .catch(() => {
        // Transient progress ping failure should not block reading the lesson.
      });
  }, [initialStatus, moduleId]);

  const computeScore = () =>
    quiz.reduce(
      (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
      0,
    );

  const persistCompletion = async (
    quizScore?: number,
    quizTotal?: number,
  ) => {
    setIsSaving(true);
    setSaveError(null);
    try {
      const res = await fetch(
        `/api/learning-progress/${encodeURIComponent(moduleId)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: "completed",
            ...(quizScore !== undefined ? { quizScore } : {}),
            ...(quizTotal !== undefined ? { quizTotal } : {}),
          }),
        },
      );
      if (!res.ok) {
        throw new Error("Gagal menyimpan progres modul.");
      }
      setStatus("completed");
      if (quizScore !== undefined) setSavedScore(quizScore);
      if (quizTotal !== undefined) setSavedTotal(quizTotal);
      router.refresh();
    } catch {
      setSaveError(
        "Progres gagal disimpan ke server. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSelectOption = (questionId: string, optionIndex: number) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const handleSubmitQuiz = async () => {
    if (quiz.length === 0) return;
    setSubmitted(true);
    setSaveError(null);

    const score = computeScore();
    if (score >= passThreshold) {
      await persistCompletion(score, quiz.length);
    }
  };

  const handleResetQuiz = () => {
    setAnswers({});
    setSubmitted(false);
    setSaveError(null);
  };

  // Fallback for dynamic lecturer materials without quiz questions
  if (quiz.length === 0) {
    return (
      <section
        aria-label="Penyelesaian Materi"
        className="border-2 border-[#111111] bg-[#FFF3A3]/40 p-5 shadow-[4px_4px_0px_0px_#111111] space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h3 className="font-black text-base uppercase text-[#111111] flex items-center gap-2">
              <Award size={18} />
              <span>Konfirmasi Pemahaman Materi</span>
            </h3>
            <p className="text-xs text-black/75 font-medium">
              Tandai materi kelas ini selesai setelah membaca ringkasan dan mencoba contoh kueri di Playground.
            </p>
          </div>

          {status === "completed" ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#00D084] text-[#111111] border-2 border-[#111111] font-mono text-xs font-black uppercase shadow-[2px_2px_0px_0px_#111111] shrink-0">
              <CheckCircle2 size={15} />
              <span>Materi Selesai Dipelajari</span>
            </span>
          ) : (
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void persistCompletion()}
              className="neo-btn text-xs py-2.5 px-4 bg-[#FFD600] flex items-center gap-2 shadow-[3px_3px_0_#111111] cursor-pointer shrink-0"
            >
              {isSaving ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <CheckCircle2 size={14} />
              )}
              <span>Tandai Materi Ini Selesai Dipelajari</span>
            </button>
          )}
        </div>

        {saveError ? (
          <div
            role="alert"
            className="p-3 bg-red-50 border-2 border-[#FF5A5F] text-xs font-mono text-[#991B1B]"
          >
            {saveError}
          </div>
        ) : null}
      </section>
    );
  }

  const allAnswered = quiz.every((q) => answers[q.id] !== undefined);
  const currentScore = computeScore();
  const passedLatestAttempt = submitted && currentScore >= passThreshold;

  return (
    <section
      aria-labelledby="module-quiz-heading"
      className="border-2 border-[#111111] bg-white p-5 sm:p-6 shadow-[4px_4px_0px_0px_#111111] space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b-2 border-[#111111] pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="neo-badge neo-badge-dark text-[11px] px-2 py-0.5">
              EVALUASI MODUL
            </span>
            <span className="font-mono text-[11px] font-bold bg-[#FFF3A3] px-2 py-0.5 border border-[#111111]">
              Syarat Lulus: Minimal {passThreshold} dari {quiz.length} Benar
            </span>
          </div>
          <h3
            id="module-quiz-heading"
            className="font-black text-lg uppercase text-[#111111] flex items-center gap-2"
          >
            <HelpCircle size={18} />
            <span>Mini-Quiz Pemahaman ({quiz.length} Soal)</span>
          </h3>
        </div>

        {status === "completed" && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#00D084] text-[#111111] border-2 border-[#111111] font-mono text-xs font-black uppercase shadow-[2px_2px_0px_0px_#111111] shrink-0">
            <CheckCircle2 size={15} />
            <span>
              Modul Selesai
              {savedScore != null && savedTotal != null
                ? ` (${savedScore}/${savedTotal})`
                : ""}
            </span>
          </div>
        )}
      </div>

      {/* Completion Banner */}
      {status === "completed" && !submitted && (
        <div className="p-4 bg-[#D4F4DD] border-2 border-[#111111] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="font-black text-xs sm:text-sm uppercase text-[#111111]">
              Kamu sudah menuntaskan modul ini!
            </p>
            <p className="text-xs text-[#111111]/80 font-medium">
              Kamu dapat mengulang kuis di bawah untuk latihan, atau lanjut ke modul berikutnya.
            </p>
          </div>
          {nextModuleHref && nextModuleTitle && (
            <Link
              href={nextModuleHref}
              className="neo-btn neo-btn-dark text-xs py-2 px-3.5 flex items-center gap-1.5 shrink-0"
            >
              <span>Lanjut: {nextModuleTitle}</span>
              <ArrowRight size={14} />
            </Link>
          )}
        </div>
      )}

      {/* Questions List */}
      <div className="space-y-5">
        {quiz.map((q, qIdx) => {
          const selectedIdx = answers[q.id];
          const isCorrect = selectedIdx === q.correctIndex;

          return (
            <fieldset
              key={q.id}
              className="border-2 border-[#111111] bg-[#F7F7F2] p-4 space-y-3"
            >
              <legend className="px-2 bg-[#111111] text-[#FFD600] font-mono text-[11px] font-black uppercase">
                Pertanyaan {qIdx + 1} dari {quiz.length}
              </legend>

              <p className="text-xs sm:text-sm font-bold text-[#111111] leading-relaxed">
                {renderInlineCode(q.question)}
              </p>

              {q.codeSnippet && (
                <pre className="p-3 bg-[#181818] text-[#00D084] border-2 border-[#111111] font-mono text-xs overflow-x-auto">
                  {q.codeSnippet}
                </pre>
              )}

              <div className="grid grid-cols-1 gap-2">
                {q.options.map((opt, optIdx) => {
                  const isSelected = selectedIdx === optIdx;
                  const isRightOption = optIdx === q.correctIndex;

                  let optionStyle =
                    "bg-white text-[#111111] hover:bg-[#FFF3A3]/60";
                  if (submitted) {
                    if (isRightOption) {
                      optionStyle =
                        "bg-[#D4F4DD] text-[#111111] border-[#00A854]";
                    } else if (isSelected && !isRightOption) {
                      optionStyle =
                        "bg-[#FFE6E6] text-[#991B1B] border-[#FF5A5F]";
                    }
                  } else if (isSelected) {
                    optionStyle =
                      "bg-[#FFD600] text-[#111111] shadow-[2px_2px_0px_0px_#111111]";
                  }

                  return (
                    <button
                      key={`${q.id}-${opt}`}
                      type="button"
                      aria-pressed={isSelected}
                      disabled={submitted}
                      onClick={() => handleSelectOption(q.id, optIdx)}
                      className={cn(
                        "text-left px-3.5 py-2.5 border-2 border-[#111111] font-mono text-xs font-semibold flex items-center justify-between gap-2 transition-all",
                        !submitted && "cursor-pointer",
                        optionStyle,
                      )}
                    >
                      <span>
                        <strong className="mr-2">
                          {String.fromCharCode(65 + optIdx)}.
                        </strong>
                        {renderInlineCode(opt)}
                      </span>
                      {submitted && isRightOption && (
                        <CheckCircle2
                          size={15}
                          className="text-[#00A854] shrink-0"
                        />
                      )}
                      {submitted && isSelected && !isRightOption && (
                        <XCircle
                          size={15}
                          className="text-[#FF5A5F] shrink-0"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {submitted && (
                <div
                  className={cn(
                    "p-3 border-2 text-xs leading-relaxed",
                    isCorrect
                      ? "bg-[#ECFDF5] border-[#00A854] text-[#065F46]"
                      : "bg-[#FFF3A3]/60 border-[#111111] text-[#111111]",
                  )}
                >
                  <p className="font-black uppercase text-[11px] mb-0.5">
                    {isCorrect ? "Jawaban Benar!" : "Penjelasan:"}
                  </p>
                  <p className="font-medium">{renderInlineCode(q.explanation)}</p>
                </div>
              )}
            </fieldset>
          );
        })}
      </div>

      {/* Save error */}
      {saveError && (
        <div
          role="alert"
          className="p-3 bg-red-50 border-2 border-[#FF5A5F] text-xs font-mono flex flex-wrap items-center justify-between gap-2 text-[#991B1B]"
        >
          <span>{saveError}</span>
          <button
            type="button"
            onClick={() => void persistCompletion(currentScore, quiz.length)}
            className="neo-btn neo-btn-white text-[11px] py-1 px-2.5 cursor-pointer"
          >
            Simpan Ulang
          </button>
        </div>
      )}

      {/* Result Banner after Submit */}
      {submitted && (
        <div
          role="status"
          className={cn(
            "p-4 border-2 border-[#111111] flex flex-col sm:flex-row sm:items-center justify-between gap-3",
            passedLatestAttempt ? "bg-[#D4F4DD]" : "bg-[#FFF3A3]",
          )}
        >
          <div className="space-y-0.5">
            <p className="font-black text-sm uppercase text-[#111111]">
              {passedLatestAttempt
                ? `Lulus! Skor Kamu ${currentScore}/${quiz.length}`
                : `Skor Kamu ${currentScore}/${quiz.length} — Belum Memenuhi Syarat (${passThreshold}/${quiz.length})`}
            </p>
            <p className="text-xs font-medium text-[#111111]/80">
              {passedLatestAttempt
                ? "Modul ini resmi ditandai selesai dan progres dashboard telah diperbarui."
                : "Pelajari penjelasan jawaban di atas, lalu tekan Coba Ulang Kuis untuk menuntaskan modul ini."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResetQuiz}
              className="neo-btn neo-btn-white text-xs py-2 px-3 flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw size={13} />
              <span>Coba Ulang Kuis</span>
            </button>

            {passedLatestAttempt && nextModuleHref && nextModuleTitle && (
              <Link
                href={nextModuleHref}
                className="neo-btn neo-btn-dark text-xs py-2 px-3.5 flex items-center gap-1.5"
              >
                <span>Modul Berikutnya</span>
                <ArrowRight size={14} />
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Submit Action */}
      {!submitted && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="font-mono text-xs text-black/60">
            Terjawab {Object.keys(answers).length} dari {quiz.length} soal
          </span>
          <button
            type="button"
            disabled={!allAnswered || isSaving}
            onClick={() => void handleSubmitQuiz()}
            className={cn(
              "neo-btn text-xs py-2.5 px-5 flex items-center gap-2 shadow-[3px_3px_0_#111111]",
              allAnswered
                ? "bg-[#FFD600] cursor-pointer"
                : "bg-[#E5E5E0] text-black/50 cursor-not-allowed",
            )}
          >
            {isSaving ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <CheckCircle2 size={14} />
            )}
            <span>Periksa Jawaban &amp; Selesaikan Modul</span>
          </button>
        </div>
      )}
    </section>
  );
}
