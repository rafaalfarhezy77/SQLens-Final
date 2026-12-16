import type { QueryHistoryItem } from "@/lib/api/contracts/query-history";
import type { LessonModule } from "@/lib/data/learning";

export interface RecentActivityItem {
  id: string;
  query: string;
  action: string;
  status: "success" | "warning" | "error";
  duration: string;
  timestamp: string;
}

export interface LearningTopicItem {
  id: string;
  title: string;
  progressPercent: number;
  completed: boolean;
  score: string;
}

export interface WeeklyDayStat {
  day: string;
  count: number;
  heightPercent: number;
  active: boolean;
}

export interface DashboardSummary {
  totalQueries: number;
  successfulQueries: number;
  failedQueries: number;
  successRate: number;
  activeDaysStreak: number;
  modules: LessonModule[];
  completedModulesCount: number;
  overallProgressPercent: number;
  nextModule: LessonModule;
  weeklyDays: WeeklyDayStat[];
  weeklyTotal: number;
  peakDayLabel: string | null;
  recentActivities: RecentActivityItem[];
}

const MODULE_PATTERNS: Record<string, RegExp> = {
  "MOD-01": /\bSELECT\b/i,
  "MOD-02": /\bWHERE\b/i,
  "MOD-03": /\bJOIN\b/i,
  "MOD-04": /\b(GROUP\s+BY|HAVING|COUNT|AVG|SUM|MIN|MAX)\b/i,
  "MOD-05": /\bWITH\b|\(\s*SELECT\b/i,
};

function relativeTime(timestamp: string, nowMs = Date.now()): string {
  const seconds = Math.max(
    0,
    Math.floor((nowMs - new Date(timestamp).getTime()) / 1000),
  );
  if (seconds < 60) return "baru saja";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} menit lalu`;
  if (seconds < 86_400) return `${Math.floor(seconds / 3600)} jam lalu`;
  return `${Math.floor(seconds / 86_400)} hari lalu`;
}

function toUtcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function computeActiveDaysStreak(
  historyItems: QueryHistoryItem[],
  now: Date,
): number {
  if (historyItems.length === 0) return 0;

  const activeDateKeys = new Set<string>();
  for (const item of historyItems) {
    const parsed = new Date(item.executedAt);
    if (!Number.isNaN(parsed.getTime())) {
      activeDateKeys.add(toUtcDateKey(parsed));
    }
  }
  if (activeDateKeys.size === 0) return 0;

  // Start streak from today if active today, otherwise from yesterday if active yesterday.
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  let cursor = new Date(todayUtc);
  if (!activeDateKeys.has(toUtcDateKey(cursor))) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    if (!activeDateKeys.has(toUtcDateKey(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (activeDateKeys.has(toUtcDateKey(cursor))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - 86_400_000);
  }
  return streak;
}

const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function computeWeeklyStats(
  historyItems: QueryHistoryItem[],
  now: Date,
): {
  weeklyDays: WeeklyDayStat[];
  weeklyTotal: number;
  peakDayLabel: string | null;
} {
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  const buckets: Array<{ key: string; day: string; count: number }> = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(todayUtc.getTime() - offset * 86_400_000);
    buckets.push({
      key: toUtcDateKey(d),
      day: WEEKDAY_SHORT[d.getUTCDay()] || "Day",
      count: 0,
    });
  }

  const bucketMap = new Map(buckets.map((b) => [b.key, b]));
  for (const item of historyItems) {
    const parsed = new Date(item.executedAt);
    if (Number.isNaN(parsed.getTime())) continue;
    const bucket = bucketMap.get(toUtcDateKey(parsed));
    if (bucket) {
      bucket.count += 1;
    }
  }

  const maxCount = Math.max(...buckets.map((b) => b.count), 0);
  const weeklyTotal = buckets.reduce((sum, b) => sum + b.count, 0);
  const peakBucket =
    maxCount > 0 ? buckets.find((b) => b.count === maxCount) : undefined;

  const weeklyDays: WeeklyDayStat[] = buckets.map((b) => ({
    day: b.day,
    count: b.count,
    heightPercent:
      maxCount > 0 ? Math.max(12, Math.round((b.count / maxCount) * 100)) : 8,
    active: maxCount > 0 && b.count === maxCount,
  }));

  return {
    weeklyDays,
    weeklyTotal,
    peakDayLabel: peakBucket
      ? `${peakBucket.day} (${peakBucket.count} query)`
      : null,
  };
}

export function buildDashboardSummary(
  historyItems: QueryHistoryItem[],
  baseModules: LessonModule[],
  now: Date = new Date(),
): DashboardSummary {
  const totalQueries = historyItems.length;
  const successfulList = historyItems.filter(
    (item) => item.status === "success",
  );
  const successfulQueries = successfulList.length;
  const failedQueries = totalQueries - successfulQueries;
  const successRate =
    totalQueries > 0
      ? Math.round((successfulQueries / totalQueries) * 100)
      : 0;

  let assignedInProgress = false;
  const modules: LessonModule[] = baseModules.map((mod) => {
    const pattern = MODULE_PATTERNS[mod.id];
    const isCompleted = pattern
      ? successfulList.some((item) => pattern.test(item.query))
      : false;
    if (isCompleted) {
      return {
        ...mod,
        status: "Selesai",
        progressPercent: 100,
      };
    }

    const wasAttempted = pattern
      ? historyItems.some((item) => pattern.test(item.query))
      : false;
    if (!assignedInProgress) {
      assignedInProgress = true;
      return {
        ...mod,
        status: "Sedang Berjalan",
        progressPercent: wasAttempted ? 50 : 0,
      };
    }

    return {
      ...mod,
      status: "Belum Dimulai",
      progressPercent: wasAttempted ? 50 : 0,
    };
  });

  const completedModulesCount = modules.filter(
    (m) => m.status === "Selesai",
  ).length;
  const overallProgressPercent =
    modules.length > 0
      ? Math.round((completedModulesCount / modules.length) * 100)
      : 0;

  const fallbackModule: LessonModule = modules[0] ?? {
    id: "MOD-01",
    slug: "sql-fundamentals",
    title: "Fondasi Sintaksis & Proyeksi Kolom (SELECT)",
    difficulty: "Dasar",
    status: "Belum Dimulai",
    progressPercent: 0,
    description: "",
    overview: "",
    keyConcepts: [],
    sampleQuery: "SELECT * FROM students;",
    queryExplanation: "",
  };

  const nextModule =
    modules.find((m) => m.status !== "Selesai") ??
    modules[modules.length - 1] ??
    fallbackModule;

  const { weeklyDays, weeklyTotal, peakDayLabel } = computeWeeklyStats(
    historyItems,
    now,
  );

  const recentActivities: RecentActivityItem[] = historyItems
    .slice(0, 5)
    .map((item) => ({
      id: item.id,
      query: item.query,
      action: item.status === "success" ? "Eksekusi query" : "Query gagal",
      status: item.status === "success" ? "success" : "error",
      duration:
        item.executionTimeMs == null ? "—" : `${item.executionTimeMs}ms`,
      timestamp: relativeTime(item.executedAt, now.getTime()),
    }));

  return {
    totalQueries,
    successfulQueries,
    failedQueries,
    successRate,
    activeDaysStreak: computeActiveDaysStreak(historyItems, now),
    modules,
    completedModulesCount,
    overallProgressPercent,
    nextModule,
    weeklyDays,
    weeklyTotal,
    peakDayLabel,
    recentActivities,
  };
}
