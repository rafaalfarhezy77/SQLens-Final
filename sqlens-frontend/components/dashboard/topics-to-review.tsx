import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { RecentActivityItem } from "@/lib/data/dashboard-summary";
import type { LessonModule } from "@/lib/data/learning";

export interface TopicsToReviewProps {
  totalQueries?: number;
  failedQueries?: number;
  recentActivities?: RecentActivityItem[];
  nextModule?: LessonModule;
}

interface RecommendationCard {
  title: string;
  desc: string;
  href: string;
  ctaLabel: string;
}

function deriveFailedTopics(
  recentActivities: RecentActivityItem[],
): RecommendationCard[] {
  const failedItems = recentActivities.filter(
    (item) => item.status === "error" || item.status === "warning",
  );
  const topics: RecommendationCard[] = [];
  const seen = new Set<string>();

  for (const item of failedItems) {
    const upper = item.query.toUpperCase();
    if (upper.includes("JOIN") && !seen.has("JOIN")) {
      seen.add("JOIN");
      topics.push({
        title: "PENCOCOKAN KONDISI JOIN",
        desc: "Tinjau kecocokan kunci primary key dan foreign key pada klausa ON agar hasil JOIN akurat.",
        href: "/dashboard/learning/sql-joins",
        ctaLabel: "Pelajari Modul JOIN",
      });
    } else if (
      (upper.includes("GROUP BY") || upper.includes("HAVING")) &&
      !seen.has("AGG")
    ) {
      seen.add("AGG");
      topics.push({
        title: "KLAUSA WHERE VS HAVING",
        desc: "Filter baris biasa diletakkan di WHERE, sedangkan filter fungsi agregat (COUNT, AVG) diletakkan di HAVING.",
        href: "/dashboard/learning/aggregations",
        ctaLabel: "Pelajari Modul Agregasi",
      });
    } else if (upper.includes("WHERE") && !seen.has("WHERE")) {
      seen.add("WHERE");
      topics.push({
        title: "URUTAN EKSEKUSI WHERE & SELECT",
        desc: "Klausa WHERE diproses sebelum SELECT, sehingga alias kolom di SELECT tidak dapat dipakai di WHERE.",
        href: `/dashboard/ai-tutor?q=${encodeURIComponent(item.query)}&prompt=${encodeURIComponent(`Jelaskan mengapa query berikut gagal dan bagaimana memperbaikinya: ${item.query}`)}`,
        ctaLabel: "Tanya AI Tutor",
      });
    } else if (!seen.has("SYNTAX")) {
      seen.add("SYNTAX");
      topics.push({
        title: "SINTAKS & REFERENSI TABEL/KOLOM",
        desc: "Periksa kembali ejaan kata kunci SQL, nama tabel, dan nama kolom pada panel Dataset Sandbox.",
        href: `/dashboard/playground?q=${encodeURIComponent(item.query)}`,
        ctaLabel: "Perbaiki di Playground",
      });
    }
    if (topics.length >= 2) break;
  }

  if (topics.length === 0) {
    topics.push({
      title: "EVALUASI QUERY YANG GAGAL",
      desc: "Buka Riwayat Query atau tanya AI Tutor untuk melihat penyebab kegagalan dan cara memperbaikinya.",
      href: "/dashboard/query-history",
      ctaLabel: "Lihat Riwayat Query",
    });
  }

  return topics;
}

export function TopicsToReview({
  totalQueries = 0,
  failedQueries = 0,
  recentActivities = [],
  nextModule,
}: TopicsToReviewProps) {
  let badgeLabel = "LANGKAH AWAL";
  let badgeClass = "neo-badge";
  let heading = "REKOMENDASI MULAI BELAJAR";
  let subtitle = "Mulai perjalanan belajar SQL kamu dari konsep paling dasar.";
  let cards: RecommendationCard[] = [
    {
      title: "FONDASI SELECT & FROM",
      desc: "Pelajari cara membaca tabel sumber dan memilih kolom dengan alias di Modul 1.",
      href: "/dashboard/learning/sql-fundamentals",
      ctaLabel: "Buka Modul Dasar",
    },
    {
      title: "COBA QUERY PERTAMAMU",
      desc: "Jalankan query sederhana pada tabel students dan lihat visualisasi langkah eksekusinya.",
      href: "/dashboard/playground?q=SELECT+id%2C+name%2C+major+FROM+students%3B",
      ctaLabel: "Buka SQL Playground",
    },
  ];

  if (failedQueries > 0) {
    badgeLabel = "PERLU DITINJAU";
    badgeClass = "neo-badge neo-badge-red";
    heading = "TOPIK PERLU DITINJAU";
    subtitle = `Ditemukan ${failedQueries} percobaan query gagal yang perlu dipahami ulang.`;
    cards = deriveFailedTopics(recentActivities);
  } else if (totalQueries > 0) {
    badgeLabel = "SEMUA LANCAR";
    badgeClass = "neo-badge neo-badge-green";
    heading = "REKOMENDASI LANJUTAN";
    subtitle =
      "Semua query terakhirmu berjalan sukses! Lanjutkan ke materi berikutnya.";
    cards = [
      {
        title: nextModule
          ? `${nextModule.id}: ${nextModule.title}`
          : "LANJUTKAN KURIKULUM SQL",
        desc:
          nextModule?.description ||
          "Selesaikan modul berikutnya beserta mini-quiz untuk menambah progres belajarmu.",
        href: nextModule
          ? `/dashboard/learning/${nextModule.slug}`
          : "/dashboard/learning",
        ctaLabel: "Buka Modul Berikutnya",
      },
      {
        title: "LATIHAN MULTI-KLAUSA",
        desc: "Uji pemahaman urutan eksekusi FROM → JOIN → WHERE → GROUP BY → SELECT → ORDER BY.",
        href: "/dashboard/playground",
        ctaLabel: "Latihan di Playground",
      },
    ];
  }

  return (
    <aside
      className="neo-card p-6 sm:p-7 bg-[#F7F7F2] space-y-4"
      aria-labelledby="review-aside-heading"
    >
      <div className="pb-3 border-b-2 border-[#111111]">
        <span className={`${badgeClass} text-[10px] mb-2`}>{badgeLabel}</span>
        <h2
          id="review-aside-heading"
          className="text-2xl font-black uppercase tracking-tight text-[#111111]"
        >
          {heading}
        </h2>
        <p className="text-xs text-[#555555] font-medium">{subtitle}</p>
      </div>

      <div className="space-y-3.5 pt-1">
        {cards.map((t) => (
          <div
            key={t.title}
            className="p-4 bg-white border-2 border-[#111111] shadow-[2px_2px_0_#111111] space-y-2 hover:shadow-[3px_3px_0_#111111] transition-shadow"
          >
            <h3 className="font-mono text-xs font-black uppercase text-[#111111]">
              {t.title}
            </h3>
            <p className="text-xs text-[#444444] font-medium leading-relaxed">
              {t.desc}
            </p>
            <Link
              href={t.href}
              className="inline-flex items-center gap-1 font-mono text-[11px] font-bold underline hover:bg-[#FFF3A3] p-0.5"
            >
              <span>{t.ctaLabel}</span>
              <ArrowRight size={12} />
            </Link>
          </div>
        ))}
      </div>
    </aside>
  );
}
