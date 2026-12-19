"use client";

import { useState } from "react";

type Stage = "SELECT" | "FROM" | "JOIN" | "WHERE" | "RESULT";

interface StudentScoreRow {
  id: number;
  name: string;
  major: string;
  course: string;
  score: number;
}

const DATA_INITIAL: StudentScoreRow[] = [
  {
    id: 1,
    name: "Andi Pratama",
    major: "Informatika",
    course: "Basis Data",
    score: 90,
  },
  {
    id: 2,
    name: "Budi Santoso",
    major: "Sistem Informasi",
    course: "Basis Data",
    score: 85,
  },
  {
    id: 3,
    name: "Citra Dewi",
    major: "Informatika",
    course: "Basis Data",
    score: 70,
  },
  {
    id: 4,
    name: "Dian Anggraini",
    major: "Teknik Komputer",
    course: "Basis Data",
    score: 65,
  },
];

export function InteractiveSimulator() {
  const [activeStage, setActiveStage] = useState<Stage>("SELECT");

  const stageConfig = {
    SELECT: {
      badge: "STAGE 1 / 5 : COLUMN PROJECTION",
      explanation:
        "SELECT menentukan kolom target yang ingin ditampilkan pada hasil akhir: students.name dan scores.score.",
      code: "SELECT students.name, scores.score",
    },
    FROM: {
      badge: "STAGE 2 / 5 : SOURCE TABLE",
      explanation:
        "FROM membaca 4 baris mahasiswa dari tabel sumber `students` (id, name, major).",
      code: "FROM students",
    },
    JOIN: {
      badge: "STAGE 3 / 5 : RELATIONAL JOIN",
      explanation:
        "JOIN mencocokkan primary key `students.id` dengan foreign key `scores.student_id`.",
      code: "JOIN scores ON students.id = scores.student_id",
    },
    WHERE: {
      badge: "STAGE 4 / 5 : ROW FILTERING",
      explanation:
        "WHERE mengevaluasi predikat (scores.score >= 80). Citra Dewi dan Dian Anggraini terfilter keluar.",
      code: "WHERE scores.score >= 80",
    },
    RESULT: {
      badge: "STAGE 5 / 5 : FINAL RESULT SET",
      explanation:
        "Result set akhir menampilkan kolom target (students.name, scores.score) dari 2 baris yang lolos filter.",
      code: "RESULT SET (2 ROWS)",
    },
  }[activeStage];

  const isProjectionOnly = activeStage === "SELECT" || activeStage === "RESULT";
  const displayedRows =
    activeStage === "RESULT"
      ? DATA_INITIAL.filter((row) => row.score >= 80)
      : DATA_INITIAL;

  return (
    <div className="neo-card p-6 sm:p-8 bg-white">
      {/* Stage Selector Buttons (Tabs) */}
      <div
        className="flex flex-wrap items-center gap-3 pb-6 border-b-2 border-[#111111]"
        role="tablist"
        aria-label="Tahapan Eksekusi Query"
      >
        <span className="font-mono text-xs font-black uppercase mr-2 text-[#777777]">
          Stages:
        </span>

        {(["SELECT", "FROM", "JOIN", "WHERE", "RESULT"] as Stage[]).map(
          (stage, idx) => (
            <button
              key={stage}
              type="button"
              role="tab"
              onClick={() => setActiveStage(stage)}
              className={`neo-btn-tab ${activeStage === stage ? "is-active" : ""}`}
              aria-selected={activeStage === stage}
            >
              {idx + 1}. {stage}
            </button>
          ),
        )}
      </div>

      {/* Active Stage Info Banner */}
      <div className="my-6 p-4 sm:p-5 bg-[#FFF3A3] border-2 border-[#111111] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="neo-badge neo-badge-dark text-[10px]">
            {stageConfig.badge}
          </span>
          <p
            className="font-semibold text-sm sm:text-base text-[#111111] pt-1"
            aria-live="polite"
          >
            {stageConfig.explanation}
          </p>
        </div>

        <div className="bg-[#111111] text-[#FFD600] px-3.5 py-2 border-2 border-[#111111] font-mono text-xs font-bold shrink-0">
          <span className="text-[#AAAAAA] mr-1">$</span>
          <code>{stageConfig.code}</code>
        </div>
      </div>

      {/* Dynamic Interactive Table */}
      <div className="overflow-x-auto border-3 border-[#111111] shadow-[4px_4px_0_#111111]">
        <table
          className="w-full text-left border-collapse font-mono"
          aria-label="Tabel Simulasi Data Mahasiswa"
        >
          <thead>
            {isProjectionOnly ? (
              <tr>
                <th
                  scope="col"
                  className="py-2.5 px-3 sm:px-4 text-left font-mono font-bold text-xs uppercase tracking-wider border-b-2 border-r-2 border-[#111111] bg-[#FFF3A3] text-[#111111]"
                >
                  name
                </th>
                <th
                  scope="col"
                  className="py-2.5 px-3 sm:px-4 text-left font-mono font-bold text-xs uppercase tracking-wider border-b-2 border-[#111111] bg-[#FFF3A3] text-[#111111]"
                >
                  score
                </th>
              </tr>
            ) : (
              <tr>
                <th
                  scope="col"
                  className="py-2.5 px-3 sm:px-4 text-left font-mono font-bold text-xs uppercase tracking-wider border-b-2 border-r-2 border-[#111111] bg-[#FFF3A3] text-[#111111]"
                >
                  id
                </th>
                <th
                  scope="col"
                  className="py-2.5 px-3 sm:px-4 text-left font-mono font-bold text-xs uppercase tracking-wider border-b-2 border-r-2 border-[#111111] bg-[#FFF3A3] text-[#111111]"
                >
                  name
                </th>
                <th
                  scope="col"
                  className="py-2.5 px-3 sm:px-4 text-left font-mono font-bold text-xs uppercase tracking-wider border-b-2 border-r-2 border-[#111111] bg-[#FFF3A3] text-[#111111]"
                >
                  major
                </th>
                {(activeStage === "JOIN" || activeStage === "WHERE") && (
                  <>
                    <th
                      scope="col"
                      className="py-2.5 px-3 sm:px-4 text-left font-mono font-bold text-xs uppercase tracking-wider border-b-2 border-r-2 border-[#111111] bg-[#FFF3A3] text-[#111111]"
                    >
                      course
                    </th>
                    <th
                      scope="col"
                      className="py-2.5 px-3 sm:px-4 text-left font-mono font-bold text-xs uppercase tracking-wider border-b-2 border-r-2 border-[#111111] bg-[#FFF3A3] text-[#111111]"
                    >
                      score
                    </th>
                  </>
                )}
                {activeStage === "WHERE" && (
                  <th
                    scope="col"
                    className="py-2.5 px-3 sm:px-4 text-left font-mono font-bold text-xs uppercase tracking-wider border-b-2 border-[#111111] bg-[#FFF3A3] text-[#111111]"
                  >
                    status
                  </th>
                )}
              </tr>
            )}
          </thead>
          <tbody className="divide-y-2 divide-[#111111] bg-white">
            {isProjectionOnly
              ? displayedRows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b-2 border-[#111111] last:border-b-0"
                  >
                    <td className="py-2.5 px-3 sm:px-4 font-bold text-sm border-r-2 border-[#111111]">
                      {row.name}
                    </td>
                    <td className="py-2.5 px-3 sm:px-4 font-mono font-bold text-sm">
                      {row.score}
                    </td>
                  </tr>
                ))
              : DATA_INITIAL.map((row) => {
                  const isFiltered =
                    activeStage === "WHERE" && row.score < 80;
                  return (
                    <tr
                      key={row.id}
                      className={`border-b-2 border-[#111111] last:border-b-0 ${
                        isFiltered ? "bg-red-50/70 text-black/50" : ""
                      }`}
                    >
                      <td className="py-2.5 px-3 sm:px-4 font-mono font-bold text-sm border-r-2 border-[#111111]">
                        {row.id}
                      </td>
                      <td
                        className={`py-2.5 px-3 sm:px-4 font-bold text-sm border-r-2 border-[#111111] ${isFiltered ? "line-through" : ""}`}
                      >
                        {row.name}
                      </td>
                      <td
                        className={`py-2.5 px-3 sm:px-4 text-xs sm:text-sm ${
                          activeStage !== "FROM"
                            ? "border-r-2 border-[#111111]"
                            : ""
                        }`}
                      >
                        {row.major}
                      </td>
                      {(activeStage === "JOIN" || activeStage === "WHERE") && (
                        <>
                          <td className="py-2.5 px-3 sm:px-4 text-xs sm:text-sm border-r-2 border-[#111111]">
                            {row.course}
                          </td>
                          <td
                            className={`py-2.5 px-3 sm:px-4 font-mono font-bold text-sm ${
                              activeStage === "WHERE"
                                ? "border-r-2 border-[#111111]"
                                : ""
                            }`}
                          >
                            {row.score}
                          </td>
                        </>
                      )}
                      {activeStage === "WHERE" && (
                        <td className="py-2 px-3 sm:px-4">
                          {isFiltered ? (
                            <span className="neo-badge neo-badge-red text-[10px]">
                              FILTERED OUT
                            </span>
                          ) : (
                            <span className="neo-badge neo-badge-green text-[10px]">
                              KEPT (PASS)
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
          </tbody>
        </table>
      </div>

      {/* Bottom Micro-Explainer */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#666666]">
        <span>
          Tip: Klik tab 1. SELECT, 2. FROM, 3. JOIN, 4. WHERE, dan 5. RESULT
          untuk melihat transformasi data tahap demi tahap.
        </span>
        <span className="font-bold text-[#111111]">Live Simulation</span>
      </div>
    </div>
  );
}
