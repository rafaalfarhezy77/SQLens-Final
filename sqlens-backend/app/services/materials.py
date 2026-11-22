from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import PublicApiError
from app.models.material import LearningMaterial
from app.schemas.materials import MaterialCreateRequest, MaterialUpdateRequest


class MaterialService:
    def list_materials(self, session: Session, *, include_drafts: bool = False) -> list[LearningMaterial]:
        stmt = select(LearningMaterial)
        if not include_drafts:
            stmt = stmt.where(LearningMaterial.status == "published")
        return list(session.scalars(stmt.order_by(LearningMaterial.created_at.desc())).all())

    def get_material(
        self, session: Session, *, material_id: str, include_drafts: bool = False
    ) -> LearningMaterial:
        material = session.scalar(select(LearningMaterial).where(LearningMaterial.id == material_id))
        if not material or (not include_drafts and material.status != "published"):
            raise PublicApiError(status_code=404, code="MATERIAL_NOT_FOUND", message="Materi tidak ditemukan.")
        return material

    def create_material(
        self, session: Session, *, payload: MaterialCreateRequest, created_by: str | None = None
    ) -> LearningMaterial:
        material = LearningMaterial(
            title=payload.title,
            topic=payload.topic,
            difficulty=payload.difficulty,
            content=payload.content,
            sample_sql=payload.sample_sql,
            status=payload.status,
            created_by=created_by,
        )
        session.add(material)
        session.commit()
        session.refresh(material)
        return material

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

        session.commit()
        session.refresh(material)
        return material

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
