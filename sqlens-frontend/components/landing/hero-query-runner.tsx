"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Lightbulb, Loader2, Play } from "lucide-react";

const DEFAULT_HERO_QUERY = `SELECT students.name, scores.score
FROM students
JOIN scores ON students.id = scores.student_id
WHERE scores.score >= 80;`;

const HERO_PRESETS = [
  {
    label: "JOIN & WHERE",
    query: DEFAULT_HERO_QUERY,
  },
  {
    label: "Semua Mahasiswa",
    query: "SELECT id, name, major FROM students;",
  },
  {
    label: "Uji Error",
    query:
      "SELECT id, name AS nama_mhs FROM students WHERE nama_mhs = 'Andi Pratama';",
  },
];

const INITIAL_COLUMNS = ["name", "score"];
const INITIAL_ROWS: Array<Record<string, unknown>> = [
  { name: "Andi Pratama", score: 90 },
  { name: "Budi Santoso", score: 85 },
];

export function HeroQueryRunner() {
  const [query, setQuery] = useState(DEFAULT_HERO_QUERY);
  const [columns, setColumns] = useState<string[]>(INITIAL_COLUMNS);
  const [rows, setRows] = useState<Array<Record<string, unknown>>>(INITIAL_ROWS);
  const [totalRows, setTotalRows] = useState<number>(2);
  const [executionTimeMs, setExecutionTimeMs] = useState<number | null>(null);
  const [ran, setRan] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorHint, setErrorHint] = useState<string | null>(null);

  const handleRunQuery = async () => {
    const trimmed = query.trim();
    if (trimmed.length < 5) {
      setErrorMessage("Query SQL minimal 5 karakter.");
      setErrorHint(
        "Contoh query valid: SELECT * FROM students;",
      );
      return;
    }

    setIsRunning(true);
    setErrorMessage(null);
    setErrorHint(null);

    try {
      const response = await fetch("/api/guest/query-executions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const payload = await response.json();

      if (payload?.status === "success") {
        setColumns(payload.columns || []);
        setRows(payload.rows || []);
        setTotalRows(payload.totalRows ?? (payload.rows?.length || 0));
        setExecutionTimeMs(payload.executionTimeMs ?? null);
        setRan(true);
      } else if (payload?.status === "error" && payload?.error) {
        setErrorMessage(payload.error.message);
        setErrorHint(payload.error.hint || null);
      } else if (payload?.message) {
        setErrorMessage(payload.message);
        setErrorHint(payload.hint || null);
      } else {
        setErrorMessage("Query tidak dapat dieksekusi saat ini.");
        setErrorHint("Periksa sintaks SQL Anda lalu coba lagi.");
      }
    } catch {
      setErrorMessage("Gagal menghubungi layanan sandbox SQLens.");
      setErrorHint("Coba jalankan ulang atau buka halaman Guest Sandbox.");
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="sql-panel rounded-none">
      {/* Window Title Bar */}
      <div className="sql-panel-header flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 bg-[#FF5A5F] border border-[#111111]" />
          <span className="w-3 h-3 bg-[#FFD600] border border-[#111111]" />
          <span className="w-3 h-3 bg-[#00D084] border border-[#111111]" />
          <span className="font-mono text-xs font-bold text-[#AAAAAA] ml-2">
            editor.sql
          </span>
        </div>

        <div className="flex items-center gap-1 flex-wrap">
          {HERO_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setQuery(preset.query);
                setErrorMessage(null);
                setErrorHint(null);
              }}
              className="font-mono text-[10px] font-bold bg-[#2B2B2B] hover:bg-[#FFD600] hover:text-[#111111] text-[#F7F7F2] px-2 py-0.5 border border-[#555555] transition-colors cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Editable SQL Code Area */}
      <div className="p-3 sm:p-4 bg-[#181818]">
        <label htmlFor="hero-sql-editor" className="sr-only">
          Editor SQL Interaktif Hero
        </label>
        <textarea
          id="hero-sql-editor"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
              e.preventDefault();
              void handleRunQuery();
            }
          }}
          rows={5}
          spellCheck={false}
          className="w-full bg-[#181818] text-[#00D084] font-mono text-xs sm:text-sm leading-relaxed focus:outline-none resize-y border border-[#333333] focus:border-[#FFD600] p-2.5"
          placeholder="Tulis query SQL Anda di sini (contoh: SELECT * FROM students;)..."
        />
      </div>

      {/* Action Bar */}
      <div className="px-4 py-3 bg-[#222222] border-t-2 border-b-2 border-[#333333] flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => void handleRunQuery()}
          disabled={isRunning}
          className="neo-btn text-xs py-2 px-4 bg-[#FFD600] flex items-center gap-2 shadow-[2px_2px_0_#000000] cursor-pointer"
        >
          {isRunning ? (
            <Loader2 size={14} className="animate-spin text-[#111111]" />
          ) : (
            <Play size={14} className="fill-current text-[#111111]" />
          )}
          <span>{isRunning ? "RUNNING..." : "RUN QUERY"}</span>
        </button>

        <span
          className={`font-mono text-xs font-bold transition-opacity ${
            errorMessage
              ? "text-[#FF5A5F]"
              : ran
                ? "text-[#00D084] opacity-100"
                : "text-[#00D084] opacity-75"
          }`}
          aria-live="polite"
        >
          {errorMessage
            ? "✗ Query Error"
            : ran
              ? `✓ ${totalRows} rows${executionTimeMs !== null ? ` (${executionTimeMs}ms)` : ""}`
              : "Editable • Live PostgreSQL"}
        </span>
      </div>

      {/* Result Table or Educational Error Preview */}
      <div className="p-4 bg-[#FFFFFF] text-[#111111] space-y-3">
        {errorMessage ? (
          <div className="space-y-2.5 font-mono text-xs">
            <div className="p-3 bg-red-50 border-2 border-[#FF5A5F] text-[#991B1B] space-y-1">
              <div className="flex items-center gap-1.5 font-black uppercase text-[11px]">
                <AlertTriangle size={14} />
                <span>Query Error</span>
              </div>
              <p className="font-medium leading-relaxed">{errorMessage}</p>
            </div>
            {errorHint && (
              <div className="p-2.5 bg-[#FFF3A3]/70 border-2 border-[#111111] flex items-start gap-2 text-[#111111]">
                <Lightbulb size={14} className="shrink-0 mt-0.5" />
                <p className="font-medium leading-snug">{errorHint}</p>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-black uppercase tracking-wider text-[#111111] flex items-center gap-1.5">
                <span className="w-2 h-2 bg-[#00D084] border border-[#111111]" />
                Query Result
              </span>
              <span className="font-mono text-[10px] text-[#777777] font-semibold">
                {totalRows} ROWS RETURNED
              </span>
            </div>

            <div className="border-2 border-[#111111] overflow-x-auto max-h-48">
              <table className="w-full text-left font-mono text-xs">
                <thead className="bg-[#FFF3A3] border-b-2 border-[#111111]">
                  <tr>
                    {columns.map((col) => (
                      <th
                        key={col}
                        className="p-2 border-r-2 last:border-r-0 border-[#111111] font-bold"
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-[#111111]">
                  {rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={Math.max(columns.length, 1)}
                        className="p-3 text-center text-[#666666] italic"
                      >
                        0 baris ditemukan.
                      </td>
                    </tr>
                  ) : (
                    rows.slice(0, 5).map((row, rIdx) => (
                      <tr
                        key={columns.map((c) => String(row[c] ?? "")).join("|") || String(rIdx)}
                      >
                        {columns.map((col) => (
                          <td
                            key={col}
                            className="p-2 border-r-2 last:border-r-0 border-[#111111] font-semibold"
                          >
                            {String(row[col] ?? "")}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        <div className="pt-1 border-t border-[#111111]/15 flex items-center justify-between">
          <span className="font-mono text-[10px] text-[#666666]">
            Tabel: students, scores, courses
          </span>
          <Link
            href={`/sandbox?q=${encodeURIComponent(query)}`}
            className="font-mono text-[11px] font-black uppercase text-[#111111] hover:underline inline-flex items-center gap-1"
          >
            <span>Lihat Topologi Lengkap di Sandbox</span>
            <ArrowRight size={12} />
          </Link>
        </div>
      </div>
    </div>
  );
}
