import difflib
import re
import time
from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.exc import DBAPIError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import PublicApiError
from app.services.classroom import ClassroomService
from app.services.custom_dataset import CustomDatasetService
from app.services.educational_stages import build_educational_stages
from app.services.shared_dataset import SharedDatasetService

FORBIDDEN_KEYWORDS = {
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
}
FORBIDDEN_IDENTIFIERS = {
    "USERS",
    "QUERY_HISTORY",
    "LEARNING_MATERIALS",
    "MATERIAL_ATTACHMENTS",
    "MODULE_PROGRESS",
    "SHARED_DATASETS",
    "CLASSROOMS",
    "CLASSROOM_MEMBERS",
    "PG_CATALOG",
    "INFORMATION_SCHEMA",
    "PG_TABLES",
    "PG_CLASS",
    "PG_ROLES",
    "PG_USER",
    "PG_SHADOW",
    "PG_AUTHID",
    "PG_STAT_ACTIVITY",
    "PG_SETTINGS",
    "PG_NAMESPACE",
    "PG_PROC",
    "PG_READ_FILE",
    "PG_READ_BINARY_FILE",
    "PG_LS_DIR",
    "PG_SLEEP",
    "LO_IMPORT",
    "LO_EXPORT",
    "DBLINK",
    "CURRENT_SETTING",
}
RESTRICTED_SCHEMA_PATTERN = re.compile(
    r'(?<![a-zA-Z0-9_])"?(?:public|pg_catalog|information_schema|usr_[a-z0-9_]+|shared_[a-z0-9_]+)"?\s*\.',
    re.IGNORECASE,
)
SQL_TOKEN_PATTERN = re.compile(r"[A-Z_]+")
_STRING_LITERAL_RE = re.compile(r"'(?:''|[^'])*'")
_STARTS_WITH_SELECT_RE = re.compile(r"^SELECT\b", re.IGNORECASE)
_STARTS_WITH_WITH_RE = re.compile(r"^WITH\b", re.IGNORECASE)

_NON_SELECT_SQL_COMMANDS = {"EXPLAIN", "SHOW", "SET", "BEGIN", "COMMIT", "ROLLBACK", "VALUES", "TABLE", "DESCRIBE", "PRAGMA"}
_CLAUSE_TYPO_MAP = {
    "SELEC": "SELECT",
    "SELCT": "SELECT",
    "SLECT": "SELECT",
    "SLCT": "SELECT",
    "SEELCT": "SELECT",
    "WTH": "WITH",
    "WIHT": "WITH",
    "FORM": "FROM",
    "FRMO": "FROM",
    "FRM": "FROM",
    "WHER": "WHERE",
    "WHRE": "WHERE",
    "WEHRE": "WHERE",
    "WERE": "WHERE",
    "JION": "JOIN",
    "JOIM": "JOIN",
    "GROP": "GROUP",
    "GRUOP": "GROUP",
    "ODER": "ORDER",
    "ORDR": "ORDER",
    "HAVNG": "HAVING",
    "HAVIN": "HAVING",
    "LIMT": "LIMIT",
    "LIMTI": "LIMIT",
}
_EDUCATIONAL_TABLES = [
    "students",
    "scores",
    "courses",
    "categories",
    "products",
    "customers",
    "orders",
    "order_items",
    "members",
    "books",
    "borrowings",
    "fines",
]
_GUEST_TABLES = ["students", "scores", "courses"]
_MEMBER_ONLY_STUDY_TABLES = {
    "categories",
    "products",
    "customers",
    "orders",
    "order_items",
    "members",
    "books",
    "borrowings",
    "fines",
    "pelanggan",
    "kategori",
    "produk",
    "pesanan",
    "anggota_perpus",
    "buku",
    "peminjaman",
    "denda",
}
_CTE_NAME_RE = re.compile(r"\b(?:WITH|,)\s*([a-zA-Z_][a-zA-Z0-9_]*)\s+AS\s*\(", re.IGNORECASE)
_TABLE_REF_RE = re.compile(r"\b(?:FROM|JOIN)\s+([a-zA-Z_][a-zA-Z0-9_]*)", re.IGNORECASE)
_SELECT_FROM_RE = re.compile(r"\bSELECT\b(?:\s+DISTINCT\b)?\s+(?P<proj>.+?)\s+\bFROM\b", re.IGNORECASE | re.DOTALL)
_AS_ALIAS_RE = re.compile(r"^(.+?)\s+AS\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*$", re.IGNORECASE | re.DOTALL)


def _detect_clause_typos(unquoted_sql: str) -> list[tuple[str, str]]:
    found: list[tuple[str, str]] = []
    seen_wrong: set[str] = set()
    for token in re.findall(r"\b[A-Za-z_]+\b", unquoted_sql):
        upper = token.upper()
        if upper in seen_wrong:
            continue
        if upper in _CLAUSE_TYPO_MAP:
            seen_wrong.add(upper)
            found.append((token, _CLAUSE_TYPO_MAP[upper]))
    return found


def _detect_leading_keyword_typo(unquoted_sql: str) -> tuple[str, str] | None:
    match = re.match(r"^\s*([A-Za-z_]+)\b", unquoted_sql)
    if not match:
        return None
    raw_first = match.group(1)
    upper_first = raw_first.upper()
    if upper_first in {"SELECT", "WITH"} or upper_first in FORBIDDEN_KEYWORDS or upper_first in _NON_SELECT_SQL_COMMANDS:
        return None
    if upper_first in _CLAUSE_TYPO_MAP and _CLAUSE_TYPO_MAP[upper_first] in {"SELECT", "WITH"}:
        return raw_first, _CLAUSE_TYPO_MAP[upper_first]
    close = difflib.get_close_matches(upper_first, ["SELECT", "WITH"], n=1, cutoff=0.72)
    if close:
        return raw_first, close[0]
    return None


def _extract_select_aliases(query: str) -> dict[str, str]:
    unquoted = _STRING_LITERAL_RE.sub("''", query)
    match = _SELECT_FROM_RE.search(unquoted)
    if not match:
        return {}
    proj = match.group("proj")
    aliases: dict[str, str] = {}
    # Split projection on top-level commas only
    parts: list[str] = []
    depth = 0
    buf: list[str] = []
    for ch in proj:
        if ch == "(":
            depth += 1
        elif ch == ")" and depth > 0:
            depth -= 1
        if ch == "," and depth == 0:
            parts.append("".join(buf).strip())
            buf = []
        else:
            buf.append(ch)
    if buf:
        parts.append("".join(buf).strip())

    for part in parts:
        alias_match = _AS_ALIAS_RE.match(part)
        if alias_match:
            expr = alias_match.group(1).strip()
            alias = alias_match.group(2).strip().lower()
            aliases[alias] = expr
    return aliases


def _extract_referenced_tables(query: str) -> list[str]:
    unquoted = _STRING_LITERAL_RE.sub("''", query)
    cte_names = {m.group(1).lower() for m in _CTE_NAME_RE.finditer(unquoted)}
    refs: list[str] = []
    for match in _TABLE_REF_RE.finditer(unquoted):
        tbl = match.group(1).lower()
        if tbl not in cte_names and tbl not in refs:
            refs.append(tbl)
    return refs


def translate_dbapi_error(
    error: DBAPIError,
    *,
    query: str,
    available_tables: list[str],
) -> tuple[str, str]:
    orig = getattr(error, "orig", None)
    pgcode = getattr(orig, "pgcode", None) or getattr(orig, "sqlstate", None)
    diag = getattr(orig, "diag", None)
    primary = str(getattr(diag, "message_primary", None) or orig or "")
    lower_primary = primary.lower()
    unquoted_query = _STRING_LITERAL_RE.sub("''", query)

    # 1. Undefined column (42703) — includes SELECT alias in WHERE misconception check
    if pgcode == "42703" or ("column " in lower_primary and "does not exist" in lower_primary):
        col_match = re.search(r'column\s+(?:[a-zA-Z0-9_]+\.)?"?([a-zA-Z0-9_]+)"?\s+does not exist', primary, re.IGNORECASE)
        col_name = col_match.group(1) if col_match else None
        aliases = _extract_select_aliases(query)
        if col_name and col_name.lower() in aliases and re.search(r"\bWHERE\b", unquoted_query, re.IGNORECASE):
            orig_expr = aliases[col_name.lower()]
            return (
                f"Kolom '{col_name}' belum dikenal di klausa WHERE karena mesin database mengeksekusi WHERE terlebih dahulu sebelum SELECT membuat alias '{col_name}'.",
                f"Gunakan nama kolom aslinya ('{orig_expr}') di dalam klausa WHERE, bukan alias '{col_name}'. Urutan eksekusi SQL: FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT.",
            )
        if col_name:
            return (
                f"Kolom '{col_name}' tidak ditemukan pada tabel yang digunakan dalam query.",
                "Periksa kembali ejaan nama kolom pada panel Dataset Sandbox di samping editor (perhatikan huruf kecil dan underscore).",
            )
        return (
            "Salah satu nama kolom dalam query tidak ditemukan pada tabel sumber.",
            "Periksa daftar nama kolom pada panel Dataset Sandbox di samping editor.",
        )

    # 2. Undefined table (42P01)
    if pgcode == "42P01" or ("relation " in lower_primary and "does not exist" in lower_primary):
        tbl_match = re.search(r'relation\s+"?([^"]+)"?\s+does not exist', primary, re.IGNORECASE)
        tbl_name = tbl_match.group(1) if tbl_match else None
        tables_preview = ", ".join(available_tables[:6])
        if tbl_name:
            close = difflib.get_close_matches(tbl_name.lower(), available_tables, n=1, cutoff=0.5)
            if close:
                return (
                    f"Tabel '{tbl_name}' tidak ditemukan di sandbox.",
                    f"Apakah maksud Anda tabel '{close[0]}'? Tabel yang tersedia di sandbox: {tables_preview}.",
                )
            return (
                f"Tabel '{tbl_name}' tidak ditemukan di sandbox.",
                f"Tabel yang tersedia di sandbox ini: {tables_preview}.",
            )
        return (
            "Tabel yang diminta tidak ditemukan di sandbox.",
            f"Tabel yang tersedia di sandbox ini: {tables_preview}.",
        )

    # 3. Syntax error (42601)
    if pgcode == "42601" or "syntax error" in lower_primary:
        typos = _detect_clause_typos(unquoted_query)
        if typos:
            wrong, right = typos[0]
            return (
                f"Kesalahan sintaks SQL: kemungkinan typo pada '{wrong}' — apakah maksud Anda '{right}'?",
                f"Ubah '{wrong}' menjadi '{right}' lalu jalankan ulang query Anda.",
            )
        near_match = re.search(r'syntax error at or near\s+"([^"]+)"', primary, re.IGNORECASE)
        if near_match:
            near_tok = near_match.group(1)
            return (
                f"Kesalahan sintaks SQL di dekat '{near_tok}'.",
                "Periksa urutan klausa (SELECT ... FROM ... WHERE ...), tanda koma antar kolom, tanda kutip tunggal ('...') untuk teks, atau tanda kurung yang belum ditutup.",
            )
        return (
            "Kesalahan sintaks SQL pada query yang ditulis.",
            "Pastikan format dasar query benar: SELECT nama_kolom FROM nama_tabel WHERE kondisi;",
        )

    # 4. GROUP BY error (42803)
    if pgcode == "42803" or "must appear in the group by" in lower_primary:
        return (
            "Kolom pada klausa SELECT tidak sesuai dengan aturan GROUP BY.",
            "Setiap kolom biasa di SELECT yang bukan fungsi agregat (COUNT, AVG, SUM, MIN, MAX) wajib dicantumkan juga di klausa GROUP BY.",
        )

    # 5. Ambiguous column (42702)
    if pgcode == "42702" or "is ambiguous" in lower_primary:
        amb_match = re.search(r'column reference\s+"([^"]+)"\s+is ambiguous', primary, re.IGNORECASE)
        col_name = amb_match.group(1) if amb_match else "tersebut"
        return (
            f"Nama kolom '{col_name}' bersifat ambigu karena muncul di lebih dari satu tabel yang digabungkan (JOIN).",
            f"Tambahkan prefix nama atau alias tabel di depan kolom, misalnya students.{col_name} atau scores.{col_name}.",
        )

    # 6. Type / operator mismatch (22P02 / 42883)
    if pgcode in {"22P02", "42883"} or "invalid input syntax" in lower_primary or "operator does not exist" in lower_primary:
        return (
            "Tipe data atau operator dalam kondisi query tidak cocok (misalnya membandingkan angka dengan teks).",
            "Gunakan angka tanpa tanda kutip untuk kolom numerik (contoh: score >= 80) dan tanda kutip tunggal ('...') untuk teks (contoh: major = 'Informatika').",
        )

    # 7. Statement timeout (57014)
    if pgcode == "57014" or "statement timeout" in lower_primary or "canceling statement" in lower_primary:
        return (
            "Waktu eksekusi query melebihi batas maksimum sandbox edukasi.",
            "Sederhanakan query atau tambahkan klausa LIMIT agar jumlah baris yang diproses lebih kecil.",
        )

    return (
        "Query tidak dapat dieksekusi pada sandbox edukasi karena kesalahan sintaks atau referensi tabel/kolom.",
        "Periksa kembali nama tabel, nama kolom, dan urutan klausa SQL Anda, atau tanyakan langsung ke AI Tutor.",
    )


def validate_read_only_query(query: str) -> str:
    normalized = query.strip()
    without_trailing_semicolon = normalized[:-1].rstrip() if normalized.endswith(";") else normalized

    if not without_trailing_semicolon:
        raise PublicApiError(
            status_code=400,
            code="INVALID_QUERY",
            message="Query SQL tidak boleh kosong.",
            hint="Tulis query SELECT terlebih dahulu, misalnya: SELECT * FROM students;",
        )
    if ";" in without_trailing_semicolon:
        raise PublicApiError(
            status_code=400,
            code="MULTIPLE_STATEMENTS_FORBIDDEN",
            message="Hanya satu statement SELECT yang diizinkan.",
            hint="Jalankan satu perintah SELECT saja dalam satu waktu tanpa memisahkan beberapa query dengan titik koma (;).",
        )
    if "--" in without_trailing_semicolon or "/*" in without_trailing_semicolon:
        raise PublicApiError(
            status_code=400,
            code="SQL_COMMENTS_FORBIDDEN",
            message="Komentar SQL tidak diizinkan dalam sandbox edukasi.",
            hint="Hapus tanda komentar '--' atau '/* ... */' dari query Anda.",
        )

    unquoted = _STRING_LITERAL_RE.sub("''", without_trailing_semicolon)
    tokens = set(SQL_TOKEN_PATTERN.findall(unquoted.upper()))
    forbidden = sorted(tokens & FORBIDDEN_KEYWORDS)
    if forbidden:
        raise PublicApiError(
            status_code=400,
            code="READ_ONLY_POLICY_VIOLATION",
            message="Operasi perubahan database tidak diizinkan dalam sandbox edukasi.",
            hint=f"Kata kunci {', '.join(forbidden)} bersifat mengubah data/skema. Sandbox hanya mendukung query pembacaan data (SELECT atau WITH ... SELECT).",
        )
    if (tokens & FORBIDDEN_IDENTIFIERS) or RESTRICTED_SCHEMA_PATTERN.search(unquoted):
        raise PublicApiError(
            status_code=400,
            code="RESTRICTED_SCHEMA_OR_TABLE",
            message="Akses ke tabel sistem atau schema lain tidak diizinkan dalam sandbox edukasi.",
            hint="Gunakan hanya tabel studi kasus yang tersedia pada panel Dataset Sandbox di samping editor.",
        )

    leading_typo = _detect_leading_keyword_typo(unquoted)
    if leading_typo is not None:
        wrong_first, right_first = leading_typo
        all_typos = _detect_clause_typos(unquoted)
        extra_typos = [(w, r) for w, r in all_typos if w.upper() != wrong_first.upper()]
        if extra_typos:
            extra_desc = " dan ".join(f"'{w}' (maksud Anda '{r}'?)" for w, r in extra_typos[:2])
            msg = f"Kemungkinan salah ketik (typo) pada kata kunci '{wrong_first}' (maksud Anda '{right_first}'?) dan {extra_desc}."
        else:
            msg = f"Kemungkinan salah ketik (typo) pada kata kunci '{wrong_first}' — apakah maksud Anda '{right_first}'?"
        raise PublicApiError(
            status_code=400,
            code="SELECT_ONLY_POLICY",
            message=msg,
            hint=f"Perbaiki penulisan kata kunci awal menjadi {right_first}, misalnya: SELECT * FROM students;",
        )

    is_select = _STARTS_WITH_SELECT_RE.match(without_trailing_semicolon) is not None
    is_cte_select = (
        _STARTS_WITH_WITH_RE.match(without_trailing_semicolon) is not None
        and "SELECT" in tokens
    )
    if not (is_select or is_cte_select):
        raise PublicApiError(
            status_code=400,
            code="SELECT_ONLY_POLICY",
            message="Sandbox saat ini hanya menerima satu statement SELECT atau WITH ... SELECT.",
            hint="Awali query Anda dengan SELECT ... FROM ... atau WITH ... SELECT ...",
        )

    return without_trailing_semicolon


def _json_value(value: object) -> str | int | float | bool | None:
    if value is None or isinstance(value, (str, int, float, bool)):
        return value
    if isinstance(value, Decimal):
        return float(value)
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    if isinstance(value, UUID):
        return str(value)
    return str(value)


class QueryExecutionService:
    def __init__(
        self,
        custom_dataset_service: CustomDatasetService | None = None,
        shared_dataset_service: SharedDatasetService | None = None,
        classroom_service: ClassroomService | None = None,
    ) -> None:
        self.custom_dataset_service = custom_dataset_service or CustomDatasetService()
        self.shared_dataset_service = shared_dataset_service or SharedDatasetService()
        self.classroom_service = classroom_service or ClassroomService()

    def execute(
        self,
        session: Session,
        *,
        query: str,
        user_id: str | None = None,
        user_role: str | None = None,
        shared_dataset_id: str | None = None,
        study_case_id: str | None = None,
        allowed_tables: set[str] | None = None,
    ) -> tuple[list[str], list[dict[str, str | int | float | bool | None]], float, list[dict[str, object]]]:
        safe_query = validate_read_only_query(query)
        if allowed_tables is not None:
            available_tables = _GUEST_TABLES
        elif study_case_id:
            from app.services.study_cases import STUDY_CASES_CATALOG

            active_case = STUDY_CASES_CATALOG.get(study_case_id.lower().strip())
            available_tables = active_case["table_names"] if active_case else _EDUCATIONAL_TABLES
        else:
            available_tables = _EDUCATIONAL_TABLES

        if allowed_tables is not None:
            for ref_tbl in _extract_referenced_tables(safe_query):
                if ref_tbl not in allowed_tables and ref_tbl in _MEMBER_ONLY_STUDY_TABLES:
                    raise PublicApiError(
                        status_code=400,
                        code="GUEST_TABLE_RESTRICTED",
                        message=f"Tabel '{ref_tbl}' hanya tersedia pada mode akun terdaftar.",
                        hint="Pada Guest Sandbox, tabel yang tersedia adalah: students, scores, courses. Daftar gratis untuk membuka studi kasus E-Commerce & Perpustakaan.",
                    )

        started_at = time.perf_counter()

        try:
            # PostgreSQL enforces read-only execution independently of the lexical
            # policy above. Committing this transaction cannot persist SELECT data.
            with session.begin():
                session.execute(text("SET TRANSACTION READ ONLY"))
                timeout_ms = get_settings().sql_statement_timeout_ms
                session.execute(text(f"SET LOCAL statement_timeout = '{timeout_ms}ms'"))

                search_schemas: list[str] = []
                if shared_dataset_id:
                    shared_record = self.shared_dataset_service.get_shared_dataset_record(
                        session, shared_dataset_id
                    )
                    if not shared_record:
                        raise PublicApiError(
                            status_code=404,
                            code="SHARED_DATASET_NOT_FOUND",
                            message=f"Dataset bersama dengan ID '{shared_dataset_id}' tidak ditemukan.",
                        )
                    if shared_record.classroom_id is not None and user_id is not None:
                        effective_role = user_role or "mahasiswa"
                        self.classroom_service.assert_classroom_access(
                            session,
                            classroom_id=shared_record.classroom_id,
                            user_id=user_id,
                            role=effective_role,
                        )
                    search_schemas.append(f'"{shared_record.schema_name}"')
                if user_id and self.custom_dataset_service.user_schema_exists(session, user_id):
                    schema = self.custom_dataset_service.get_user_schema_name(user_id)
                    search_schemas.append(f'"{schema}"')
                search_schemas.append("public")

                session.execute(text(f"SET LOCAL search_path = {', '.join(search_schemas)}"))
                result = session.execute(text(safe_query))
                columns = list(result.keys())
                rows = [
                    {column: _json_value(value) for column, value in row.items()}
                    for row in result.mappings()
                ]
                stages = build_educational_stages(session, query=safe_query, final_rows=rows)
        except PublicApiError:
            raise
        except DBAPIError as error:
            msg, hint = translate_dbapi_error(
                error,
                query=safe_query,
                available_tables=available_tables,
            )
            raise PublicApiError(
                status_code=400,
                code="QUERY_EXECUTION_FAILED",
                message=msg,
                hint=hint,
            ) from error
        except SQLAlchemyError as error:
            raise PublicApiError(
                status_code=503,
                code="DATABASE_UNAVAILABLE",
                message="Layanan database saat ini tidak tersedia.",
            ) from error

        execution_time_ms = round((time.perf_counter() - started_at) * 1000, 2)
        return columns, rows, execution_time_ms, stages
