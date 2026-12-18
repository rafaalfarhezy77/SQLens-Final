from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.security import TrustedUser, require_trusted_user
from app.db.session import get_db
from app.schemas.learning_progress import (
    ModuleProgressListResponse,
    ModuleProgressResponse,
    ModuleProgressUpdateRequest,
)
from app.services.learning_progress import LearningProgressService

router = APIRouter(prefix="/learning/progress", tags=["learning-progress"])
service = LearningProgressService()
DatabaseSession = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[TrustedUser, Depends(require_trusted_user)]


@router.get("", response_model=ModuleProgressListResponse)
def list_my_learning_progress(
    current_user: CurrentUser,
    session: DatabaseSession,
) -> ModuleProgressListResponse:
    items = service.list_user_progress(session, user_id=current_user.user_id)
    return ModuleProgressListResponse(
        items=[ModuleProgressResponse.model_validate(item) for item in items]
    )


@router.put("/{module_id}", response_model=ModuleProgressResponse)
def upsert_my_module_progress(
    module_id: str,
    payload: ModuleProgressUpdateRequest,
    current_user: CurrentUser,
    session: DatabaseSession,
) -> ModuleProgressResponse:
    item = service.upsert_module_progress(
        session,
        user_id=current_user.user_id,
        module_id=module_id,
        status=payload.status,
        quiz_score=payload.quiz_score,
        quiz_total=payload.quiz_total,
    )
    return ModuleProgressResponse.model_validate(item)
