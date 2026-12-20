import base64
import binascii
import re
from pathlib import Path

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.core.errors import PublicApiError
from app.models.material import LearningMaterial, MaterialAttachment
from app.schemas.materials import (
    MaterialAttachmentUploadRequest,
    MaterialCreateRequest,
    MaterialUpdateRequest,
)
from app.services.classroom import ClassroomService

MAX_ATTACHMENTS_PER_MATERIAL = 3
MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024  # 10 MB

ALLOWED_ATTACHMENT_MIME_BY_EXT: dict[str, str] = {
    ".pdf": "application/pdf",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
}


def sanitize_attachment_filename(raw_name: str) -> tuple[str, str]:
    # Strip directory traversal across both POSIX and Windows separators
    normalized = raw_name.replace("\\", "/")
    base_name = Path(normalized).name
    cleaned = re.sub(r'[\x00-\x1f\x7f"<>|:*?]', "_", base_name).strip()
    if not cleaned:
        raise PublicApiError(
            status_code=400,
            code="INVALID_ATTACHMENT",
            message="Nama file lampiran tidak valid.",
        )

    ext = Path(cleaned).suffix.lower()
    canonical_mime = ALLOWED_ATTACHMENT_MIME_BY_EXT.get(ext)
    if not canonical_mime:
        raise PublicApiError(
            status_code=400,
            code="INVALID_ATTACHMENT_TYPE",
            message="Format lampiran tidak didukung. Gunakan file PDF, DOCX, atau PPTX.",
        )

    if len(cleaned) > 255:
        stem = cleaned[: 255 - len(ext)]
        cleaned = f"{stem}{ext}"

    return cleaned, canonical_mime


def decode_and_validate_attachment(raw_name: str, data_base64: str) -> tuple[str, str, bytes]:
    file_name, canonical_mime = sanitize_attachment_filename(raw_name)
    ext = Path(file_name).suffix.lower()

    compact_b64 = re.sub(r"\s+", "", data_base64)
    try:
        raw_bytes = base64.b64decode(compact_b64, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise PublicApiError(
            status_code=400,
            code="INVALID_ATTACHMENT",
            message="Konten file lampiran tidak valid (gagal decode base64).",
        ) from exc

    if len(raw_bytes) == 0:
        raise PublicApiError(
            status_code=400,
            code="INVALID_ATTACHMENT",
            message="File lampiran kosong.",
        )

    if len(raw_bytes) > MAX_ATTACHMENT_BYTES:
        raise PublicApiError(
            status_code=413,
            code="ATTACHMENT_TOO_LARGE",
            message="Ukuran file lampiran melebihi batas maksimal 10 MB.",
        )

    if ext == ".pdf" and not raw_bytes.startswith(b"%PDF-"):
        raise PublicApiError(
            status_code=400,
            code="INVALID_ATTACHMENT_TYPE",
            message="File tidak sesuai dengan format PDF yang valid.",
        )
    if ext in {".docx", ".pptx"} and not raw_bytes.startswith(b"PK\x03\x04"):
        raise PublicApiError(
            status_code=400,
            code="INVALID_ATTACHMENT_TYPE",
            message=f"File tidak sesuai dengan format {ext.upper().lstrip('.')} yang valid.",
        )

    return file_name, canonical_mime, raw_bytes


def _material_load_options():
    return selectinload(LearningMaterial.attachments).defer(MaterialAttachment.data)


class MaterialService:
    def __init__(self, classroom_service: ClassroomService | None = None) -> None:
        self.classroom_service = classroom_service or ClassroomService()

    def list_materials(
        self,
        session: Session,
        *,
        include_drafts: bool = False,
        user_id: str | None = None,
        user_role: str | None = None,
        classroom_id: str | None = None,
    ) -> list[LearningMaterial]:
        stmt = select(LearningMaterial).options(_material_load_options())
        if classroom_id is not None:
            if user_id is not None and user_role is not None:
                self.classroom_service.assert_classroom_access(
                    session, classroom_id=classroom_id, user_id=user_id, role=user_role
                )
            stmt = stmt.where(LearningMaterial.classroom_id == classroom_id)
        elif user_id is not None and user_role is not None:
            accessible_ids = self.classroom_service.get_accessible_classroom_ids(
                session, user_id=user_id, role=user_role
            )
            if user_role == "dosen":
                if accessible_ids:
                    stmt = stmt.where(
                        or_(
                            LearningMaterial.classroom_id.in_(accessible_ids),
                            LearningMaterial.created_by == user_id,
                        )
                    )
                else:
                    stmt = stmt.where(LearningMaterial.created_by == user_id)
            else:
                if not accessible_ids:
                    return []
                stmt = stmt.where(LearningMaterial.classroom_id.in_(accessible_ids))
        if not include_drafts:
            stmt = stmt.where(LearningMaterial.status == "published")
        return list(session.scalars(stmt.order_by(LearningMaterial.created_at.desc())).all())

    def get_material(
        self,
        session: Session,
        *,
        material_id: str,
        include_drafts: bool = False,
        user_id: str | None = None,
        user_role: str | None = None,
    ) -> LearningMaterial:
        stmt = (
            select(LearningMaterial)
            .options(_material_load_options())
            .where(LearningMaterial.id == material_id)
        )
        material = session.scalar(stmt)
        if not material or (not include_drafts and material.status != "published"):
            raise PublicApiError(status_code=404, code="MATERIAL_NOT_FOUND", message="Materi tidak ditemukan.")
        if user_id is not None and user_role is not None:
            if material.classroom_id is not None:
                self.classroom_service.assert_classroom_access(
                    session,
                    classroom_id=material.classroom_id,
                    user_id=user_id,
                    role=user_role,
                )
            elif user_role == "dosen" and material.created_by != user_id:
                raise PublicApiError(
                    status_code=403,
                    code="FORBIDDEN",
                    message="Anda tidak memiliki akses ke materi ini.",
                )
        return material

    def create_material(
        self, session: Session, *, payload: MaterialCreateRequest, created_by: str | None = None
    ) -> LearningMaterial:
        if payload.classroom_id is not None and created_by is not None:
            self.classroom_service.assert_classroom_owner(
                session, classroom_id=payload.classroom_id, user_id=created_by
            )
        material = LearningMaterial(
            title=payload.title,
            topic=payload.topic,
            difficulty=payload.difficulty,
            content=payload.content,
            sample_sql=payload.sample_sql,
            status=payload.status,
            dataset_type=payload.dataset_type,
            dataset_id=payload.dataset_id,
            classroom_id=payload.classroom_id,
            created_by=created_by,
        )
        session.add(material)
        session.commit()
        return self.get_material(session, material_id=material.id, include_drafts=True)

    def update_material(
        self,
        session: Session,
        *,
        material_id: str,
        payload: MaterialUpdateRequest,
        user_id: str | None = None,
    ) -> LearningMaterial:
        material = self.get_material(session, material_id=material_id, include_drafts=True)
        if user_id is not None and material.created_by != user_id:
            raise PublicApiError(
                status_code=403,
                code="FORBIDDEN",
                message="Anda tidak memiliki izin untuk mengubah materi ini.",
            )
        if payload.title is not None:
            material.title = payload.title
        if payload.topic is not None:
            material.topic = payload.topic
        if payload.difficulty is not None:
            material.difficulty = payload.difficulty
        if payload.content is not None:
            material.content = payload.content
        if payload.sample_sql is not None:
            material.sample_sql = payload.sample_sql
        if payload.status is not None:
            material.status = payload.status

        fields_set = payload.model_fields_set
        if "dataset_type" in fields_set or "dataset_id" in fields_set:
            next_dataset_type = payload.dataset_type if "dataset_type" in fields_set else material.dataset_type
            next_dataset_id = payload.dataset_id if "dataset_id" in fields_set else material.dataset_id
            if bool(next_dataset_type) != bool(next_dataset_id):
                raise PublicApiError(
                    status_code=422,
                    code="VALIDATION_ERROR",
                    message="datasetType dan datasetId harus diisi bersama atau keduanya kosong.",
                )
            material.dataset_type = next_dataset_type
            material.dataset_id = next_dataset_id

        session.commit()
        return self.get_material(session, material_id=material.id, include_drafts=True)

    def delete_material(
        self, session: Session, *, material_id: str, user_id: str | None = None
    ) -> None:
        material = self.get_material(session, material_id=material_id, include_drafts=True)
        if user_id is not None and material.created_by != user_id:
            raise PublicApiError(
                status_code=403,
                code="FORBIDDEN",
                message="Anda tidak memiliki izin untuk menghapus materi ini.",
            )
        session.delete(material)
        session.commit()

    def add_attachment(
        self,
        session: Session,
        *,
        material_id: str,
        payload: MaterialAttachmentUploadRequest,
        user_id: str,
    ) -> MaterialAttachment:
        material = self.get_material(session, material_id=material_id, include_drafts=True)
        if material.created_by != user_id:
            raise PublicApiError(
                status_code=403,
                code="FORBIDDEN",
                message="Anda tidak memiliki izin untuk menambahkan lampiran pada materi ini.",
            )

        existing_count = (
            session.scalar(
                select(func.count(MaterialAttachment.id)).where(
                    MaterialAttachment.material_id == material_id
                )
            )
            or 0
        )
        if existing_count >= MAX_ATTACHMENTS_PER_MATERIAL:
            raise PublicApiError(
                status_code=400,
                code="ATTACHMENT_LIMIT_REACHED",
                message=f"Maksimal {MAX_ATTACHMENTS_PER_MATERIAL} lampiran per materi.",
            )

        file_name, canonical_mime, raw_bytes = decode_and_validate_attachment(
            payload.file_name, payload.data_base64
        )

        attachment = MaterialAttachment(
            material_id=material_id,
            file_name=file_name,
            content_type=canonical_mime,
            file_size=len(raw_bytes),
            data=raw_bytes,
        )
        session.add(attachment)
        session.commit()
        session.refresh(attachment)
        return attachment

    def get_attachment_for_download(
        self,
        session: Session,
        *,
        material_id: str,
        attachment_id: str,
        include_drafts: bool = False,
        user_id: str | None = None,
        user_role: str | None = None,
    ) -> MaterialAttachment:
        self.get_material(
            session,
            material_id=material_id,
            include_drafts=include_drafts,
            user_id=user_id,
            user_role=user_role,
        )
        attachment = session.scalar(
            select(MaterialAttachment).where(
                MaterialAttachment.id == attachment_id,
                MaterialAttachment.material_id == material_id,
            )
        )
        if not attachment:
            raise PublicApiError(
                status_code=404,
                code="ATTACHMENT_NOT_FOUND",
                message="Lampiran tidak ditemukan.",
            )
        return attachment

    def delete_attachment(
        self,
        session: Session,
        *,
        material_id: str,
        attachment_id: str,
        user_id: str,
    ) -> None:
        material = self.get_material(session, material_id=material_id, include_drafts=True)
        if material.created_by != user_id:
            raise PublicApiError(
                status_code=403,
                code="FORBIDDEN",
                message="Anda tidak memiliki izin untuk menghapus lampiran pada materi ini.",
            )

        attachment = session.scalar(
            select(MaterialAttachment).where(
                MaterialAttachment.id == attachment_id,
                MaterialAttachment.material_id == material_id,
            )
        )
        if not attachment:
            raise PublicApiError(
                status_code=404,
                code="ATTACHMENT_NOT_FOUND",
                message="Lampiran tidak ditemukan.",
            )
        session.delete(attachment)
        session.commit()
