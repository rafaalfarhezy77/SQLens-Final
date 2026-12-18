import { describe, expect, it } from "vitest";

import { queryHistoryListResponseSchema } from "@/lib/api/contracts/query-history";
import { apiQueryKeys } from "@/lib/api/query-keys";
import { BffRequestError, toSafeBffError } from "@/lib/api/server/errors";

describe("query history transport contract", () => {
  it("accepts a valid server response", () => {
    const result = queryHistoryListResponseSchema.safeParse({
      items: [
        {
          id: "history-1",
          query: "SELECT * FROM students;",
          status: "success",
          executedAt: "2026-09-18T09:30:00+07:00",
          executionTimeMs: 12,
          rowCount: 3,
        },
      ],
    });

    expect(result.success).toBe(true);
  });

  it("accepts error history items with null or omitted execution metrics", () => {
    const result = queryHistoryListResponseSchema.safeParse({
      items: [
        {
          id: "history-err-1",
          query: "SELECT * FROM unknown_table;",
          status: "error",
          executedAt: "2026-09-18T09:35:00Z",
          executionTimeMs: null,
          rowCount: null,
        },
        {
          id: "history-err-2",
          query: "DELETE FROM students;",
          status: "error",
          executedAt: "2026-09-18T09:36:00Z",
        },
      ],
    });

    expect(result.success).toBe(true);
  });

  it("rejects an invalid external history payload", () => {
    const result = queryHistoryListResponseSchema.safeParse({
      items: [{ id: "history-1", query: "SELECT 1", status: "unknown" }],
    });

    expect(result.success).toBe(false);
  });
});

describe("BFF error normalization", () => {
  it("keeps a public BFF error intact and safely normalizes unknown errors", () => {
    const original = new BffRequestError(503, {
      code: "UPSTREAM_UNAVAILABLE",
      message: "Layanan tidak tersedia.",
    });

    expect(toSafeBffError(original)).toBe(original);

    const normalized = toSafeBffError(new Error("private driver failure"));
    expect(normalized.status).toBe(500);
    expect(normalized.payload).toEqual({
      code: "BFF_INTERNAL_ERROR",
      message: "Layanan SQLens tidak dapat memproses permintaan saat ini.",
    });
  });
});

describe("API query keys", () => {
  it("uses a stable hierarchical key for query history", () => {
    expect(apiQueryKeys.queryHistory.all()).toEqual(["sqlens", "query-history"]);
    expect(apiQueryKeys.queryHistory.list()).toEqual(["sqlens", "query-history", "list"]);
  });
});

describe("authenticated user contract", () => {
  it("accepts login response with dual JWT auth payload", async () => {
    const { authenticatedUserSchema } = await import("@/lib/api/contracts/auth");
    const result = authenticatedUserSchema.safeParse({
      id: "usr-123",
      name: "student-user",
      email: "student@example.com",
      role: "mahasiswa",
      accessToken: "mock.jwt.token",
      tokenType: "bearer",
    });

    expect(result.success).toBe(true);
  });
});

describe("dataset table contract", () => {
  it("accepts null or omitted relationship field", async () => {
    const { datasetTableSchema } = await import("@/lib/api/contracts/datasets");
    const withNull = datasetTableSchema.safeParse({
      name: "products",
      columns: ["id", "name"],
      rows: [{ id: 1, name: "Laptop" }],
      relationship: null,
    });
    const withoutRel = datasetTableSchema.safeParse({
      name: "products",
      columns: ["id", "name"],
      rows: [{ id: 1, name: "Laptop" }],
    });

    expect(withNull.success).toBe(true);
    expect(withoutRel.success).toBe(true);
  });
});

describe("api error contract", () => {
  it("accepts optional beginner hint alongside message", async () => {
    const { apiErrorSchema } = await import("@/lib/api/contracts/api-error");
    const parsed = apiErrorSchema.safeParse({
      code: "QUERY_EXECUTION_FAILED",
      message: "Kolom 'nama_mhs' belum dikenal di WHERE.",
      hint: "Gunakan nama kolom asli 'name' di WHERE.",
    });
    expect(parsed.success).toBe(true);
  });
});
