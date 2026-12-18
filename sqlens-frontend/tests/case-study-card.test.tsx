import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
  }),
  useSearchParams: () => new URLSearchParams(),
}));

import { CaseStudyCard } from "@/components/playground/case-study-card";
import type { StudyCaseDetail } from "@/lib/api/contracts/study-cases";

const mockCaseStudy: StudyCaseDetail = {
  id: "academic",
  title: "Sistem Akademik Kampus",
  category: "Pendidikan",
  difficulty: "Dasar",
  description: "Studi kasus pengelolaan mahasiswa dan nilai.",
  tableNames: ["students", "scores"],
  tables: [],
  sampleQueries: [
    {
      title: "Daftar Mahasiswa",
      query: "SELECT * FROM students;",
      explanation: "Menampilkan semua baris students.",
    },
  ],
  challengesCount: 1,
  challenges: [
    {
      id: "ch-1",
      title: "Tantangan 1",
      difficulty: "Dasar",
      description: "Tampilkan seluruh mahasiswa Informatika.",
      hint: "Gunakan WHERE major = 'Informatika'",
      starterQuery: "SELECT * FROM students WHERE major = 'Informatika';",
    },
  ],
};

describe("CaseStudyCard", () => {
  beforeEach(() => {
    pushMock.mockReset();
  });

  it("renders collapsed by default so editor remains above the fold", () => {
    render(<CaseStudyCard caseStudy={mockCaseStudy} />);

    expect(screen.getByText("Sistem Akademik Kampus")).toBeInTheDocument();
    const toggleBtn = screen.getByRole("button", {
      name: /Lihat Detail & Tantangan/i,
    });
    expect(toggleBtn).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByText("Tampilkan seluruh mahasiswa Informatika."),
    ).not.toBeInTheDocument();
  });

  it("expands on click and navigates with scroll: false when applying a challenge query", async () => {
    const user = userEvent.setup();
    render(<CaseStudyCard caseStudy={mockCaseStudy} />);

    await user.click(
      screen.getByRole("button", { name: /Lihat Detail & Tantangan/i }),
    );
    expect(
      screen.getByText("Tampilkan seluruh mahasiswa Informatika."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Kerjakan Soal/i }));
    expect(pushMock).toHaveBeenCalledWith(
      "/dashboard/playground?q=SELECT+*+FROM+students+WHERE+major+%3D+%27Informatika%27%3B",
      { scroll: false },
    );
  });
});
