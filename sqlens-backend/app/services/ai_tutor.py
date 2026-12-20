import json
import re
import urllib.error
import urllib.request
from typing import Any

from app.core.config import get_settings
from app.schemas.ai_tutor import AiTutorResponse

SYSTEM_PROMPT = (
    "Anda adalah SQLens Tutor, asisten belajar SQL yang ramah, ringkas, dan terstruktur. "
    "Anda TIDAK mengeksekusi SQL dan TIDAK menyatakan query valid tanpa hasil SQL engine. "
    "Gunakan Bahasa Indonesia yang jelas dan mudah dipindai (scannable) di layar HP. "
    "Kembalikan respon DALAM FORMAT JSON SAJA dengan 4 key: "
    "'explanation' (format TERSTRUKTUR menggunakan '\\n': "
    "baris 1 adalah 1 kalimat inti singkat; diikuti 2-3 baris poin '- ...' masing-masing maks 12 kata. "
    "WAJIB beri **tebal** pada kata/frasa kunci penting dan `backticks` pada klausa/keyword/kolom SQL), "
    "'hint' (1 kalimat pendek berisi tindakan praktis; boleh pakai **tebal** dan `backticks`), "
    "'sqlConcept' (judul konsep singkat 2-5 kata), dan "
    "'reasoning' (array berisi 2-3 langkah sangat singkat tanpa nomor di depannya, boleh pakai `backticks`)."
)

FALLBACK_SCENARIOS = [
    {
        "keywords": ["citra", "filter", "hilang", "kenapa", "tidak muncul"],
        "explanation": (
            "Baris hilang karena **tidak lolos syarat** di `WHERE`.\n"
            "- Hanya baris bernilai **`TRUE`** yang diteruskan.\n"
            "- Baris **`FALSE`** atau **`NULL`** langsung dibuang.\n"
            "- Evaluasi terjadi sebelum kolom dipilih di `SELECT`."
        ),
        "hint": "Cek lagi **operator pembanding** dan **nilai filter** pada `WHERE`.",
        "sqlConcept": "Filter Baris (WHERE)",
        "reasoning": [
            "Ambil data dari tabel sumber (`FROM` / `JOIN`).",
            "Uji kondisi `WHERE` pada setiap baris.",
            "Buang baris `FALSE`/`NULL`, sisakan baris `TRUE`.",
        ],
    },
    {
        "keywords": ["join", "inner", "left", "right", "gabung", "relasi"],
        "explanation": (
            "`JOIN` menggabungkan **dua tabel** lewat kunci yang cocok di `ON`.\n"
            "- `INNER JOIN`: hanya tampilkan baris yang **cocok di kedua tabel**.\n"
            "- `LEFT JOIN`: simpan semua baris tabel kiri meski tidak cocok.\n"
            "- Kunci yang dibandingkan biasanya **PK** dan **FK**."
        ),
        "hint": "Pastikan **primary key** dan **foreign key** di klausa `ON` sudah sesuai.",
        "sqlConcept": "Relasi Tabel (JOIN)",
        "reasoning": [
            "Baca tabel kiri dan tabel kanan.",
            "Cocokkan baris memakai syarat `ON`.",
            "Gabungkan kolom dari pasangan yang cocok.",
        ],
    },
    {
        "keywords": ["having", "group by", "agregat", "count", "sum", "avg"],
        "explanation": (
            "`WHERE` dan `HAVING` sama-sama menyaring, tapi **waktunya berbeda**:\n"
            "- `WHERE`: saring **baris mentah** sebelum `GROUP BY`.\n"
            "- `HAVING`: saring **hasil kelompok** setelah agregasi selesai.\n"
            "- Fungsi agregat seperti `COUNT()`, `SUM()`, `AVG()` hanya bisa di `HAVING`."
        ),
        "hint": "Pakai `WHERE` untuk **kolom biasa**, dan `HAVING` untuk **fungsi agregat**.",
        "sqlConcept": "WHERE vs HAVING",
        "reasoning": [
            "`WHERE` menyaring baris mentah lebih dulu.",
            "`GROUP BY` mengelompokkan baris dan hitung agregat.",
            "`HAVING` menyaring kelompok hasil agregasi.",
        ],
    },
    {
        "keywords": ["urutan", "order", "alur", "eksekusi", "processing"],
        "explanation": (
            "Urutan kerja SQL **bukan** dari `SELECT`, melainkan bertahap:\n"
            "- **Sumber data**: `FROM` → `JOIN`\n"
            "- **Penyaringan**: `WHERE` → `GROUP BY` → `HAVING`\n"
            "- **Hasil akhir**: `SELECT` → `ORDER BY` → `LIMIT`"
        ),
        "hint": "**Alias** dari `SELECT` belum bisa dipakai di `WHERE` karena `WHERE` jalan duluan.",
        "sqlConcept": "Logical Query Processing Order",
        "reasoning": [
            "`FROM` dan `JOIN` memuat tabel sumber.",
            "`WHERE`, `GROUP BY`, `HAVING` menyaring & mengelompokkan.",
            "`SELECT`, `ORDER BY`, `LIMIT` membentuk hasil akhir.",
        ],
    },
]


class AiTutorService:
    def ask(self, prompt: str, query: str | None = None, context: str | None = None) -> AiTutorResponse:
        settings = get_settings()

        if settings.openrouter_api_key:
            response = self._call_llm(settings, prompt, query, context)
            if response is not None:
                return response

        return self._get_fallback_response(prompt, query)

    def _call_llm(
        self, settings: Any, prompt: str, query: str | None, context: str | None
    ) -> AiTutorResponse | None:
        user_content = prompt
        if query:
            user_content = f"Query yang sedang dipelajari:\n```sql\n{query}\n```\n\nPertanyaan mahasiswa:\n{prompt}"
        if context:
            user_content += f"\n\nKonteks materi: {context}"

        request_body = {
            "model": settings.sqlens_ai_model,
            "response_format": {"type": "json_object"},
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user_content[:2000]},
            ],
        }

        endpoint = settings.sqlens_ai_base_url
        req = urllib.request.Request(
            endpoint,
            data=json.dumps(request_body).encode("utf-8"),
            headers={
                "Authorization": f"Bearer {settings.openrouter_api_key}",
                "Content-Type": "application/json",
                "User-Agent": "SQLens-Backend/1.0",
            },
            method="POST",
        )

        try:
            with urllib.request.urlopen(req, timeout=15) as response:
                res_body = json.loads(response.read().decode("utf-8"))
                choices = res_body.get("choices", [])
                if not choices:
                    return None
                content = choices[0].get("message", {}).get("content", "")
                clean_json = content.strip()
                if clean_json.startswith("```"):
                    clean_json = re.sub(r"^```(?:json)?\s*", "", clean_json, flags=re.IGNORECASE)
                    clean_json = re.sub(r"\s*```$", "", clean_json)
                parsed = json.loads(clean_json)

                return AiTutorResponse(
                    explanation=parsed.get("explanation", "Penjelasan konsep query."),
                    hint=parsed.get("hint", "Gunakan SQL Playground untuk menguji query."),
                    sqlConcept=parsed.get("sqlConcept") or parsed.get("sql_concept", "Konsep Dasar SQL"),
                    reasoning=parsed.get("reasoning", ["Langkah analisis alur data."]),
                )
        except Exception:
            return None

    def _match_scenario(self, text: str) -> dict[str, Any] | None:
        normalized = text.lower()
        best_scenario: dict[str, Any] | None = None
        best_score = 0

        for scenario in FALLBACK_SCENARIOS:
            score = sum(
                1
                for kw in scenario["keywords"]
                if re.search(rf"\b{re.escape(kw)}\b", normalized)
            )
            if score > best_score:
                best_score = score
                best_scenario = scenario

        return best_scenario

    def _get_fallback_response(self, prompt: str, query: str | None) -> AiTutorResponse:
        # Prioritize matching the student's actual question before inspecting query text.
        matched = self._match_scenario(prompt)
        if matched is None and query:
            matched = self._match_scenario(query)

        if matched is not None:
            return AiTutorResponse(
                explanation=matched["explanation"],
                hint=matched["hint"],
                sqlConcept=matched["sqlConcept"],
                reasoning=matched["reasoning"],
            )

        # Default Socratic fallback
        return AiTutorResponse(
            explanation=(
                "Database memproses query **secara bertahap**:\n"
                "- `FROM`: mengambil **tabel sumber**\n"
                "- `WHERE`: menyaring **baris data**\n"
                "- `SELECT`: memilih **kolom hasil**"
            ),
            hint="Jalankan query di tab **Editor**, lalu amati alurnya di **Visualisasi**.",
            sqlConcept="Alur Dasar SQL",
            reasoning=[
                "Database memeriksa sintaks SQL.",
                "Baris diproses bertahap sesuai klausa.",
                "Hasil akhir dikembalikan ke tabel output.",
            ],
        )
