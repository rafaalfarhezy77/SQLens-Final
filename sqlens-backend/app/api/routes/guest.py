import threading
import time
from collections import defaultdict, deque
from typing import Annotated

from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.core.errors import PublicApiError
from app.db.session import get_db
from app.schemas.common import ApiErrorResponse
from app.schemas.query_execution import (
    QueryExecutionErrorResponse,
    QueryExecutionRequest,
    QueryExecutionSuccessResponse,
)
from app.schemas.study_cases import StudyCaseDetail
from app.services.query_execution import QueryExecutionService
from app.services.study_cases import StudyCaseService

router = APIRouter(prefix="/guest", tags=["guest"])

DatabaseSession = Annotated[Session, Depends(get_db)]

GUEST_ALLOWED_TABLES = {"students", "scores", "courses", "mahasiswa", "nilai", "matakuliah"}
GUEST_RATE_LIMIT_MAX_REQUESTS = 40
GUEST_RATE_LIMIT_WINDOW_SECONDS = 60.0

execution_service = QueryExecutionService()
study_case_service = StudyCaseService()


class _GuestRateLimiter:
    def __init__(self, max_requests: int = GUEST_RATE_LIMIT_MAX_REQUESTS, window_seconds: float = GUEST_RATE_LIMIT_WINDOW_SECONDS) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._buckets: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def check(self, client_key: str) -> None:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        with self._lock:
            bucket = self._buckets[client_key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= self.max_requests:
                raise PublicApiError(
                    status_code=429,
                    code="RATE_LIMIT_EXCEEDED",
                    message="Terlalu banyak percobaan query dalam waktu singkat.",
                    hint="Tunggu beberapa detik lalu coba jalankan query kembali, atau daftar akun gratis untuk akses penuh.",
                )
            bucket.append(now)

    def reset(self) -> None:
        with self._lock:
            self._buckets.clear()


rate_limiter = _GuestRateLimiter()


def _resolve_client_key(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    if request.client and request.client.host:
        return request.client.host
    return "anonymous-guest"


@router.get("/study-case", response_model=StudyCaseDetail)
def get_guest_study_case(session: DatabaseSession) -> StudyCaseDetail:
    return study_case_service.get_study_case(session, "academic")


@router.post("/query-executions", response_model=QueryExecutionSuccessResponse | QueryExecutionErrorResponse)
def execute_guest_query(
    payload: QueryExecutionRequest,
    request: Request,
    session: DatabaseSession,
) -> QueryExecutionSuccessResponse | JSONResponse:
    try:
        rate_limiter.check(_resolve_client_key(request))
        columns, rows, execution_time_ms, stages = execution_service.execute(
            session,
            query=payload.query,
            user_id=None,
            shared_dataset_id=None,
            allowed_tables=GUEST_ALLOWED_TABLES,
        )
    except PublicApiError as error:
        response = QueryExecutionErrorResponse(
            status="error",
            error=ApiErrorResponse(**error.as_payload()),
        )
        return JSONResponse(
            status_code=error.status_code,
            content=response.model_dump(by_alias=True, exclude_none=True),
        )

    return QueryExecutionSuccessResponse(
        status="success",
        query=payload.query,
        execution_time_ms=execution_time_ms,
        columns=columns,
        rows=rows,
        total_rows=len(rows),
        steps=stages,
    )
