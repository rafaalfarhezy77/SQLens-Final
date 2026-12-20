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

  it("validates, creates, edits via PUT, confirms delete, and calls BFF endpoints", async () => {
    const user = userEvent.setup();
    const createdMaterial: Material = {
      id: "11111111-1111-4111-8111-111111111111",
      title: "JOIN Dasar",
      topic: "SQL",
      difficulty: "Dasar",
      content: "Materi pembelajaran SQL yang dibuat dosen.",
      sampleSql: "SELECT * FROM students;",
      status: "draft",
      datasetType: null,
      datasetId: null,
      attachments: [],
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

    // 4. Delete requires inline confirmation before calling DELETE
    await user.click(screen.getByRole("button", { name: /hapus materi/i }));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await user.click(screen.getByRole("button", { name: /ya, hapus/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenNthCalledWith(
        3,
        `/api/learning-modules/${createdMaterial.id}`,
        expect.objectContaining({ method: "DELETE" }),
      );
    });
    expect(screen.queryByText("JOIN Lanjutan")).not.toBeInTheDocument();
  });

  it("supports Markdown template, preview mode, linked dataset SQL test, and PDF attachment upload", async () => {
    const user = userEvent.setup();
    const createdMaterial: Material = {
      id: "22222222-2222-4222-8222-222222222222",
      title: "Modul E-Commerce",
      topic: "JOIN",
      difficulty: "Menengah",
      content: "## Tujuan Pembelajaran\nLatihan JOIN.",
      sampleSql: "SELECT name FROM products;",
      status: "draft",
      datasetType: "study_case",
      datasetId: "ecommerce",
      attachments: [],
    };
    const uploadedAttachment = {
      id: "33333333-3333-4333-8333-333333333333",
      fileName: "slide.pdf",
      contentType: "application/pdf",
      fileSize: 1200,
      createdAt: "2026-12-20T05:00:00Z",
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            status: "success",
            query: "SELECT name FROM products;",
            executionTimeMs: 4.2,
            columns: ["name"],
            rows: [{ name: "Laptop Pro 14" }],
            totalRows: 1,
            steps: [],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(createdMaterial), {
          status: 201,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(uploadedAttachment), {
          status: 201,
          headers: { "Content-Type": "application/json" },
        }),
      );

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    render(
      <MaterialManager
        initialMaterials={[]}
        studyCases={[
          {
            id: "ecommerce",
            title: "E-Commerce & Retail",
            category: "Retail",
            difficulty: "Menengah",
            description: "Kasus toko online",
            tableNames: ["products"],
            sampleQueries: [],
            challengesCount: 0,
          },
        ]}
      />,
    );

    await user.type(screen.getByLabelText(/judul/i), "Modul E-Commerce");
    await user.click(screen.getByRole("button", { name: /template konsep/i }));

    // Toggle Markdown preview
    await user.click(screen.getByRole("tab", { name: /preview/i }));
    expect(
      screen.getByRole("heading", { name: /tujuan pembelajaran/i }),
    ).toBeInTheDocument();

    // Link dataset & test SQL
    await user.selectOptions(
      screen.getByLabelText(/dataset \/ studi kasus tertaut/i),
      "study_case:ecommerce",
    );
    const sqlInput = screen.getByLabelText(/contoh query sql/i);
    await user.clear(sqlInput);
    await user.type(sqlInput, "SELECT name FROM products;");
    await user.click(screen.getByRole("button", { name: /uji query sql/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenNthCalledWith(
        1,
        "/api/query-executions",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            query: "SELECT name FROM products;",
            studyCaseId: "ecommerce",
          }),
        }),
      );
    });
    expect(screen.getByText("Laptop Pro 14")).toBeInTheDocument();

    // Stage PDF attachment
    const pdfFile = new File(["%PDF-1.4\ntest"], "slide.pdf", {
      type: "application/pdf",
    });
    await user.upload(screen.getByLabelText(/lampiran file/i), pdfFile);
    expect(screen.getByText("slide.pdf")).toBeInTheDocument();

    // Submit creates material then uploads attachment
    await user.click(screen.getByRole("button", { name: /simpan materi/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenNthCalledWith(
        3,
        `/api/learning-modules/${createdMaterial.id}/attachments`,
        expect.objectContaining({ method: "POST" }),
      );
    });
    expect(screen.getByText("1 Lampiran")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      /1 lampiran berhasil disimpan/i,
    );
  });

  it("filters materials by search/status/difficulty and duplicates into draft form", async () => {
    const user = userEvent.setup();
    const materials: Material[] = [
      {
        id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        title: "Pengenalan SELECT",
        topic: "Query Dasar",
        difficulty: "Dasar",
        content: "Dasar SELECT.",
        sampleSql: "SELECT * FROM students;",
        status: "published",
      },
      {
        id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        title: "Subquery Kompleks",
        topic: "Subquery",
        difficulty: "Lanjut",
        content: "Subquery bertingkat.",
        sampleSql: "SELECT * FROM scores;",
        status: "draft",
      },
    ];

    render(<MaterialManager initialMaterials={materials} />);

    // Form starts collapsed when materials exist
    expect(screen.queryByLabelText(/judul/i)).not.toBeInTheDocument();

    // Filter by status
    await user.selectOptions(
      screen.getByLabelText(/filter status materi/i),
      "published",
    );
    expect(screen.getByText("Pengenalan SELECT")).toBeInTheDocument();
    expect(screen.queryByText("Subquery Kompleks")).not.toBeInTheDocument();

    // Reset filter and search
    await user.click(screen.getByRole("button", { name: /reset filter/i }));
    await user.type(screen.getByLabelText(/cari materi/i), "subquery");
    expect(screen.getByText("Subquery Kompleks")).toBeInTheDocument();
    expect(screen.queryByText("Pengenalan SELECT")).not.toBeInTheDocument();

    // Duplicate opens form with "(Salinan)"
    await user.click(screen.getByRole("button", { name: /duplikat/i }));
    expect(screen.getByLabelText(/judul/i)).toHaveValue(
      "Subquery Kompleks (Salinan)",
    );
  });
});
