"use client";

import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Bot,
  BookOpen,
  Check,
  Copy,
  Database,
  History,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
  Terminal,
  Upload,
} from "lucide-react";
import type { DatasetTable } from "@/lib/api/contracts/datasets";
import type { QueryExecutionSuccessResponse } from "@/lib/api/contracts/query-execution";
import { DatasetPreview } from "@/components/playground/dataset-preview";
import { QueryResult } from "@/components/playground/query-result";
import { QueryVisualization } from "@/components/playground/query-visualization";
import { queryInputSchema } from "@/lib/schemas/query";

export interface GuestSandboxClientProps {
  initialQuery: string;
  tables: DatasetTable[];
  presets: Array<{ label: string; query: string }>;
  isAuthenticated?: boolean;
}

const DEFAULT_GUEST_QUERY = `SELECT students.name, scores.score
FROM students
JOIN scores ON students.id = scores.student_id
WHERE scores.score >= 80;`;

export function GuestSandboxClient({
  initialQuery,
  tables,
  presets,
  isAuthenticated = false,
}: GuestSandboxClientProps) {
  const [query, setQuery] = useState(initialQuery || DEFAULT_GUEST_QUERY);
  const [executedQuery, setExecutedQuery] = useState(
    initialQuery || DEFAULT_GUEST_QUERY,
  );
  const [validationError, setValidationError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<
    QueryExecutionSuccessResponse | undefined
  >(undefined);
  const [error, setError] = useState<string | undefined>(undefined);
  const [errorHint, setErrorHint] = useState<string | undefined>(undefined);

  const initialRunRef = useRef(false);

  const runGuestQuery = useCallback(async (sqlToRun: string) => {
    setValidationError(null);
    const parsed = queryInputSchema.safeParse({ query: sqlToRun });
    if (!parsed.success) {
      setValidationError(
        parsed.error.flatten().fieldErrors.query?.[0] ||
          "Query SQL tidak valid.",
      );
      return;
    }

    setIsRunning(true);
    setError(undefined);
    setErrorHint(undefined);
    setExecutedQuery(sqlToRun);

    try {
      const response = await fetch("/api/guest/query-executions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: sqlToRun }),
      });
      const payload = await response.json();

      if (payload?.status === "success") {
        setResult(payload as QueryExecutionSuccessResponse);
        setError(undefined);
        setErrorHint(undefined);
      } else if (payload?.status === "error" && payload?.error) {
        setResult(undefined);
        setError(payload.error.message);
        setErrorHint(payload.error.hint);
      } else if (payload?.message) {
        setResult(undefined);
        setError(payload.message);
        setErrorHint(payload.hint);
      } else {
        setResult(undefined);
        setError("Query tidak dapat dieksekusi pada sandbox tamu.");
        setErrorHint(
          "Periksa sintaks SQL Anda lalu coba jalankan kembali.",
        );
      }
    } catch {
      setResult(undefined);
      setError("Layanan sandbox SQLens sedang tidak dapat dihubungi.");
      setErrorHint("Periksa koneksi internet Anda lalu coba jalankan ulang.");
    } finally {
      setIsRunning(false);
    }
  }, []);

  useEffect(() => {
    if (initialRunRef.current) return;
    initialRunRef.current = true;
    void runGuestQuery(initialQuery || DEFAULT_GUEST_QUERY);
  }, [initialQuery, runGuestQuery]);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    void runGuestQuery(query);
  };

  const handleReset = () => {
    const resetSql = presets[0]?.query || DEFAULT_GUEST_QUERY;
    setQuery(resetSql);
    setValidationError(null);
    void runGuestQuery(resetSql);
  };

  const handleCopySql = async () => {
    if (!query.trim()) return;
    try {
      await navigator.clipboard?.writeText(query);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard API unavailable
    }
  };

  return (
    <div className="space-y-6">
      {/* Compact Hero Banner */}
      <section
        className="neo-card-yellow p-4 sm:p-5 relative overflow-hidden"
        aria-labelledby="guest-sandbox-title"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="neo-badge neo-badge-dark text-[11px] py-0.5 px-2">
                MODE GUEST SANDBOX
              </span>
              <span className="font-mono text-[11px] font-bold bg-white px-2 py-0.5 border border-[#111111]">
                Studi Kasus Akademik (Read-Only)
              </span>
            </div>
            <h1
              id="guest-sandbox-title"
              className="text-2xl sm:text-3xl font-black uppercase tracking-tight leading-none text-[#111111]"
            >
              SQL GUEST SANDBOX
            </h1>
            <p className="text-xs sm:text-sm text-[#111111] font-semibold leading-snug max-w-2xl">
              Coba tulis query SQL secara langsung tanpa login pada tabel{" "}
              <code className="bg-white px-1 border border-[#111111]">
                students
              </code>
              ,{" "}
              <code className="bg-white px-1 border border-[#111111]">
                scores
              </code>
              , dan{" "}
              <code className="bg-white px-1 border border-[#111111]">
                courses
              </code>{" "}
              lengkap dengan visualisasi Packet Tracer Topology.
            </p>
          </div>

          <div className="shrink-0 flex flex-wrap items-center gap-2">
            {isAuthenticated ? (
              <Link
                href="/dashboard/playground"
                className="neo-btn neo-btn-dark text-xs py-2 px-4 shadow-[3px_3px_0_#FFD600] flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-[#FFD600]" />
                <span>Buka Playground Member</span>
              </Link>
            ) : (
              <Link
                href="/register"
                className="neo-btn neo-btn-dark text-xs py-2 px-4 shadow-[3px_3px_0_#FFD600] flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-[#FFD600]" />
                <span>Daftar Gratis untuk Simpan Riwayat &amp; AI Tutor</span>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Two Column Section: SQL Editor & Read-Only Dataset Sandbox */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: SQL Editor */}
        <div className="lg:col-span-7">
          <div className="neo-card bg-white">
            {/* Editor Header Bar */}
            <div className="bg-[#222222] p-3 border-b-2 border-[#111111] flex flex-wrap items-center justify-between gap-2 text-white">
              <div className="flex items-center gap-2.5">
                <div
                  className="flex items-center gap-1.5 mr-1"
                  aria-hidden="true"
                >
                  <span className="w-3 h-3 bg-[#FF5A5F] border border-[#111111] inline-block" />
                  <span className="w-3 h-3 bg-[#FFD600] border border-[#111111] inline-block" />
                  <span className="w-3 h-3 bg-[#00D084] border border-[#111111] inline-block" />
                </div>
                <div className="w-6 h-6 bg-[#FFD600] border border-[#111111] flex items-center justify-center font-bold text-xs text-[#111111]">
                  <Terminal size={14} />
                </div>
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#F7F7F2]">
                  editor.sql
                </span>
              </div>

              {/* Preset Chips */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-mono text-white/60 font-bold hidden sm:inline">
                  Preset:
                </span>
                {presets.map((preset) => {
                  const isSelected = query.trim() === preset.query.trim();
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setQuery(preset.query);
                        setValidationError(null);
                      }}
                      className={`px-2 py-1 text-[10px] font-mono font-bold uppercase border border-[#111111] transition-all cursor-pointer ${
                        isSelected
                          ? "bg-[#FFD600] text-[#111111] shadow-[2px_2px_0px_0px_#000000]"
                          : "bg-white text-[#111111] hover:bg-[#FFF3A3]"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Editor Form */}
            <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4">
              <div className="relative">
                <label htmlFor="guest-sql-textarea" className="sr-only">
                  Editor Kode SQL Guest Sandbox
                </label>
                <textarea
                  id="guest-sql-textarea"
                  aria-invalid={Boolean(validationError)}
                  aria-describedby={
                    validationError ? "guest-sql-query-error" : undefined
                  }
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  onKeyDown={(e) => {
                    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                      e.preventDefault();
                      handleSubmit();
                    }
                  }}
                  rows={7}
                  spellCheck={false}
                  className="w-full p-4 font-mono text-xs md:text-sm bg-[#181818] text-[#00D084] border-2 border-[#111111] focus:bg-[#111111] focus:outline-none focus:shadow-[4px_4px_0px_0px_#FFD600] leading-relaxed resize-y transition-shadow"
                  placeholder="Tulis perintah SQL di sini (contoh: SELECT * FROM students;)..."
                />
                <div className="absolute right-3 bottom-3 hidden sm:flex items-center gap-1.5 pointer-events-none text-[10px] font-mono font-bold text-white/50 bg-[#222222] px-2 py-0.5 border border-[#444444]">
                  <kbd className="font-bold">Ctrl</kbd>+
                  <kbd className="font-bold">Enter</kbd> ↵
                </div>
              </div>

              {validationError && (
                <div
                  id="guest-sql-query-error"
                  role="alert"
                  className="p-3.5 bg-red-50 border-2 border-[#FF5A5F] shadow-[3px_3px_0px_0px_#FF5A5F] text-xs font-mono flex items-start gap-3"
                >
                  <AlertCircle
                    aria-hidden="true"
                    size={18}
                    className="text-[#FF5A5F] shrink-0 mt-0.5"
                  />
                  <div className="space-y-0.5">
                    <p className="font-black text-[#FF5A5F] uppercase tracking-wide">
                      Validasi Kueri Gagal:
                    </p>
                    <p className="text-[#FF5A5F] font-medium leading-relaxed">
                      {validationError}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t-2 border-[#111111]/10">
                <div className="flex items-center gap-2.5">
                  <button
                    type="submit"
                    disabled={isRunning}
                    className="neo-btn text-xs py-2 px-4 bg-[#FFD600] flex items-center gap-2 shadow-[3px_3px_0_#111111] cursor-pointer"
                  >
                    {isRunning ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <Play size={15} className="fill-[#111111]" />
                    )}
                    <span>{isRunning ? "Mengeksekusi..." : "Jalankan Query"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleReset}
                    disabled={isRunning}
                    className="neo-btn neo-btn-white text-xs py-2 px-3.5 shadow-[2px_2px_0_#111111] flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw size={14} />
                    <span>Reset</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleCopySql()}
                    aria-label="Salin Query SQL"
                    className="neo-btn neo-btn-white text-xs py-2 px-3 shadow-[2px_2px_0_#111111] flex items-center gap-1.5 cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check size={14} className="text-[#00A854]" />
                        <span>Tersalin!</span>
                      </>
                    ) : (
                      <>
                        <Copy size={14} />
                        <span>Salin SQL</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-2 text-[11px] font-mono text-black/60">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00D084]" />
                  <span>PostgreSQL Read-Only Guest Sandbox</span>
                </div>
              </div>
            </form>
          </div>
        </div>

        {/* Right: Read-Only Academic Dataset Preview */}
        <div className="lg:col-span-5">
          <DatasetPreview
            studyCaseTables={tables}
            studyCaseTitle="Sistem Akademik Kampus"
            allowCustomUpload={false}
          />
        </div>
      </div>

      {/* Query Result / Structured Error Card */}
      <QueryResult
        result={result}
        error={error}
        errorHint={errorHint}
        query={executedQuery}
        isGuest={!isAuthenticated}
      />

      {/* Packet Tracer Topology & Step Cards */}
      {result && (
        <QueryVisualization steps={result.steps} query={executedQuery} />
      )}

      {/* Friendly Member Feature Unlock Strip */}
      {!isAuthenticated && (
        <section
          aria-label="Fitur Tambahan Akun Terdaftar"
          className="border-2 border-[#111111] bg-white p-5 shadow-[4px_4px_0_#111111] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        >
          <div className="space-y-2">
            <span className="neo-badge neo-badge-yellow text-[10px]">
              INGIN FITUR LEBIH LENGKAP?
            </span>
            <h2 className="font-black text-base sm:text-lg uppercase text-[#111111]">
              Buka Semua Fitur Belajar SQL Gratis
            </h2>
            <div className="flex flex-wrap gap-2 font-mono text-[11px] font-bold text-[#111111]">
              <span className="inline-flex items-center gap-1 bg-[#F7F7F2] px-2 py-1 border border-[#111111]">
                <History size={12} /> Riwayat Query Otomatis
              </span>
              <span className="inline-flex items-center gap-1 bg-[#F7F7F2] px-2 py-1 border border-[#111111]">
                <Bot size={12} /> AI Tutor Socratic
              </span>
              <span className="inline-flex items-center gap-1 bg-[#F7F7F2] px-2 py-1 border border-[#111111]">
                <Database size={12} /> Studi Kasus E-Commerce &amp; Perpus
              </span>
              <span className="inline-flex items-center gap-1 bg-[#F7F7F2] px-2 py-1 border border-[#111111]">
                <Upload size={12} /> Upload CSV/SQL Kustom
              </span>
              <span className="inline-flex items-center gap-1 bg-[#F7F7F2] px-2 py-1 border border-[#111111]">
                <BookOpen size={12} /> Kurikulum &amp; Mini-Quiz
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/register"
              className="neo-btn bg-[#FFD600] text-xs py-2.5 px-5 shadow-[3px_3px_0_#111111]"
            >
              Buat Akun Gratis &rarr;
            </Link>
            <Link
              href="/login"
              className="neo-btn neo-btn-white text-xs py-2.5 px-4"
            >
              Sign In
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
