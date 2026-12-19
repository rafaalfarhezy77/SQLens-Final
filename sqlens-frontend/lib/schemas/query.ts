import { z } from "zod";

const PROHIBITED_KEYWORDS = [
  "ALTER",
  "CALL",
  "COPY",
  "CREATE",
  "DELETE",
  "DO",
  "DROP",
  "GRANT",
  "INSERT",
  "MERGE",
  "REVOKE",
  "TRUNCATE",
  "UPDATE",
  "VACUUM",
] as const;

const PROHIBITED_KEYWORD_REGEX = new RegExp(
  `\\b(${PROHIBITED_KEYWORDS.join("|")})\\b`,
  "i",
);

export function hasProhibitedSqlKeyword(query: string): boolean {
  const withoutStringLiterals = query.replace(/'(?:''|[^'])*'/g, "''");
  return PROHIBITED_KEYWORD_REGEX.test(withoutStringLiterals);
}

export const queryInputSchema = z.object({
  query: z
    .string({ required_error: "Query SQL tidak boleh kosong" })
    .trim()
    .min(5, "Query SQL minimal 5 karakter")
    .max(500, "Query SQL maksimal 500 karakter untuk simulasi sandbox")
    .refine((val) => !hasProhibitedSqlKeyword(val), {
      message:
        "Operasi destruktif (CREATE, DROP, DELETE, TRUNCATE, ALTER, UPDATE, INSERT) tidak diizinkan dalam sandbox edukasi SQLens.",
    }),
  sharedDatasetId: z.string().optional(),
  studyCaseId: z.string().optional(),
});

export type QueryInput = z.infer<typeof queryInputSchema>;

export interface QueryExecutionResult {
  success: boolean;
  message?: string;
  error?: string;
  query: string;
  executionTimeMs: number;
  columns: string[];
  rows: Record<string, string | number>[];
  totalRows: number;
}
