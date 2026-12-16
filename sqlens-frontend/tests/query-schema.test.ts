import { describe, expect, it } from "vitest";

import { registerSchema } from "@/lib/schemas/auth";
import { queryInputSchema } from "@/lib/schemas/query";

describe("queryInputSchema", () => {
  it("accepts a read-only SELECT query and normalizes its surrounding whitespace", () => {
    const result = queryInputSchema.safeParse({ query: "  SELECT * FROM students;  " });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.query).toBe("SELECT * FROM students;");
    }
  });

  it("rejects destructive SQL commands", () => {
    const result = queryInputSchema.safeParse({ query: "DROP TABLE students;" });

    expect(result.success).toBe(false);
  });

  it("allows column names or string literals containing keyword substrings", () => {
    const result = queryInputSchema.safeParse({
      query: "SELECT updated_at, created_by FROM orders WHERE name = 'Grant';",
    });

    expect(result.success).toBe(true);
  });

  it("accepts read-only WITH CTE queries and rejects CREATE or UPDATE", () => {
    const cteResult = queryInputSchema.safeParse({
      query:
        "WITH HighScores AS (SELECT * FROM scores WHERE score >= 85) SELECT * FROM HighScores;",
    });
    expect(cteResult.success).toBe(true);

    expect(
      queryInputSchema.safeParse({ query: "CREATE TABLE evil (id INT);" })
        .success,
    ).toBe(false);
    expect(
      queryInputSchema.safeParse({
        query: "UPDATE students SET name = 'x';",
      }).success,
    ).toBe(false);
  });
});

describe("registerSchema", () => {
  it("reports a mismatched password confirmation", () => {
    const result = registerSchema.safeParse({
      name: "Budi Santoso",
      email: "budi@student.example",
      password: "password123",
      confirmPassword: "different-password",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.confirmPassword).toContain(
        "Konfirmasi kata sandi tidak cocok dengan kata sandi",
      );
    }
  });
});
