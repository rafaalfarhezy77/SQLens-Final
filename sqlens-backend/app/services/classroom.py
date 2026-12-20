import secrets

from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from app.core.errors import PublicApiError
from app.models.classroom import Classroom, ClassroomMember
from app.models.material import LearningMaterial
from app.models.shared_dataset import SharedDataset
from app.models.user import User
from app.schemas.classroom import (
    ClassroomCreateRequest,
    ClassroomDetailResponse,
    ClassroomMemberResponse,
    ClassroomSummaryResponse,
    ClassroomUpdateRequest,
)

_JOIN_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
_JOIN_CODE_LENGTH = 6


class ClassroomService:
    def _generate_join_code(self, session: Session) -> str:
        for _ in range(32):
            candidate = "".join(
                secrets.choice(_JOIN_CODE_ALPHABET) for _ in range(_JOIN_CODE_LENGTH)
            )
            exists = session.scalar(
                select(Classroom.id).where(Classroom.join_code == candidate)
            )
            if not exists:
                return candidate
        raise PublicApiError(
            status_code=500,
            code="JOIN_CODE_GENERATION_FAILED",
            message="Gagal membuat kode kelas unik. Silakan coba lagi.",
        )

    def _build_summary(
        self,
        session: Session,
        classroom: Classroom,
        *,
        teacher_name: str | None = None,
        member_count: int | None = None,
        material_count: int | None = None,
        dataset_count: int | None = None,
        include_draft_materials: bool = False,
    ) -> ClassroomSummaryResponse:
        if teacher_name is None:
            teacher = session.scalar(select(User.name).where(User.id == classroom.created_by))
            teacher_name = teacher or "Dosen"

        if member_count is None:
            member_count = (
                session.scalar(
                    select(func.count(ClassroomMember.id)).where(
                        ClassroomMember.classroom_id == classroom.id
                    )
                )
                or 0
            )

        if material_count is None:
            mat_stmt = select(func.count(LearningMaterial.id)).where(
                LearningMaterial.classroom_id == classroom.id
            )
            if not include_draft_materials:
                mat_stmt = mat_stmt.where(LearningMaterial.status == "published")
            material_count = session.scalar(mat_stmt) or 0

        if dataset_count is None:
            dataset_count = (
                session.scalar(
                    select(func.count(SharedDataset.id)).where(
                        SharedDataset.classroom_id == classroom.id,
                        SharedDataset.is_active == True,  # noqa: E712
                    )
                )
                or 0
            )

        return ClassroomSummaryResponse(
            id=classroom.id,
            name=classroom.name,
            description=classroom.description,
            courseCode=classroom.course_code,
            joinCode=classroom.join_code,
            teacherId=classroom.created_by,
            teacherName=teacher_name,
            memberCount=int(member_count),
            materialCount=int(material_count),
            datasetCount=int(dataset_count),
            createdAt=classroom.created_at,
        )

    def _build_detail(
        self,
        session: Session,
        classroom: Classroom,
        *,
        include_draft_materials: bool = False,
    ) -> ClassroomDetailResponse:
        member_rows = session.execute(
            select(ClassroomMember, User)
            .join(User, ClassroomMember.user_id == User.id)
            .where(ClassroomMember.classroom_id == classroom.id)
            .order_by(ClassroomMember.joined_at.asc())
        ).all()

        members = [
            ClassroomMemberResponse(
                id=member.id,
                userId=user.id,
                name=user.name,
                email=user.email,
                role=user.role,
                joinedAt=member.joined_at,
            )
            for member, user in member_rows
        ]
        summary = self._build_summary(
            session,
            classroom,
            member_count=len(members),
            include_draft_materials=include_draft_materials,
        )
        return ClassroomDetailResponse(**summary.model_dump(by_alias=True), members=members)

    def get_accessible_classroom_ids(
        self, session: Session, *, user_id: str, role: str
    ) -> list[str]:
        if role == "dosen":
            return list(
                session.scalars(
                    select(Classroom.id).where(Classroom.created_by == user_id)
                ).all()
            )
        return list(
            session.scalars(
                select(ClassroomMember.classroom_id).where(
                    ClassroomMember.user_id == user_id
                )
            ).all()
        )

    def assert_classroom_access(
        self, session: Session, *, classroom_id: str, user_id: str, role: str
    ) -> Classroom:
        classroom = session.scalar(select(Classroom).where(Classroom.id == classroom_id))
        if not classroom:
            raise PublicApiError(
                status_code=404,
                code="CLASSROOM_NOT_FOUND",
                message="Kelas tidak ditemukan.",
            )
        if classroom.created_by == user_id:
            return classroom
        if role != "dosen":
            is_member = session.scalar(
                select(ClassroomMember.id).where(
                    ClassroomMember.classroom_id == classroom_id,
                    ClassroomMember.user_id == user_id,
                )
            )
            if is_member:
                return classroom
        raise PublicApiError(
            status_code=403,
            code="FORBIDDEN",
            message="Anda tidak memiliki akses ke kelas ini.",
        )

    def assert_classroom_owner(
        self, session: Session, *, classroom_id: str, user_id: str
    ) -> Classroom:
        classroom = session.scalar(select(Classroom).where(Classroom.id == classroom_id))
        if not classroom:
            raise PublicApiError(
                status_code=404,
                code="CLASSROOM_NOT_FOUND",
                message="Kelas tidak ditemukan.",
            )
        if classroom.created_by != user_id:
            raise PublicApiError(
                status_code=403,
                code="FORBIDDEN",
                message="Hanya dosen pengampu kelas ini yang dapat melakukan perubahan.",
            )
        return classroom

    def list_my_classrooms(
        self, session: Session, *, user_id: str, role: str
    ) -> list[ClassroomSummaryResponse]:
        if role == "dosen":
            classrooms = list(
                session.scalars(
                    select(Classroom)
                    .where(Classroom.created_by == user_id)
                    .order_by(Classroom.created_at.desc())
                ).all()
            )
        else:
            classrooms = list(
                session.scalars(
                    select(Classroom)
                    .join(ClassroomMember, ClassroomMember.classroom_id == Classroom.id)
                    .where(ClassroomMember.user_id == user_id)
                    .order_by(ClassroomMember.joined_at.desc())
                ).all()
            )

        if not classrooms:
            return []

        classroom_ids = [c.id for c in classrooms]
        teacher_ids = list({c.created_by for c in classrooms})
        teacher_names = dict(
            session.execute(
                select(User.id, User.name).where(User.id.in_(teacher_ids))
            ).all()
        )
        member_counts = dict(
            session.execute(
                select(ClassroomMember.classroom_id, func.count(ClassroomMember.id))
                .where(ClassroomMember.classroom_id.in_(classroom_ids))
                .group_by(ClassroomMember.classroom_id)
            ).all()
        )
        mat_query = (
            select(LearningMaterial.classroom_id, func.count(LearningMaterial.id))
            .where(LearningMaterial.classroom_id.in_(classroom_ids))
        )
        if role != "dosen":
            mat_query = mat_query.where(LearningMaterial.status == "published")
        material_counts = dict(
            session.execute(mat_query.group_by(LearningMaterial.classroom_id)).all()
        )
        dataset_counts = dict(
            session.execute(
                select(SharedDataset.classroom_id, func.count(SharedDataset.id))
                .where(
                    SharedDataset.classroom_id.in_(classroom_ids),
                    SharedDataset.is_active == True,  # noqa: E712
                )
                .group_by(SharedDataset.classroom_id)
            ).all()
        )

        return [
            self._build_summary(
                session,
                c,
                teacher_name=teacher_names.get(c.created_by, "Dosen"),
                member_count=member_counts.get(c.id, 0),
                material_count=material_counts.get(c.id, 0),
                dataset_count=dataset_counts.get(c.id, 0),
                include_draft_materials=(role == "dosen"),
            )
            for c in classrooms
        ]

    def get_classroom_detail(
        self, session: Session, *, classroom_id: str, user_id: str, role: str
    ) -> ClassroomDetailResponse:
        classroom = self.assert_classroom_access(
            session, classroom_id=classroom_id, user_id=user_id, role=role
        )
        return self._build_detail(
            session,
            classroom,
            include_draft_materials=(classroom.created_by == user_id),
        )

    def create_classroom(
        self, session: Session, *, user_id: str, payload: ClassroomCreateRequest
    ) -> ClassroomDetailResponse:
        join_code = self._generate_join_code(session)
        classroom = Classroom(
            name=payload.name.strip(),
            description=payload.description.strip(),
            course_code=payload.course_code.strip().upper(),
            join_code=join_code,
            created_by=user_id,
        )
        session.add(classroom)
        session.commit()
        session.refresh(classroom)
        return self._build_detail(session, classroom, include_draft_materials=True)

    def update_classroom(
        self,
        session: Session,
        *,
        classroom_id: str,
        user_id: str,
        payload: ClassroomUpdateRequest,
    ) -> ClassroomDetailResponse:
        classroom = self.assert_classroom_owner(
            session, classroom_id=classroom_id, user_id=user_id
        )
        if payload.name is not None:
            classroom.name = payload.name.strip()
        if payload.description is not None:
            classroom.description = payload.description.strip()
        if payload.course_code is not None:
            classroom.course_code = payload.course_code.strip().upper()
        session.commit()
        session.refresh(classroom)
        return self._build_detail(session, classroom, include_draft_materials=True)

    def delete_classroom(
        self, session: Session, *, classroom_id: str, user_id: str
    ) -> None:
        classroom = self.assert_classroom_owner(
            session, classroom_id=classroom_id, user_id=user_id
        )
        datasets = list(
            session.scalars(
                select(SharedDataset).where(SharedDataset.classroom_id == classroom.id)
            ).all()
        )
        for ds in datasets:
            session.execute(text(f'DROP SCHEMA IF EXISTS "{ds.schema_name}" CASCADE'))
        session.delete(classroom)
        session.commit()

    def reset_join_code(
        self, session: Session, *, classroom_id: str, user_id: str
    ) -> ClassroomDetailResponse:
        classroom = self.assert_classroom_owner(
            session, classroom_id=classroom_id, user_id=user_id
        )
        classroom.join_code = self._generate_join_code(session)
        session.commit()
        session.refresh(classroom)
        return self._build_detail(session, classroom, include_draft_materials=True)

    def join_classroom(
        self, session: Session, *, user_id: str, join_code: str
    ) -> ClassroomDetailResponse:
        normalized_code = join_code.strip().upper()
        classroom = session.scalar(
            select(Classroom).where(Classroom.join_code == normalized_code)
        )
        if not classroom:
            raise PublicApiError(
                status_code=404,
                code="CLASSROOM_NOT_FOUND",
                message="Kode kelas tidak ditemukan. Periksa kembali kode dari dosen Anda.",
            )
        existing = session.scalar(
            select(ClassroomMember.id).where(
                ClassroomMember.classroom_id == classroom.id,
                ClassroomMember.user_id == user_id,
            )
        )
        if existing:
            raise PublicApiError(
                status_code=409,
                code="ALREADY_MEMBER",
                message="Anda sudah tergabung di kelas ini.",
            )
        member = ClassroomMember(classroom_id=classroom.id, user_id=user_id)
        session.add(member)
        session.commit()
        return self._build_detail(session, classroom, include_draft_materials=False)

    def leave_classroom(
        self, session: Session, *, classroom_id: str, user_id: str
    ) -> None:
        member = session.scalar(
            select(ClassroomMember).where(
                ClassroomMember.classroom_id == classroom_id,
                ClassroomMember.user_id == user_id,
            )
        )
        if not member:
            raise PublicApiError(
                status_code=404,
                code="MEMBERSHIP_NOT_FOUND",
                message="Anda bukan anggota kelas ini.",
            )
        session.delete(member)
        session.commit()

    def remove_member(
        self,
        session: Session,
        *,
        classroom_id: str,
        member_user_id: str,
        owner_id: str,
    ) -> None:
        self.assert_classroom_owner(session, classroom_id=classroom_id, user_id=owner_id)
        member = session.scalar(
            select(ClassroomMember).where(
                ClassroomMember.classroom_id == classroom_id,
                ClassroomMember.user_id == member_user_id,
            )
        )
        if not member:
            raise PublicApiError(
                status_code=404,
                code="MEMBERSHIP_NOT_FOUND",
                message="Anggota tidak ditemukan di kelas ini.",
            )
        session.delete(member)
        session.commit()
