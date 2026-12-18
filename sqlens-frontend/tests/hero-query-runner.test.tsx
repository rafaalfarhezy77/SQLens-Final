import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { HeroQueryRunner } from "@/components/landing/hero-query-runner";

describe("HeroQueryRunner", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("allows editing SQL and runs real guest query execution", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        status: "success",
        query: "SELECT id, name FROM students;",
        executionTimeMs: 4.5,
        columns: ["id", "name"],
        rows: [
          { id: 1, name: "Andi Pratama" },
          { id: 2, name: "Budi Santoso" },
          { id: 3, name: "Citra Dewi" },
          { id: 4, name: "Dian Anggraini" },
        ],
        totalRows: 4,
        steps: [],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<HeroQueryRunner />);

    const editor = screen.getByLabelText(
      "Editor SQL Interaktif Hero",
    ) as HTMLTextAreaElement;
    await user.clear(editor);
    await user.type(editor, "SELECT id, name FROM students;");
    await user.click(screen.getByRole("button", { name: /RUN QUERY/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/guest/query-executions",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ query: "SELECT id, name FROM students;" }),
        }),
      );
    });

    expect(screen.getByText("4 ROWS RETURNED")).toBeInTheDocument();
    expect(screen.getByText("Citra Dewi")).toBeInTheDocument();
  });

  it("displays beginner-friendly error and hint when guest query fails", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({
        status: "error",
        error: {
          code: "QUERY_EXECUTION_FAILED",
          message: "Kolom 'nama_mhs' belum dikenal di klausa WHERE.",
          hint: "Gunakan kolom asli 'name' di WHERE.",
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<HeroQueryRunner />);
    await user.click(screen.getByRole("button", { name: /RUN QUERY/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/Kolom 'nama_mhs' belum dikenal di klausa WHERE/i),
      ).toBeInTheDocument();
    });
    expect(
      screen.getByText(/Gunakan kolom asli 'name' di WHERE/i),
    ).toBeInTheDocument();
  });
});
