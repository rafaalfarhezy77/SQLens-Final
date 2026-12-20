import re
from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.core.security import TrustedUser, require_role, require_trusted_user
from app.db.session import get_db
from app.schemas.materials import (
    MaterialAttachmentResponse,
    MaterialAttachmentUploadRequest,
    MaterialCreateRequest,
    MaterialListResponse,
    MaterialResponse,
    MaterialUpdateRequest,
)
from app.services.materials import MaterialService

router = APIRouter(prefix="/materials", tags=["materials"])
service = MaterialService()
DatabaseSession = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[TrustedUser, Depends(require_trusted_user)]
CurrentLecturer = Annotated[TrustedUser, Depends(require_role(["dosen"]))]


@router.get("", response_model=MaterialListResponse)
def list_materials(
    current_user: CurrentUser,
    session: DatabaseSession,
    classroom_id: str | None = Query(default=None, alias="classroomId"),
) -> MaterialListResponse:
    items = service.list_materials(
        session,
        include_drafts=(current_user.role == "dosen"),
        user_id=current_user.user_id,
        user_role=current_user.role,
        classroom_id=classroom_id,
    )
    return MaterialListResponse(items=[MaterialResponse.model_validate(item) for item in items])


@router.get("/{material_id}", response_model=MaterialResponse)
def get_material(material_id: str, current_user: CurrentUser, session: DatabaseSession) -> MaterialResponse:
    item = service.get_material(
        session,
        material_id=material_id,
        include_drafts=(current_user.role == "dosen"),
        user_id=current_user.user_id,
        user_role=current_user.role,
    )
    return MaterialResponse.model_validate(item)


@router.post("", response_model=MaterialResponse, status_code=status.HTTP_201_CREATED)
def create_material(
    payload: MaterialCreateRequest,
    current_user: CurrentLecturer,
    session: DatabaseSession,
) -> MaterialResponse:
    item = service.create_material(session, payload=payload, created_by=current_user.user_id)
    return MaterialResponse.model_validate(item)


@router.put("/{material_id}", response_model=MaterialResponse)
def update_material(
    material_id: str,
    payload: MaterialUpdateRequest,
    current_user: CurrentLecturer,
    session: DatabaseSession,
) -> MaterialResponse:
    item = service.update_material(
        session,
        material_id=material_id,
        payload=payload,
        user_id=current_user.user_id,
    )
    return MaterialResponse.model_validate(item)


@router.delete("/{material_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_material(
    material_id: str,
    current_user: CurrentLecturer,
    session: DatabaseSession,
) -> Response:
    service.delete_material(session, material_id=material_id, user_id=current_user.user_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/{material_id}/attachments",
    response_model=MaterialAttachmentResponse,
    status_code=status.HTTP_201_CREATED,
)
def upload_material_attachment(
    material_id: str,
    payload: MaterialAttachmentUploadRequest,
    current_user: CurrentLecturer,
    session: DatabaseSession,
) -> MaterialAttachmentResponse:
    attachment = service.add_attachment(
        session,
        material_id=material_id,
        payload=payload,
        user_id=current_user.user_id,
    )
    return MaterialAttachmentResponse.model_validate(attachment)


@router.delete(
    "/{material_id}/attachments/{attachment_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_material_attachment(
    material_id: str,
    attachment_id: str,
    current_user: CurrentLecturer,
    session: DatabaseSession,
) -> Response:
    service.delete_attachment(
        session,
        material_id=material_id,
        attachment_id=attachment_id,
        user_id=current_user.user_id,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/{material_id}/attachments/{attachment_id}/download")
def download_material_attachment(
    material_id: str,
    attachment_id: str,
    current_user: CurrentUser,
    session: DatabaseSession,
    inline: bool = Query(default=False),
) -> Response:
    attachment = service.get_attachment_for_download(
        session,
        material_id=material_id,
        attachment_id=attachment_id,
        include_drafts=(current_user.role == "dosen"),
        user_id=current_user.user_id,
        user_role=current_user.role,
    )
    disposition = "inline" if (inline and attachment.content_type == "application/pdf") else "attachment"
    safe_ascii_name = re.sub(r'[^\x20-\x7e]|["\\;]', "_", attachment.file_name) or "lampiran"
    return Response(
        content=attachment.data,
        media_type=attachment.content_type,
        headers={
            "Content-Disposition": f'{disposition}; filename="{safe_ascii_name}"',
            "X-Content-Type-Options": "nosniff",
        },
    )
