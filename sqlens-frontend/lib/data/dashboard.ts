import "server-only";

import { listLearningProgressForCurrentUser } from "@/lib/api/server/learning-progress";
import { listQueryHistoryForCurrentUser } from "@/lib/api/server/query-history";
import { getAllModules } from "@/lib/data/learning";
import {
  buildDashboardSummary,
  type DashboardSummary,
  type LearningTopicItem,
  type RecentActivityItem,
  type WeeklyDayStat,
} from "@/lib/data/dashboard-summary";

export {
  buildDashboardSummary,
  type DashboardSummary,
  type LearningTopicItem,
  type RecentActivityItem,
  type WeeklyDayStat,
};

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const [history, modules, moduleProgress] = await Promise.all([
    listQueryHistoryForCurrentUser(),
    getAllModules(),
    listLearningProgressForCurrentUser().catch(() => []),
  ]);
  return buildDashboardSummary(
    history.items,
    modules,
    new Date(),
    moduleProgress,
  );
}

export async function getRecentActivities(): Promise<RecentActivityItem[]> {
  const summary = await getDashboardSummary();
  return summary.recentActivities;
}

/** Transparent progress is calculated from persisted successful practice. */
export async function getLearningProgress(): Promise<LearningTopicItem[]> {
  const summary = await getDashboardSummary();
  return summary.modules.map((mod) => ({
    id: mod.id,
    title: mod.title,
    progressPercent: mod.progressPercent,
    completed: mod.status === "Selesai",
    score:
      mod.status === "Selesai"
        ? "Tuntas"
        : mod.status === "Sedang Berjalan"
          ? "Sedang Dipelajari"
          : "Belum dipraktikkan",
  }));
}
