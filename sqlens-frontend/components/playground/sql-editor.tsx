"use client";

import type React from "react";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Terminal,
  Play,
  RotateCcw,
  AlertCircle,
  Loader2,
  Copy,
  Check,
} from "lucide-react";
import { queryInputSchema } from "@/lib/schemas/query";
import { DEFAULT_SQL_QUERY } from "@/lib/playground/query-processor";

export interface SqlEditorProps {
  initialQuery?: string;
  presets?: Array<{ label: string; query: string }>;
  sharedDatasetId?: string;
  studyCaseId?: string;
}

const SQL_TOKEN_REGEX =
  /('(?:''|[^'])*'|\b(?:SELECT|FROM|WHERE|JOIN|INNER|LEFT|RIGHT|FULL|OUTER|CROSS|ON|AS|AND|OR|NOT|IN|IS|NULL|LIKE|ILIKE|BETWEEN|GROUP|BY|HAVING|ORDER|ASC|DESC|LIMIT|OFFSET|DISTINCT|WITH|UNION|ALL|CASE|WHEN|THEN|ELSE|END|COUNT|SUM|AVG|MIN|MAX|ROUND|COALESCE|CAST|EXISTS)\b|\b\d+(?:\.\d+)?\b)/gi;

const SQL_KEYWORD_SET = new Set([
  "SELECT",
  "FROM",
  "WHERE",
  "JOIN",
  "INNER",
  "LEFT",
  "RIGHT",
  "FULL",
  "OUTER",
  "CROSS",
  "ON",
  "AS",
  "AND",
  "OR",
  "NOT",
  "IN",
  "IS",
  "NULL",
  "LIKE",
  "ILIKE",
  "BETWEEN",
  "GROUP",
  "BY",
  "HAVING",
  "ORDER",
  "ASC",
  "DESC",
  "LIMIT",
  "OFFSET",
  "DISTINCT",
  "WITH",
  "UNION",
  "ALL",
  "CASE",
  "WHEN",
  "THEN",
  "ELSE",
  "END",
  "EXISTS",
]);

const SQL_FUNCTION_SET = new Set([
  "COUNT",
  "SUM",
  "AVG",
  "MIN",
  "MAX",
  "ROUND",
  "COALESCE",
  "CAST",
]);

function renderHighlightedSql(sql: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  SQL_TOKEN_REGEX.lastIndex = 0;

  let match = SQL_TOKEN_REGEX.exec(sql);
  while (match !== null) {
    if (match.index > lastIndex) {
      parts.push(sql.slice(lastIndex, match.index));
    }
    const token = match[0];
    const upper = token.toUpperCase();
    let cls = "text-[#F7F7F2]";
    if (token.startsWith("'")) {
      cls = "text-[#00D084]";
    } else if (/^\d/.test(token)) {
      cls = "text-[#60A5FA]";
    } else if (SQL_KEYWORD_SET.has(upper)) {
      cls = "text-[#FFD600] font-bold";
    } else if (SQL_FUNCTION_SET.has(upper)) {
      cls = "text-[#F472B6] font-bold";
    }
    parts.push(
      <span key={`${match.index}-${token}`} className={cls}>
        {token}
      </span>,
    );
    lastIndex = match.index + token.length;
    match = SQL_TOKEN_REGEX.exec(sql);
  }

  if (lastIndex < sql.length) {
    parts.push(sql.slice(lastIndex));
  }
  if (sql.endsWith("\n")) {
    parts.push(" ");
  }
  return parts;
}

const DEFAULT_PRESETS = [
  {
    label: "JOIN & WHERE Filter",
    query: DEFAULT_SQL_QUERY,
  },
  {
    label: "Semua Mahasiswa (SELECT)",
    query: "SELECT id, name, major FROM students;",
  },
  {
    label: "Nilai di Atas 80",
    query: "SELECT * FROM scores WHERE score >= 80;",
  },
];

export function SqlEditor({
  initialQuery = DEFAULT_SQL_QUERY,
  presets,
  sharedDatasetId,
  studyCaseId,
}: SqlEditorProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentQueryFromUrl = searchParams.get("q") || initialQuery;

  const [query, setQuery] = useState(currentQueryFromUrl);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isPending, startTransition] = useTransition();
  const highlightRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  const lineNumbers = useMemo(() => {
    const count = Math.max(query.split("\n").length, 1);
    return Array.from({ length: count }, (_, idx) => idx + 1);
  }, [query]);

  const highlightedSql = useMemo(() => renderHighlightedSql(query), [query]);

  useEffect(() => {
    setQuery(currentQueryFromUrl);
    setError(null);
  }, [currentQueryFromUrl]);

  const activePresets = presets && presets.length > 0 ? presets : DEFAULT_PRESETS;

  const handleExecute = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);

    // 1. Validasi Zod di sisi klien
    const validation = queryInputSchema.safeParse({
      query,
      sharedDatasetId,
      studyCaseId,
    });
    if (!validation.success) {
      setError(
        validation.error.flatten().fieldErrors.query?.[0] ||
          "Query SQL tidak valid.",
      );
      return;
    }

    // 2. Kirim parameter query ke Server Component via URL tanpa melompatkan posisi scroll
    startTransition(() => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("q", query);
      if (sharedDatasetId) {
        params.set("shared", sharedDatasetId);
      }
      router.push(`/dashboard/playground?${params.toString()}`, {
        scroll: false,
      });
    });
  };

  const handleReset = () => {
    const defaultQ = activePresets[0]?.query || DEFAULT_SQL_QUERY;
    setQuery(defaultQ);
    setError(null);
    startTransition(() => {
      const params = new URLSearchParams(searchParams.toString());
      params.delete("q");
      const queryString = params.toString();
      router.push(
        queryString
          ? `/dashboard/playground?${queryString}`
          : "/dashboard/playground",
        { scroll: false },
      );
    });
  };

  const handleSelectPreset = (presetQuery: string) => {
    setQuery(presetQuery);
    setError(null);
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
    <div className="neo-card bg-white">
      {/* Editor Header Bar */}
      <div className="bg-[#222222] p-3 border-b-2 border-[#111111] flex flex-wrap items-center justify-between gap-2 text-white">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 mr-1" aria-hidden="true">
            <span className="w-3 h-3 bg-[#FF5A5F] border border-[#111111] inline-block" />
            <span className="w-3 h-3 bg-[#FFD600] border border-[#111111] inline-block" />
            <span className="w-3 h-3 bg-[#00D084] border border-[#111111] inline-block" />
          </div>
          <div className="w-6 h-6 bg-[#FFD600] border border-[#111111] flex items-center justify-center font-bold text-xs text-[#111111] shadow-[1px_1px_0px_0px_#111111]">
            <Terminal size={14} />
          </div>
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#F7F7F2]">
            editor.sql
          </span>
        </div>

        {/* Preset Query Chips */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[10px] font-mono text-white/60 font-bold hidden sm:inline">
            Preset:
          </span>
          {activePresets.map((preset) => {
            const isSelected = query.trim() === preset.query.trim();
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => handleSelectPreset(preset.query)}
                className={`px-2 py-1 text-[10px] font-mono font-bold uppercase border border-[#111111] transition-all cursor-pointer ${
                  isSelected
                    ? "bg-[#FFD600] text-[#111111] shadow-[2px_2px_0px_0px_#000000] -translate-x-0.5"
                    : "bg-white text-[#111111] hover:bg-[#FFF3A3] shadow-[1px_1px_0px_0px_#000000] active:translate-x-0.5 active:translate-y-0.5"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Editor Code Area */}
      <form onSubmit={handleExecute} className="p-4 sm:p-5 space-y-4">
        <div className="relative flex border-2 border-[#111111] bg-[#181818] focus-within:bg-[#111111] focus-within:shadow-[4px_4px_0px_0px_#FFD600] transition-shadow overflow-hidden">
          <label htmlFor="sql-textarea" className="sr-only">
            Editor Kode SQL
          </label>
          <div
            ref={gutterRef}
            aria-hidden="true"
            className="select-none bg-[#222222] text-white/40 border-r border-[#333333] py-4 px-2.5 font-mono text-xs md:text-sm leading-relaxed text-right min-w-[2.5rem] overflow-hidden"
          >
            {lineNumbers.map((num) => (
              <div key={num}>{num}</div>
            ))}
          </div>
          <div className="relative flex-1 min-w-0">
            <pre
              ref={highlightRef}
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-0 m-0 p-4 font-mono text-xs md:text-sm leading-relaxed whitespace-pre-wrap break-words overflow-hidden text-[#F7F7F2]"
            >
              {highlightedSql}
            </pre>
            <textarea
              id="sql-textarea"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "sql-query-error" : undefined}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (error) setError(null);
              }}
              onScroll={(e) => {
                const top = e.currentTarget.scrollTop;
                const left = e.currentTarget.scrollLeft;
                if (highlightRef.current) {
                  highlightRef.current.scrollTop = top;
                  highlightRef.current.scrollLeft = left;
                }
                if (gutterRef.current) {
                  gutterRef.current.scrollTop = top;
                }
              }}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                  e.preventDefault();
                  handleExecute();
                  return;
                }
                if (e.key === "Tab") {
                  e.preventDefault();
                  const target = e.currentTarget;
                  const start = target.selectionStart;
                  const end = target.selectionEnd;
                  if (e.shiftKey) {
                    const lineStart = query.lastIndexOf("\n", start - 1) + 1;
                    if (query.slice(lineStart, lineStart + 2) === "  ") {
                      const next =
                        query.slice(0, lineStart) + query.slice(lineStart + 2);
                      setQuery(next);
                      window.requestAnimationFrame(() => {
                        const pos = Math.max(lineStart, start - 2);
                        target.setSelectionRange(pos, Math.max(pos, end - 2));
                      });
                    }
                  } else {
                    const next = `${query.slice(0, start)}  ${query.slice(end)}`;
                    setQuery(next);
                    window.requestAnimationFrame(() => {
                      target.setSelectionRange(start + 2, start + 2);
                    });
                  }
                } else if (e.key === "Escape") {
                  e.currentTarget.blur();
                }
              }}
              rows={7}
              spellCheck={false}
              className="relative z-10 block w-full h-full p-4 font-mono text-xs md:text-sm bg-transparent text-transparent caret-[#FFD600] selection:bg-[#FFD600]/30 selection:text-transparent focus:outline-none leading-relaxed resize-y placeholder:text-white/35"
              placeholder="Tulis perintah SQL di sini (contoh: SELECT * FROM students;)..."
            />
          </div>
          <div className="pointer-events-none absolute right-3 bottom-3 z-20 hidden sm:flex items-center gap-1.5 text-[10px] font-mono font-bold text-white/55 bg-[#222222]/90 px-2 py-0.5 border border-[#444444]">
            <kbd className="font-bold">Ctrl</kbd>+
            <kbd className="font-bold">Enter</kbd> ↵ ·{" "}
            <kbd className="font-bold">Tab</kbd> Indent
          </div>
        </div>

        {/* Zod Validation Error Alert */}
        {error && (
          <div
            id="sql-query-error"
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
                {error}
              </p>
            </div>
          </div>
        )}

        {/* Action Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t-2 border-[#111111]/10">
          <div className="flex items-center gap-2.5">
            <button
              type="submit"
              disabled={isPending}
              className="neo-btn text-xs py-2 px-4 bg-[#FFD600] flex items-center gap-2 shadow-[3px_3px_0_#111111]"
            >
              {isPending ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Play size={15} className="fill-[#111111]" />
              )}
              <span>{isPending ? "Mengeksekusi..." : "Jalankan Query"}</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              disabled={isPending}
              className="neo-btn neo-btn-white text-xs py-2 px-3.5 shadow-[2px_2px_0_#111111] flex items-center gap-1.5"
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

          <div className="flex items-center gap-2 text-[11px] font-mono text-black/50">
            <span className="hidden md:inline">Validasi Query Otomatis</span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#00D084]" />
            <span>Read-Only Sandbox</span>
          </div>
        </div>
      </form>
    </div>
  );
}
