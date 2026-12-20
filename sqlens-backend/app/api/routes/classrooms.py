from typing import Annotated

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.core.security import TrustedUser, require_role, require_trusted_user
from app.db.session import get_db
from app.schemas.classroom import (
    ClassroomCreateRequest,
    ClassroomDetailResponse,
    ClassroomListResponse,
    ClassroomUpdateRequest,
    JoinClassroomRequest,
)
from app.services.classroom import ClassroomService

router = APIRouter(prefix="/classrooms", tags=["classrooms"])
service = ClassroomService()

DatabaseSession = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[TrustedUser, Depends(require_trusted_user)]
CurrentLecturer = Annotated[TrustedUser, Depends(require_role(["dosen"]))]
CurrentStudent = Annotated[TrustedUser, Depends(require_role(["mahasiswa"]))]


@router.get("", response_model=ClassroomListResponse)
def list_classrooms(
    current_user: CurrentUser, session: DatabaseSession
) -> ClassroomListResponse:
    items = service.list_my_classrooms(
        session, user_id=current_user.user_id, role=current_user.role
    )
    return ClassroomListResponse(items=items)


@router.post("", response_model=ClassroomDetailResponse, status_code=status.HTTP_201_CREATED)
def create_classroom(
    payload: ClassroomCreateRequest,
    current_user: CurrentLecturer,
    session: DatabaseSession,
) -> ClassroomDetailResponse:
    return service.create_classroom(session, user_id=current_user.user_id, payload=payload)


@router.post("/join", response_model=ClassroomDetailResponse)
def join_classroom(
    payload: JoinClassroomRequest,
    current_user: CurrentStudent,
    session: DatabaseSession,
) -> ClassroomDetailResponse:
    return service.join_classroom(
        session, user_id=current_user.user_id, join_code=payload.join_code
    )


@router.get("/{classroom_id}", response_model=ClassroomDetailResponse)
def get_classroom(
    classroom_id: str,
    current_user: CurrentUser,
    session: DatabaseSession,
) -> ClassroomDetailResponse:
    return service.get_classroom_detail(
        session,
        classroom_id=classroom_id,
        user_id=current_user.user_id,
        role=current_user.role,
    )


@router.patch("/{classroom_id}", response_model=ClassroomDetailResponse)
def update_classroom(
    classroom_id: str,
    payload: ClassroomUpdateRequest,
    current_user: CurrentLecturer,
    session: DatabaseSession,
) -> ClassroomDetailResponse:
    return service.update_classroom(
        session,
        classroom_id=classroom_id,
        user_id=current_user.user_id,
        payload=payload,
    )


@router.delete("/{classroom_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_classroom(
    classroom_id: str,
    current_user: CurrentLecturer,
    session: DatabaseSession,
) -> Response:
    service.delete_classroom(
        session, classroom_id=classroom_id, user_id=current_user.user_id
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{classroom_id}/reset-code", response_model=ClassroomDetailResponse)
def reset_join_code(
    classroom_id: str,
    current_user: CurrentLecturer,
    session: DatabaseSession,
) -> ClassroomDetailResponse:
    return service.reset_join_code(
        session, classroom_id=classroom_id, user_id=current_user.user_id
    )


@router.delete("/{classroom_id}/leave", status_code=status.HTTP_204_NO_CONTENT)
def leave_classroom(
    classroom_id: str,
    current_user: CurrentStudent,
    session: DatabaseSession,
) -> Response:
    service.leave_classroom(
        session, classroom_id=classroom_id, user_id=current_user.user_id
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.delete("/{classroom_id}/members/{member_user_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_member(
    classroom_id: str,
    member_user_id: str,
    current_user: CurrentLecturer,
    session: DatabaseSession,
) -> Response:
    service.remove_member(
        session,
        classroom_id=classroom_id,
        member_user_id=member_user_id,
        owner_id=current_user.user_id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
