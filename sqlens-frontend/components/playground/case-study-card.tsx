"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Lightbulb,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Table2,
  Code2,
  CheckCircle2,
  XCircle,
  Loader2,
  Eye,
  X,
} from "lucide-react";
import type { StudyCaseDetail } from "@/lib/api/contracts/study-cases";

interface ChallengeVerifyResult {
  passed: boolean;
  message: string;
  expectedRowCount: number;
  actualRowCount: number;
  hint?: string | null;
}

interface CaseStudyCardProps {
  caseStudy: StudyCaseDetail;
  currentQuery?: string;
  onSelectQuery?: (query: string) => void;
}

export function CaseStudyCard({
  caseStudy,
  currentQuery,
  onSelectQuery,
}: CaseStudyCardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isExpanded, setIsExpanded] = useState(false);
  const [showChallenges, setShowChallenges] = useState(true);
  const [activeHintId, setActiveHintId] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyResult, setVerifyResult] =
    useState<ChallengeVerifyResult | null>(null);

  const activeChallengeId = searchParams.get("challenge");
  const activeChallenge = activeChallengeId
    ? caseStudy.challenges.find((c) => c.id === activeChallengeId)
    : undefined;

  const handleApplyQuery = (sql: string) => {
    if (onSelectQuery) {
      onSelectQuery(sql);
    }
    const params = new URLSearchParams(searchParams.toString());
    params.set("q", sql);
    setIsExpanded(false);
    router.push(`/dashboard/playground?${params.toString()}`, {
      scroll: false,
    });
    document
      .getElementById("sql-editor-section")
      ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  const handleStartChallenge = (challengeId: string) => {
    setVerifyResult(null);
    const params = new URLSearchParams(searchParams.toString());
    params.set("challenge", challengeId);
    setIsExpanded(false);
    router.push(`/dashboard/playground?${params.toString()}`, {
      scroll: false,
    });
    document
      .getElementById("sql-editor-section")
      ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  const handleCloseChallenge = () => {
    setVerifyResult(null);
    const params = new URLSearchParams(searchParams.toString());
    params.delete("challenge");
    const qs = params.toString();
    router.push(
      qs ? `/dashboard/playground?${qs}` : "/dashboard/playground",
      { scroll: false },
    );
  };

  const handleVerifyChallenge = async () => {
    if (!activeChallenge) return;
    const queryToVerify =
      (currentQuery || searchParams.get("q") || "").trim();
    if (!queryToVerify) {
      setVerifyResult({
        passed: false,
        message: "Tulis dan jalankan query SQL jawabanmu terlebih dahulu.",
        expectedRowCount: 0,
        actualRowCount: 0,
        hint: activeChallenge.hint,
      });
      return;
    }

    setIsVerifying(true);
    setVerifyResult(null);
    try {
      const res = await fetch(
        `/api/study-cases/${encodeURIComponent(caseStudy.id)}/challenges/${encodeURIComponent(activeChallenge.id)}/verify`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: queryToVerify }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        setVerifyResult({
          passed: false,
          message:
            data?.message || "Gagal memeriksa jawaban tantangan. Coba lagi.",
          expectedRowCount: 0,
          actualRowCount: 0,
          hint: data?.hint || activeChallenge.hint,
        });
      } else {
        setVerifyResult(data as ChallengeVerifyResult);
      }
    } catch {
      setVerifyResult({
        passed: false,
        message: "Koneksi gagal saat memverifikasi jawaban tantangan.",
        expectedRowCount: 0,
        actualRowCount: 0,
        hint: activeChallenge.hint,
      });
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="border-2 border-[#111111] bg-white shadow-[3px_3px_0_#111111]">
      {/* Compact Header Bar (Collapsed by default to keep SQL Editor above the fold) */}
      <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 bg-white">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="neo-badge neo-badge-yellow text-[10px] px-2 py-0.5 shrink-0">
            STUDI KASUS AKTIF
          </span>
          <h2 className="text-sm sm:text-base font-black uppercase text-[#111111] tracking-tight truncate">
            {caseStudy.title}
          </h2>
          <span className="text-[11px] font-mono font-bold bg-[#D4F4DD] border border-[#111111] px-2 py-0.5 text-[#006633] shrink-0">
            {caseStudy.difficulty}
          </span>
          <span className="text-[11px] font-mono font-bold bg-[#F7F7F2] border border-[#111111] px-2 py-0.5 text-[#111111] shrink-0">
            {caseStudy.challenges.length} Tantangan
          </span>
          <div className="hidden lg:flex items-center gap-1">
            {caseStudy.tableNames.map((tbl) => (
              <span
                key={tbl}
                className="inline-flex items-center gap-1 font-mono text-[10px] font-bold bg-[#FFF3A3] px-1.5 py-0.5 border border-[#111111]"
              >
                <Table2 className="w-3 h-3" />
                {tbl}
              </span>
            ))}
          </div>
        </div>

        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded((prev) => !prev)}
          className="neo-btn neo-btn-white text-xs py-1 px-3 flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          {isExpanded ? (
            <>
              <span>Ringkas Panel</span>
              <ChevronUp className="w-3.5 h-3.5" />
            </>
          ) : (
            <>
              <span>Lihat Detail &amp; Tantangan</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </div>

      {/* Active Challenge Mode Bar (always visible when a challenge is selected) */}
      {activeChallenge && (
        <div
          data-testid="active-challenge-bar"
          className="border-t-2 border-[#111111] bg-[#FFFDE7] p-4 space-y-3"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="neo-badge neo-badge-dark text-[10px] px-2 py-0.5">
                  MODE TANTANGAN AKTIF
                </span>
                <span className="font-mono text-xs font-black text-[#111111]">
                  {activeChallenge.title}
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 bg-[#FFF3A3] border border-[#111111]">
                  {activeChallenge.difficulty}
                </span>
              </div>
              <p className="text-xs sm:text-sm font-medium text-[#111111]">
                {activeChallenge.description}
              </p>
            </div>

            <button
              type="button"
              onClick={handleCloseChallenge}
              className="p-1 border border-[#111111] bg-white hover:bg-[#FFE6E6] cursor-pointer shrink-0"
              aria-label="Tutup Tantangan"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {activeHintId === activeChallenge.id && (
            <div className="text-xs p-2.5 bg-white border border-[#111111] text-[#555500] font-mono flex items-start gap-2">
              <Lightbulb className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706]" />
              <span>{activeChallenge.hint}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isVerifying}
              onClick={() => void handleVerifyChallenge()}
              className="neo-btn bg-[#00D084] text-[#111111] text-xs py-1.5 px-3 flex items-center gap-1.5 cursor-pointer"
            >
              {isVerifying ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              <span>{isVerifying ? "Memeriksa..." : "Cek Jawaban"}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setActiveHintId((prev) =>
                  prev === activeChallenge.id ? null : activeChallenge.id,
                )
              }
              className="neo-btn neo-btn-white text-xs py-1.5 px-3 flex items-center gap-1.5 cursor-pointer"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>
                {activeHintId === activeChallenge.id
                  ? "Tutup Petunjuk"
                  : "Lihat Petunjuk"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleApplyQuery(activeChallenge.starterQuery)}
              className="text-xs font-mono font-bold underline text-[#555555] hover:text-[#111111] flex items-center gap-1 ml-auto cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Tampilkan Solusi</span>
            </button>
          </div>

          {verifyResult && (
            <div
              role="status"
              className={`border-2 p-3 text-xs font-mono flex items-start gap-2 ${
                verifyResult.passed
                  ? "bg-[#D4F4DD] border-[#00A854] text-[#065F46]"
                  : "bg-[#FFE6E6] border-[#FF5A5F] text-[#991B1B]"
              }`}
            >
              {verifyResult.passed ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <p className="font-bold">{verifyResult.message}</p>
                {!verifyResult.passed && verifyResult.hint && (
                  <p className="text-[#111111]">
                    <strong>Petunjuk:</strong> {verifyResult.hint}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Expandable Case Study Details, Challenges, and Quick Samples */}
      {isExpanded && (
        <div className="p-4 sm:p-5 border-t-2 border-[#111111] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono font-bold bg-[#F7F7F2] border border-[#111111] px-2 py-0.5">
              Kategori: {caseStudy.category}
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-mono font-bold text-[#666666]">
                Tabel terkait:
              </span>
              <div className="flex flex-wrap gap-1">
                {caseStudy.tableNames.map((tbl) => (
                  <span
                    key={tbl}
                    className="inline-flex items-center gap-1 font-mono text-xs font-bold bg-[#FFF3A3] px-2 py-0.5 border border-[#111111]"
                  >
                    <Table2 className="w-3 h-3" />
                    {tbl}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Description */}
          <p className="text-sm font-medium text-[#444444] leading-relaxed">
            {caseStudy.description}
          </p>

          {/* Challenges Section */}
          {caseStudy.challenges.length > 0 && (
            <div className="border-2 border-[#111111] bg-[#F7F7F2] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#111111]" />
                  <h3 className="text-xs font-black uppercase tracking-wider text-[#111111]">
                    SOAL TANTANGAN &amp; LATIHAN SQL ({caseStudy.challenges.length})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowChallenges((prev) => !prev)}
                  className="text-xs font-bold underline flex items-center gap-1 text-[#111111] cursor-pointer"
                >
                  {showChallenges ? (
                    <>
                      <span>Sembunyikan</span>
                      <ChevronUp className="w-3.5 h-3.5" />
                    </>
                  ) : (
                    <>
                      <span>Tampilkan Soal</span>
                      <ChevronDown className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>

              {showChallenges && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                  {caseStudy.challenges.map((c) => {
                    const isHintVisible = activeHintId === c.id;
                    return (
                      <div
                        key={c.id}
                        className="border-2 border-[#111111] bg-white p-3.5 space-y-2 shadow-[2px_2px_0_#111111]"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-black text-[#111111]">
                            {c.title}
                          </span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 bg-[#FFF3A3] border border-[#111111]">
                            {c.difficulty}
                          </span>
                        </div>

                        <p className="text-xs text-[#555555]">{c.description}</p>

                        {isHintVisible && (
                          <div className="text-[11px] p-2 bg-[#FFFDE7] border border-[#111111] text-[#666600] font-mono flex items-start gap-1.5">
                            <Lightbulb className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>{c.hint}</span>
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-1 gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setActiveHintId((prev) =>
                                prev === c.id ? null : c.id,
                              )
                            }
                            className="text-[11px] font-bold underline text-[#666666] hover:text-[#111111] cursor-pointer"
                          >
                            {isHintVisible ? "Tutup Petunjuk" : "Lihat Petunjuk"}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleStartChallenge(c.id)}
                            className="neo-btn text-[11px] py-1 px-2.5 flex items-center gap-1.5 cursor-pointer"
                          >
                            <Code2 className="w-3 h-3" />
                            <span>Kerjakan Soal</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Sample Queries Quick Launcher */}
          {caseStudy.sampleQueries.length > 0 && (
            <div className="space-y-2 pt-1">
              <span className="text-xs font-black uppercase text-[#111111] tracking-wider block">
                CONTOH QUERY CEPAT:
              </span>
              <div className="flex flex-wrap gap-2">
                {caseStudy.sampleQueries.map((sq) => (
                  <button
                    key={`${sq.title}-${sq.query}`}
                    type="button"
                    onClick={() => handleApplyQuery(sq.query)}
                    className="text-xs font-mono font-bold bg-[#F7F7F2] hover:bg-[#FFF3A3] border border-[#111111] px-2.5 py-1 transition-colors flex items-center gap-1.5 shadow-[1px_1px_0_#111111] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer"
                    title={sq.explanation}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#00A854]" />
                    <span>{sq.title}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
