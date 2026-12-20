from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.security import TrustedUser, require_role
from app.db.session import get_db
from app.schemas.lecturer import (
    StudentActivityListResponse,
    StudentActivityResponse,
    StudentProgressListResponse,
    StudentProgressResponse,
)
from app.services.lecturer import LecturerService

router = APIRouter(prefix="/lecturer", tags=["lecturer"])
service = LecturerService()
DatabaseSession = Annotated[Session, Depends(get_db)]
CurrentLecturer = Annotated[TrustedUser, Depends(require_role(["dosen"]))]


@router.get("/activities", response_model=StudentActivityListResponse)
def get_student_activities(
    current_user: CurrentLecturer,
    session: DatabaseSession,
    classroom_id: str | None = Query(default=None, alias="classroomId"),
) -> StudentActivityListResponse:
    items = service.get_student_activities(
        session,
        lecturer_id=current_user.user_id,
        classroom_id=classroom_id,
    )
    return StudentActivityListResponse(
        items=[StudentActivityResponse.model_validate(item) for item in items]
    )


@router.get("/progress", response_model=StudentProgressListResponse)
def get_student_progress(
    current_user: CurrentLecturer,
    session: DatabaseSession,
    classroom_id: str | None = Query(default=None, alias="classroomId"),
) -> StudentProgressListResponse:
    items = service.get_student_progress(
        session,
        lecturer_id=current_user.user_id,
        classroom_id=classroom_id,
    )
    return StudentProgressListResponse(
        items=[StudentProgressResponse.model_validate(item) for item in items]
    )
