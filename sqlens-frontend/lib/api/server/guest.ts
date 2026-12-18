import "server-only";

import { apiErrorSchema } from "@/lib/api/contracts/api-error";
import type { DatasetTable } from "@/lib/api/contracts/datasets";
import {
  queryExecutionResponseSchema,
  type QueryExecutionRequest,
  type QueryExecutionResponse,
} from "@/lib/api/contracts/query-execution";
import {
  studyCaseDetailSchema,
  type StudyCaseDetail,
} from "@/lib/api/contracts/study-cases";
import { BffRequestError } from "@/lib/api/server/errors";

export const GUEST_DEFAULT_QUERY = `SELECT students.name, scores.score
FROM students
JOIN scores ON students.id = scores.student_id
WHERE scores.score >= 80;`;

export const GUEST_DEFAULT_PRESETS = [
  {
    label: "JOIN & WHERE Filter",
    query: GUEST_DEFAULT_QUERY,
  },
  {
    label: "Semua Mahasiswa",
    query: "SELECT id, name, major FROM students;",
  },
  {
    label: "Agregasi Jurusan",
    query:
      "SELECT major, COUNT(*) AS total FROM students GROUP BY major ORDER BY total DESC;",
  },
  {
    label: "Uji Miskonsepsi WHERE",
    query:
      "SELECT id, name AS nama_mhs, major FROM students WHERE nama_mhs = 'Andi Pratama';",
  },
];

export const FALLBACK_ACADEMIC_TABLES: DatasetTable[] = [
  {
    name: "students",
    columns: ["id", "name", "major"],
    rows: [
      { id: 1, name: "Andi Pratama", major: "Informatika" },
      { id: 2, name: "Budi Santoso", major: "Sistem Informasi" },
      { id: 3, name: "Citra Dewi", major: "Informatika" },
      { id: 4, name: "Dian Anggraini", major: "Teknik Komputer" },
    ],
    relationship: "students.id adalah primary key.",
  },
  {
    name: "scores",
    columns: ["id", "student_id", "course", "score", "grade"],
    rows: [
      { id: 101, student_id: 1, course: "Basis Data", score: 90, grade: "A" },
      { id: 102, student_id: 2, course: "Basis Data", score: 85, grade: "A" },
      { id: 103, student_id: 3, course: "Basis Data", score: 70, grade: "B" },
      { id: 104, student_id: 4, course: "Basis Data", score: 65, grade: "C" },
    ],
    relationship: "scores.student_id merujuk ke students.id.",
  },
  {
    name: "courses",
    columns: ["code", "title", "credits"],
    rows: [
      { code: "CS101", title: "Basis Data", credits: 3 },
      { code: "CS102", title: "Algoritma", credits: 4 },
      { code: "IS201", title: "Sistem Informasi Manajemen", credits: 3 },
      { code: "CE301", title: "Arsitektur Komputer", credits: 3 },
    ],
    relationship: "courses.code adalah katalog mata kuliah.",
  },
];

function getFastApiBaseUrl(): string {
  const baseUrl = process.env.SQLENS_FASTAPI_BASE_URL;
  if (!baseUrl) {
    throw new BffRequestError(503, {
      code: "BACKEND_CONFIGURATION_UNAVAILABLE",
      message: "Integrasi layanan SQLens belum dikonfigurasi.",
    });
  }
  return baseUrl.replace(/\/$/, "");
}

export async function getGuestAcademicStudyCase(): Promise<StudyCaseDetail | null> {
  let baseUrl: string;
  try {
    baseUrl = getFastApiBaseUrl();
  } catch {
    return null;
  }

  try {
    const response = await fetch(`${baseUrl}/v1/guest/study-case`, {
      method: "GET",
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) return null;
    const body = await response.json();
    const parsed = studyCaseDetailSchema.safeParse(body);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function executeGuestQuery(
  input: QueryExecutionRequest,
  clientIp?: string,
): Promise<{ payload: QueryExecutionResponse; status: number }> {
  const baseUrl = getFastApiBaseUrl();
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };
  if (clientIp) {
    headers["x-forwarded-for"] = clientIp;
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/v1/guest/query-executions`, {
      method: "POST",
      cache: "no-store",
      headers,
      body: JSON.stringify({ query: input.query }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new BffRequestError(503, {
      code: "BACKEND_UNAVAILABLE",
      message: "Layanan sandbox SQLens sedang tidak tersedia.",
      hint: "Tunggu beberapa saat lalu coba jalankan kembali query Anda.",
    });
  }

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    // handled below
  }

  const parsed = queryExecutionResponseSchema.safeParse(body);
  if (!parsed.success) {
    const publicError = apiErrorSchema.safeParse(body);
    if (publicError.success && response.status < 500) {
      throw new BffRequestError(response.status, publicError.data);
    }

    throw new BffRequestError(502, {
      code: "BACKEND_RESPONSE_INVALID",
      message: "Layanan backend SQLens mengirim respons yang tidak valid.",
    });
  }

  return { payload: parsed.data, status: response.status };
}
