from __future__ import annotations

from datetime import datetime
from uuid import uuid4

from sqlalchemy import DateTime, ForeignKey, Integer, LargeBinary, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class LearningMaterial(Base):
    __tablename__ = "learning_materials"
    __table_args__ = {"schema": "public"}

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid4()))
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    topic: Mapped[str] = mapped_column(String(100), nullable=False)
    difficulty: Mapped[str] = mapped_column(String(50), nullable=False, default="Dasar")
    content: Mapped[str] = mapped_column(Text, nullable=False)
    sample_sql: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="draft")
    dataset_type: Mapped[str | None] = mapped_column(String(20), nullable=True)
    dataset_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    classroom_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("public.classrooms.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    created_by: Mapped[str | None] = mapped_column(String(36), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    attachments: Mapped[list[MaterialAttachment]] = relationship(
        "MaterialAttachment",
        back_populates="material",
        cascade="all, delete-orphan",
        order_by="MaterialAttachment.created_at.asc()",
    )


class MaterialAttachment(Base):
    __tablename__ = "material_attachments"
    __table_args__ = {"schema": "public"}

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid4()))
    material_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("public.learning_materials.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    file_name: Mapped[str] = mapped_column(String(255), nullable=False)
    content_type: Mapped[str] = mapped_column(String(120), nullable=False)
    file_size: Mapped[int] = mapped_column(Integer, nullable=False)
    data: Mapped[bytes] = mapped_column(LargeBinary, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    material: Mapped[LearningMaterial] = relationship("LearningMaterial", back_populates="attachments")
