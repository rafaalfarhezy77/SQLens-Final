from datetime import datetime, timezone
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import PublicApiError
from app.models.module_progress import ModuleProgress

OFFICIAL_MODULE_IDS = ("MOD-01", "MOD-02", "MOD-03", "MOD-04", "MOD-05")


def _to_utc_iso(dt: datetime) -> str:
    """Serialize a naive or aware datetime as a UTC ISO-8601 string ending in Z."""
    utc_dt = dt.astimezone(timezone.utc) if dt.tzinfo is not None else dt.replace(tzinfo=timezone.utc)
    return utc_dt.isoformat().replace("+00:00", "Z")


def _serialize_progress(row: ModuleProgress) -> dict:
    return {
        "moduleId": row.module_id,
        "status": row.status,
        "quizScore": row.quiz_score,
        "quizTotal": row.quiz_total,
        "startedAt": _to_utc_iso(row.started_at),
        "completedAt": _to_utc_iso(row.completed_at) if row.completed_at else None,
        "updatedAt": _to_utc_iso(row.updated_at),
    }


class LearningProgressService:
    def list_user_progress(self, session: Session, user_id: str) -> list[dict]:
        rows = session.scalars(
            select(ModuleProgress)
            .where(ModuleProgress.user_id == user_id)
            .order_by(ModuleProgress.updated_at.desc())
        ).all()
        return [_serialize_progress(row) for row in rows]

    def upsert_module_progress(
        self,
        session: Session,
        *,
        user_id: str,
        module_id: str,
        status: str,
        quiz_score: int | None = None,
        quiz_total: int | None = None,
    ) -> dict:
        clean_module_id = module_id.strip()
        if not clean_module_id or len(clean_module_id) > 64:
            raise PublicApiError(
                status_code=400,
                code="INVALID_MODULE_ID",
                message="ID modul pembelajaran tidak valid.",
            )

        now_utc = datetime.now(timezone.utc)
        existing = session.scalar(
            select(ModuleProgress).where(
                ModuleProgress.user_id == user_id,
                ModuleProgress.module_id == clean_module_id,
            )
        )

        if existing is not None:
            # Non-downgrade rule: completed modules remain completed when revisited.
            if existing.status == "completed" and status == "in_progress":
                return _serialize_progress(existing)

            if status == "completed":
                existing.status = "completed"
                existing.completed_at = existing.completed_at or now_utc
                if quiz_score is not None:
                    existing.quiz_score = quiz_score
                if quiz_total is not None:
                    existing.quiz_total = quiz_total
            else:
                existing.status = status

            existing.updated_at = now_utc
            session.commit()
            session.refresh(existing)
            return _serialize_progress(existing)

        record = ModuleProgress(
            user_id=user_id,
            module_id=clean_module_id,
            status=status,
            quiz_score=quiz_score if status == "completed" else None,
            quiz_total=quiz_total if status == "completed" else None,
            started_at=now_utc,
            completed_at=now_utc if status == "completed" else None,
            updated_at=now_utc,
        )
        session.add(record)
        session.commit()
        session.refresh(record)
        return _serialize_progress(record)
