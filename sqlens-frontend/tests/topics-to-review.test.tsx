import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import { TopicsToReview } from "@/components/dashboard/topics-to-review";
import { LEARNING_MODULES } from "@/lib/data/learning";

describe("TopicsToReview", () => {
  it("renders beginner onboarding state when totalQueries is 0", () => {
    render(<TopicsToReview totalQueries={0} failedQueries={0} />);

    expect(screen.getByText("LANGKAH AWAL")).toBeInTheDocument();
    expect(
      screen.getByText("REKOMENDASI MULAI BELAJAR"),
    ).toBeInTheDocument();
    expect(screen.queryByText("NEEDS ATTENTION")).not.toBeInTheDocument();
    expect(screen.queryByText("PERLU DITINJAU")).not.toBeInTheDocument();
  });

  it("renders targeted review cards when failed queries exist", () => {
    render(
      <TopicsToReview
        totalQueries={3}
        failedQueries={1}
        recentActivities={[
          {
            id: "a1",
            query:
              "SELECT name AS nama_mhs FROM students WHERE nama_mhs = 'Andi';",
            action: "Query gagal",
            status: "error",
            duration: "—",
            timestamp: "baru saja",
          },
        ]}
      />,
    );

    expect(screen.getByText("PERLU DITINJAU")).toBeInTheDocument();
    expect(
      screen.getByText("URUTAN EKSEKUSI WHERE & SELECT"),
    ).toBeInTheDocument();
  });

  it("renders next module recommendation when all queries succeeded", () => {
    const secondModule = LEARNING_MODULES[1];
    if (!secondModule) {
      throw new Error("Expected second module in LEARNING_MODULES");
    }

    render(
      <TopicsToReview
        totalQueries={2}
        failedQueries={0}
        nextModule={secondModule}
      />,
    );

    expect(screen.getByText("SEMUA LANCAR")).toBeInTheDocument();
    expect(screen.getByText("REKOMENDASI LANJUTAN")).toBeInTheDocument();
    expect(
      screen.getByText(new RegExp(secondModule.id)),
    ).toBeInTheDocument();
  });
});
