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
    "SHARED_DATASETS",
    "IOT_READINGS",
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


def validate_read_only_query(query: str) -> str:
    normalized = query.strip()
    without_trailing_semicolon = normalized[:-1].rstrip() if normalized.endswith(";") else normalized

    if not without_trailing_semicolon:
        raise PublicApiError(
            status_code=400,
            code="INVALID_QUERY",
            message="Query SQL tidak boleh kosong.",
        )
    if ";" in without_trailing_semicolon:
        raise PublicApiError(
            status_code=400,
            code="MULTIPLE_STATEMENTS_FORBIDDEN",
            message="Hanya satu statement SELECT yang diizinkan.",
        )
    if "--" in without_trailing_semicolon or "/*" in without_trailing_semicolon:
        raise PublicApiError(
            status_code=400,
            code="SQL_COMMENTS_FORBIDDEN",
            message="Komentar SQL tidak diizinkan dalam sandbox edukasi.",
        )

    unquoted = _STRING_LITERAL_RE.sub("''", without_trailing_semicolon)
    tokens = set(SQL_TOKEN_PATTERN.findall(unquoted.upper()))
    forbidden = sorted(tokens & FORBIDDEN_KEYWORDS)
    if forbidden:
        raise PublicApiError(
            status_code=400,
            code="READ_ONLY_POLICY_VIOLATION",
            message="Operasi perubahan database tidak diizinkan dalam sandbox edukasi.",
        )
    if (tokens & FORBIDDEN_IDENTIFIERS) or RESTRICTED_SCHEMA_PATTERN.search(unquoted):
        raise PublicApiError(
            status_code=400,
            code="RESTRICTED_SCHEMA_OR_TABLE",
            message="Akses ke tabel sistem atau schema lain tidak diizinkan dalam sandbox edukasi.",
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
    ) -> None:
        self.custom_dataset_service = custom_dataset_service or CustomDatasetService()
        self.shared_dataset_service = shared_dataset_service or SharedDatasetService()

    def execute(
        self,
        session: Session,
        *,
        query: str,
        user_id: str | None = None,
        shared_dataset_id: str | None = None,
    ) -> tuple[list[str], list[dict[str, str | int | float | bool | None]], float, list[dict[str, object]]]:
        safe_query = validate_read_only_query(query)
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
                    shared_schema = self.shared_dataset_service.get_schema_for_shared_dataset(
                        session, shared_dataset_id
                    )
                    if not shared_schema:
                        raise PublicApiError(
                            status_code=404,
                            code="SHARED_DATASET_NOT_FOUND",
                            message=f"Dataset bersama dengan ID '{shared_dataset_id}' tidak ditemukan.",
                        )
                    search_schemas.append(f'"{shared_schema}"')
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
            raise PublicApiError(
                status_code=400,
                code="QUERY_EXECUTION_FAILED",
                message="Query tidak dapat dieksekusi pada sandbox edukasi.",
            ) from error
        except SQLAlchemyError as error:
            raise PublicApiError(
                status_code=503,
                code="DATABASE_UNAVAILABLE",
                message="Layanan database saat ini tidak tersedia.",
            ) from error

        execution_time_ms = round((time.perf_counter() - started_at) * 1000, 2)
        return columns, rows, execution_time_ms, stages
