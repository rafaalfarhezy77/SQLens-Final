import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import { QueryResult } from "@/components/playground/query-result";

describe("QueryResult error card", () => {
  it("renders error message, hint box, and AI Tutor quick link for authenticated users", () => {
    render(
      <QueryResult
        error="Kolom 'nama_mhs' belum dikenal di klausa WHERE."
        errorHint="Gunakan nama kolom aslinya ('name') di dalam klausa WHERE."
        query="SELECT name AS nama_mhs FROM students WHERE nama_mhs = 'Andi';"
      />,
    );

    expect(
      screen.getByText(/Kolom 'nama_mhs' belum dikenal di klausa WHERE/i),
    ).toBeInTheDocument();
    expect(screen.getByTestId("query-error-hint")).toHaveTextContent(
      "Gunakan nama kolom aslinya ('name') di dalam klausa WHERE.",
    );

    const tutorLink = screen.getByRole("link", {
      name: /Tanyakan Error Ini ke AI Tutor/i,
    });
    expect(tutorLink).toHaveAttribute(
      "href",
      expect.stringContaining("/dashboard/ai-tutor?q="),
    );
  });

  it("renders register/login CTA instead of protected AI Tutor link in guest mode", () => {
    render(
      <QueryResult
        error="Tabel 'tabel_ngawur' tidak ditemukan."
        errorHint="Tabel yang tersedia: students, scores, courses."
        query="SELECT * FROM tabel_ngawur;"
        isGuest={true}
      />,
    );

    expect(
      screen.getByRole("link", { name: /Daftar \/ Login untuk Tanya AI Tutor/i }),
    ).toHaveAttribute("href", "/register");
    expect(
      screen.queryByRole("link", { name: /Tanyakan Error Ini ke AI Tutor/i }),
    ).not.toBeInTheDocument();
  });
});
