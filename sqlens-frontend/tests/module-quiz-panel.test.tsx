import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const refreshMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: refreshMock,
  }),
}));

import { ModuleQuizPanel } from "@/components/learning/module-quiz-panel";
import type { LessonQuizQuestion } from "@/lib/data/learning";

const sampleQuiz: LessonQuizQuestion[] = [
  {
    id: "q1",
    question: "Tahap mana yang diproses lebih dulu oleh DBMS?",
    options: ["SELECT", "FROM", "ORDER BY", "LIMIT"],
    correctIndex: 1,
    explanation: "FROM membaca sumber tabel lebih dulu.",
  },
  {
    id: "q2",
    question: "Klausa apa untuk menyaring baris?",
    options: ["WHERE", "AS", "FROM", "DISTINCT"],
    correctIndex: 0,
    explanation: "WHERE menyaring baris berdasarkan kondisi boolean.",
  },
  {
    id: "q3",
    question: "Kata kunci untuk menghilangkan duplikasi?",
    options: ["UNIQUE", "ONLY", "DISTINCT", "GROUP"],
    correctIndex: 2,
    explanation: "SELECT DISTINCT menghilangkan baris duplikat.",
  },
];

describe("ModuleQuizPanel", () => {
  beforeEach(() => {
    refreshMock.mockReset();
    vi.restoreAllMocks();
  });

  it("marks module as in_progress on mount when initialStatus is not_started", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ status: "in_progress" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <ModuleQuizPanel
        moduleId="MOD-01"
        initialStatus="not_started"
        quiz={sampleQuiz}
      />,
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/learning-progress/MOD-01",
        expect.objectContaining({
          method: "PUT",
          body: JSON.stringify({ status: "in_progress" }),
        }),
      );
    });
  });

  it("shows retry feedback and does not complete module when score is below threshold", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ status: "in_progress" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <ModuleQuizPanel
        moduleId="MOD-01"
        initialStatus="in_progress"
        quiz={sampleQuiz}
      />,
    );

    // Answer all 3 wrong (0/3)
    await user.click(screen.getByRole("button", { name: /^A\.\s*SELECT$/ }));
    await user.click(screen.getByRole("button", { name: /^B\.\s*AS$/ }));
    await user.click(screen.getByRole("button", { name: /^A\.\s*UNIQUE$/ }));

    await user.click(
      screen.getByRole("button", { name: /Periksa Jawaban & Selesaikan Modul/i }),
    );

    expect(
      screen.getByText(/Skor Kamu 0\/3 — Belum Memenuhi Syarat/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Coba Ulang Kuis/i }),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("persists completed status when passing threshold is met", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ status: "completed", quizScore: 3, quizTotal: 3 }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <ModuleQuizPanel
        moduleId="MOD-01"
        initialStatus="in_progress"
        quiz={sampleQuiz}
        nextModuleHref="/dashboard/learning/filtering-where"
        nextModuleTitle="MOD-02"
      />,
    );

    // Answer all 3 correctly
    await user.click(screen.getByRole("button", { name: /^B\.\s*FROM$/ }));
    await user.click(screen.getByRole("button", { name: /^A\.\s*WHERE$/ }));
    await user.click(screen.getByRole("button", { name: /^C\.\s*DISTINCT$/ }));

    await user.click(
      screen.getByRole("button", { name: /Periksa Jawaban & Selesaikan Modul/i }),
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/learning-progress/MOD-01",
        expect.objectContaining({
          method: "PUT",
          body: JSON.stringify({
            status: "completed",
            quizScore: 3,
            quizTotal: 3,
          }),
        }),
      );
    });

    expect(screen.getByText(/Lulus! Skor Kamu 3\/3/i)).toBeInTheDocument();
    expect(refreshMock).toHaveBeenCalled();
  });
});
