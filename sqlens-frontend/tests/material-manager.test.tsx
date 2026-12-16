import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MaterialManager } from "@/components/lecturer/material-manager";
import type { Material } from "@/lib/api/contracts/lecturer";

const ORIGINAL_FETCH = globalThis.fetch;

describe("MaterialManager", () => {
  afterEach(() => {
    globalThis.fetch = ORIGINAL_FETCH;
    vi.restoreAllMocks();
  });

  it("validates, creates, edits via PUT, and deletes materials through BFF endpoints", async () => {
    const user = userEvent.setup();
    const createdMaterial: Material = {
      id: "11111111-1111-4111-8111-111111111111",
      title: "JOIN Dasar",
      topic: "SQL",
      difficulty: "Dasar",
      content: "Materi pembelajaran SQL yang dibuat dosen.",
      sampleSql: "SELECT * FROM students;",
      status: "draft",
    };
    const updatedMaterial: Material = {
      ...createdMaterial,
      title: "JOIN Lanjutan",
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify(createdMaterial), {
          status: 201,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(updatedMaterial), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    render(<MaterialManager initialMaterials={[]} />);

    // 1. Validation error
    await user.click(screen.getByRole("button", { name: /simpan materi/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/minimal 3/i);
    expect(fetchMock).not.toHaveBeenCalled();

    // 2. Create via POST
    await user.type(screen.getByLabelText(/judul/i), "JOIN Dasar");
    await user.click(screen.getByRole("button", { name: /simpan materi/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenNthCalledWith(
        1,
        "/api/learning-modules",
        expect.objectContaining({ method: "POST" }),
      );
    });
    expect(screen.getByRole("status")).toHaveTextContent(/disimpan/i);
    expect(screen.getByText("JOIN Dasar")).toBeInTheDocument();

    // 3. Edit via PUT (not POST)
    await user.click(screen.getByRole("button", { name: /edit materi/i }));
    const titleInput = screen.getByLabelText(/judul/i);
    await user.clear(titleInput);
    await user.type(titleInput, "JOIN Lanjutan");
    await user.click(screen.getByRole("button", { name: /simpan perubahan/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenNthCalledWith(
        2,
        `/api/learning-modules/${createdMaterial.id}`,
        expect.objectContaining({ method: "PUT" }),
      );
    });
    expect(screen.getByText("JOIN Lanjutan")).toBeInTheDocument();

    // 4. Delete via DELETE
    await user.click(screen.getByRole("button", { name: /hapus materi/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenNthCalledWith(
        3,
        `/api/learning-modules/${createdMaterial.id}`,
        expect.objectContaining({ method: "DELETE" }),
      );
    });
    expect(screen.queryByText("JOIN Lanjutan")).not.toBeInTheDocument();
  });
});
