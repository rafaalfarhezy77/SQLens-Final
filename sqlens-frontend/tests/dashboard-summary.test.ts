import { describe, expect, it } from "vitest";
import { buildDashboardSummary } from "@/lib/data/dashboard-summary";
import { LEARNING_MODULES } from "@/lib/data/learning";
import { getNavItemsForRole } from "@/lib/constants/navigation";
import type { QueryHistoryItem } from "@/lib/api/contracts/query-history";

describe("buildDashboardSummary", () => {
  it("returns honest zero-state metrics when history is empty", () => {
    const summary = buildDashboardSummary(
      [],
      LEARNING_MODULES,
      new Date("2026-12-15T10:00:00Z"),
    );

    expect(summary.totalQueries).toBe(0);
    expect(summary.successfulQueries).toBe(0);
    expect(summary.failedQueries).toBe(0);
    expect(summary.successRate).toBe(0);
    expect(summary.activeDaysStreak).toBe(0);
    expect(summary.completedModulesCount).toBe(0);
    expect(summary.overallProgressPercent).toBe(0);
    expect(summary.nextModule.id).toBe("MOD-01");
    expect(summary.modules[0]?.status).toBe("Sedang Berjalan");
    expect(summary.weeklyTotal).toBe(0);
    expect(summary.peakDayLabel).toBeNull();
  });

  it("computes completed modules, success rate, streak, and next module from real history", () => {
    const history: QueryHistoryItem[] = [
      {
        id: "h-1",
        query:
          "SELECT s.name, sc.score FROM students s JOIN scores sc ON s.id = sc.student_id WHERE sc.score >= 80;",
        status: "success",
        executedAt: "2026-12-15T09:00:00Z",
        executionTimeMs: 12,
        rowCount: 2,
      },
      {
        id: "h-2",
        query: "SELECT * FROM nonexistent_table;",
        status: "error",
        executedAt: "2026-12-14T08:00:00Z",
        executionTimeMs: null,
        rowCount: null,
      },
    ];

    const summary = buildDashboardSummary(
      history,
      LEARNING_MODULES,
      new Date("2026-12-15T10:00:00Z"),
    );

    expect(summary.totalQueries).toBe(2);
    expect(summary.successfulQueries).toBe(1);
    expect(summary.failedQueries).toBe(1);
    expect(summary.successRate).toBe(50);
    expect(summary.activeDaysStreak).toBe(2);
    expect(summary.completedModulesCount).toBe(3);
    expect(summary.overallProgressPercent).toBe(60);
    expect(summary.nextModule.id).toBe("MOD-04");
    expect(summary.modules[3]?.status).toBe("Sedang Berjalan");
    expect(summary.weeklyTotal).toBe(2);
    expect(summary.peakDayLabel).toBeTruthy();
  });
});

describe("role-aware navigation", () => {
  it("provides lecturer portal and playground routes for dosen", () => {
    const dosenHrefs = getNavItemsForRole("dosen").map((item) => item.href);
    expect(dosenHrefs).toContain("/dashboard/lecturer");
    expect(dosenHrefs).toContain("/dashboard/lecturer/materials");
    expect(dosenHrefs).toContain("/dashboard/playground");
  });

  it("provides student dashboard and learning routes for mahasiswa", () => {
    const studentHrefs = getNavItemsForRole("mahasiswa").map(
      (item) => item.href,
    );
    expect(studentHrefs).toContain("/dashboard");
    expect(studentHrefs).toContain("/dashboard/learning");
    expect(studentHrefs).not.toContain("/dashboard/lecturer");
  });
});
