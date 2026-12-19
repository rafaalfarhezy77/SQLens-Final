"use client";

import { useState } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import type { RecentActivityItem } from "@/lib/data/dashboard";

export interface RecentQueriesTableProps {
  initialActivities?: RecentActivityItem[];
}

export function RecentQueriesTable({
  initialActivities = [],
}: RecentQueriesTableProps) {
  const [filter, setFilter] = useState<"SEMUA" | "BERHASIL" | "PERLU REVIEW">(
    "SEMUA",
  );

  const [isExpanded, setIsExpanded] = useState(false);

  const items = initialActivities;

  const filteredItems = items.filter((item) => {
    if (filter === "SEMUA") return true;
    if (filter === "BERHASIL") return item.status === "success";
    if (filter === "PERLU REVIEW")
      return item.status === "error" || item.status === "warning";
    return true;
  });

  const shouldLimit = !isExpanded && filteredItems.length > 5;
  const displayedItems = shouldLimit
    ? filteredItems.slice(0, 5)
    : filteredItems;

  return (
    <section
      className="neo-card p-6 sm:p-7 bg-white space-y-6"
      aria-labelledby="queries-section-heading"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b-2 border-[#111111]">
        <div>
          <h2
            id="queries-section-heading"
            className="text-2xl font-black uppercase tracking-tight text-[#111111]"
          >
            RIWAYAT QUERY TERBARU
          </h2>
          <p className="text-xs sm:text-sm text-[#555555] font-medium">
            Query terakhir yang kamu jalankan di SQL Playground.
          </p>
        </div>

        {/* Filter Buttons */}
        <div className="flex items-center gap-2">
          {(["SEMUA", "BERHASIL", "PERLU REVIEW"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`neo-btn-tab text-xs py-1.5 px-3 ${
                filter === tab ? "is-active" : ""
              }`}
              aria-pressed={filter === tab}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Desktop Queries Table */}
      <div className="border-3 border-[#111111] shadow-[4px_4px_0_#111111] overflow-x-auto bg-white">
        <table
          className="w-full table-fixed text-left border-collapse font-mono text-xs"
          aria-label="Tabel Riwayat Query"
        >
          <thead className="bg-[#FFF3A3] border-b-2 border-[#111111] font-bold uppercase select-none">
            <tr>
              <th
                scope="col"
                className="p-2.5 sm:p-3 border-r-2 border-[#111111] w-[38%]"
              >
                QUERY
              </th>
              <th
                scope="col"
                className="hidden xl:table-cell p-2.5 sm:p-3 border-r-2 border-[#111111] w-[18%]"
              >
                AKTIVITAS
              </th>
              <th
                scope="col"
                className="p-2.5 sm:p-3 border-r-2 border-[#111111] w-[17%]"
              >
                STATUS
              </th>
              <th
                scope="col"
                className="p-2.5 sm:p-3 border-r-2 border-[#111111] w-[14%]"
              >
                WAKTU
              </th>
              <th scope="col" className="p-2.5 sm:p-3 text-center w-[13%]">
                AKSI
              </th>
            </tr>
          </thead>
          <tbody className="divide-y-2 divide-[#111111]">
            {displayedItems.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-[#777777]">
                  {items.length === 0 ? (
                    <div className="space-y-2">
                      <p>
                        Belum ada riwayat eksekusi query. Coba jalankan query di{" "}
                        <Link
                          href="/dashboard/playground"
                          className="font-bold text-[#111111] underline"
                        >
                          SQL Playground
                        </Link>
                        .
                      </p>
                    </div>
                  ) : (
                    "Tidak ada query yang sesuai dengan filter ini."
                  )}
                </td>
              </tr>
            ) : (
              displayedItems.map((item) => (
                <tr
                  key={item.id}
                  className="hover:bg-[#FFF3A3]/20 transition-colors"
                >
                  <td
                    title={item.query}
                    className="p-2.5 sm:p-3 border-r-2 border-[#111111] font-bold text-[#111111] truncate"
                  >
                    {item.query}
                  </td>
                  <td className="hidden xl:table-cell p-2.5 sm:p-3 border-r-2 border-[#111111] text-[#555555] truncate">
                    {item.action}
                  </td>
                  <td className="p-2.5 sm:p-3 border-r-2 border-[#111111]">
                    {item.status === "success" ? (
                      <span className="neo-badge neo-badge-green text-[10px] whitespace-nowrap">
                        BERHASIL
                      </span>
                    ) : (
                      <span className="neo-badge neo-badge-red text-[10px] whitespace-nowrap">
                        PERLU REVIEW
                      </span>
                    )}
                  </td>
                  <td className="p-2.5 sm:p-3 border-r-2 border-[#111111] text-[#777777] whitespace-nowrap truncate">
                    {item.timestamp}
                  </td>
                  <td className="p-2.5 sm:p-3 text-center">
                    <Link
                      href={`/dashboard/playground?q=${encodeURIComponent(
                        item.query,
                      )}`}
                      className="inline-flex items-center gap-1 neo-btn-tab text-[10px] py-1 px-2 hover:bg-[#FFD600] whitespace-nowrap"
                    >
                      <RotateCcw size={11} />
                      <span>ULANGI</span>
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {filteredItems.length > 5 ? (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
          <span className="font-mono text-xs text-[#666666]">
            {shouldLimit
              ? `Menampilkan 5 dari ${filteredItems.length} query terbaru`
              : `Menampilkan semua (${filteredItems.length}) riwayat query`}
          </span>
          <div className="flex items-center gap-2">
            <Link
              href="/dashboard/query-history"
              className="inline-flex items-center gap-1.5 border-2 border-[#111111] bg-[#FFD600] px-3.5 py-1.5 text-xs font-black uppercase shadow-[2px_2px_0px_0px_#111111] hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 transition-all"
            >
              Halaman Riwayat Lengkap &rarr;
            </Link>
            <button
              type="button"
              onClick={() => setIsExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1.5 border-2 border-[#111111] bg-white px-3.5 py-1.5 text-xs font-bold uppercase shadow-[2px_2px_0px_0px_#111111] hover:bg-[#F7F7F2] active:translate-x-0.5 active:translate-y-0.5 transition-all cursor-pointer"
            >
              {shouldLimit
                ? `Lihat Semua (${filteredItems.length})`
                : "Tampilkan Lebih Sedikit (5)"}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
