"use client";

import { Download } from "lucide-react";

type CellValue = string | number | boolean | null;

export interface ExportResultButtonsProps {
  columns: string[];
  rows: Record<string, CellValue>[];
}

function escapeCsvCell(value: CellValue): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvContent(
  columns: string[],
  rows: Record<string, CellValue>[],
): string {
  const headerLine = columns.map((col) => escapeCsvCell(col)).join(",");
  const rowLines = rows.map((row) =>
    columns.map((col) => escapeCsvCell(row[col] ?? null)).join(","),
  );
  return [headerLine, ...rowLines].join("\n");
}

function triggerDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function ExportResultButtons({
  columns,
  rows,
}: ExportResultButtonsProps) {
  if (columns.length === 0 || rows.length === 0) {
    return null;
  }

  const handleExportCsv = () => {
    const csv = buildCsvContent(columns, rows);
    triggerDownload(csv, "sqlens-result.csv", "text/csv;charset=utf-8;");
  };

  const handleExportJson = () => {
    const json = JSON.stringify(rows, null, 2);
    triggerDownload(
      json,
      "sqlens-result.json",
      "application/json;charset=utf-8;",
    );
  };

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={handleExportCsv}
        className="inline-flex items-center gap-1 bg-white hover:bg-[#FFF3A3] px-2.5 py-1 border-2 border-[#111111] shadow-[2px_2px_0px_0px_#111111] text-[11px] font-mono font-bold uppercase text-[#111111] cursor-pointer transition-colors"
      >
        <Download size={12} />
        <span>Export CSV</span>
      </button>
      <button
        type="button"
        onClick={handleExportJson}
        className="inline-flex items-center gap-1 bg-white hover:bg-[#FFF3A3] px-2.5 py-1 border-2 border-[#111111] shadow-[2px_2px_0px_0px_#111111] text-[11px] font-mono font-bold uppercase text-[#111111] cursor-pointer transition-colors"
      >
        <Download size={12} />
        <span>Export JSON</span>
      </button>
    </div>
  );
}
