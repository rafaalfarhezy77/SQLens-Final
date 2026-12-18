import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: vi.fn(),
    push: vi.fn(),
  }),
}));

import { GuestSandboxClient } from "@/components/sandbox/guest-sandbox-client";
import type { DatasetTable } from "@/lib/api/contracts/datasets";

const sampleTables: DatasetTable[] = [
  {
    name: "students",
    columns: ["id", "name", "major"],
    rows: [{ id: 1, name: "Andi Pratama", major: "Informatika" }],
    relationship: "students.id adalah primary key.",
  },
];

describe("GuestSandboxClient", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders read-only dataset without upload DB and executes query on mount and submit", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        status: "success",
        query: "SELECT * FROM students;",
        executionTimeMs: 5.2,
        columns: ["id", "name", "major"],
        rows: [{ id: 1, name: "Andi Pratama", major: "Informatika" }],
        totalRows: 1,
        steps: [
          {
            stepNumber: 1,
            clause: "FROM students",
            title: "Baca tabel sumber",
            badge: "FROM",
            description: "Membaca students",
            explanation: "Membaca students",
            rowsBeforeCount: 0,
            rowsAfterCount: 1,
            rowEvaluations: [],
          },
          {
            stepNumber: 2,
            clause: "SELECT *",
            title: "Pilih kolom",
            badge: "SELECT",
            description: "Memilih kolom",
            explanation: "Memilih kolom",
            rowsBeforeCount: 1,
            rowsAfterCount: 1,
            rowEvaluations: [],
          },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <GuestSandboxClient
        initialQuery="SELECT * FROM students;"
        tables={sampleTables}
        presets={[{ label: "Semua Mahasiswa", query: "SELECT * FROM students;" }]}
      />,
    );

    expect(
      screen.queryByRole("button", { name: /Unggah Database Kustom/i }),
    ).not.toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("PACKET TRACER TOPOLOGY")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /Jalankan Query/i }));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
