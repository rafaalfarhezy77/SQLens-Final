from uuid import uuid4
from sqlalchemy import or_, select, text
from sqlalchemy.orm import Session

from app.core.errors import PublicApiError
from app.models.classroom import Classroom
from app.models.shared_dataset import SharedDataset
from app.schemas.datasets import DatasetTableResponse
from app.schemas.shared_dataset import (
    SharedDatasetDetailResponse,
    SharedDatasetResponse,
)
from app.services.classroom import ClassroomService
from app.services.custom_dataset import (
    _json_value,
    create_tables_from_parsed_csv,
    execute_dataset_sql_in_schema,
    parse_csv_files,
    validate_dataset_sql_statements,
)


class SharedDatasetService:
    def __init__(self, classroom_service: ClassroomService | None = None) -> None:
        self.classroom_service = classroom_service or ClassroomService()

    def _get_schema_tables(
        self, session: Session, schema: str
    ) -> list[DatasetTableResponse]:
        table_rows = session.execute(
            text(
                "SELECT table_name FROM information_schema.tables "
                "WHERE table_schema = :schema AND table_type = 'BASE TABLE' "
                "ORDER BY table_name"
            ),
            {"schema": schema},
        ).fetchall()

        tables: list[DatasetTableResponse] = []
        for (table_name,) in table_rows:
            col_rows = session.execute(
                text(
                    "SELECT column_name FROM information_schema.columns "
                    "WHERE table_schema = :schema AND table_name = :table "
                    "ORDER BY ordinal_position"
                ),
                {"schema": schema, "table": table_name},
            ).fetchall()
            columns = [c[0] for c in col_rows]

            result = session.execute(
                text(f'SELECT * FROM "{schema}"."{table_name}" LIMIT 10')
            )
            rows = [
                {col: _json_value(val) for col, val in row.items()}
                for row in result.mappings()
            ]

            tables.append(
                DatasetTableResponse(
                    name=table_name,
                    columns=columns,
                    rows=rows,
                    relationship=f"Tabel {table_name} dari dataset kelas bersama.",
                )
            )
        return tables

    def list_shared_datasets(
        self,
        session: Session,
        *,
        user_id: str | None = None,
        user_role: str | None = None,
        classroom_id: str | None = None,
    ) -> list[SharedDatasetResponse]:
        stmt = select(SharedDataset).where(SharedDataset.is_active == True)  # noqa: E712
        if classroom_id is not None:
            if user_id is not None and user_role is not None:
                self.classroom_service.assert_classroom_access(
                    session, classroom_id=classroom_id, user_id=user_id, role=user_role
                )
            stmt = stmt.where(SharedDataset.classroom_id == classroom_id)
        elif user_id is not None and user_role is not None:
            accessible_ids = self.classroom_service.get_accessible_classroom_ids(
                session, user_id=user_id, role=user_role
            )
            if user_role == "dosen":
                if accessible_ids:
                    stmt = stmt.where(
                        or_(
                            SharedDataset.classroom_id.in_(accessible_ids),
                            (SharedDataset.classroom_id.is_(None))
                            & (SharedDataset.created_by == user_id),
                        )
                    )
                else:
                    stmt = stmt.where(
                        SharedDataset.classroom_id.is_(None),
                        SharedDataset.created_by == user_id,
                    )
            else:
                if not accessible_ids:
                    return []
                stmt = stmt.where(SharedDataset.classroom_id.in_(accessible_ids))

        stmt = stmt.order_by(SharedDataset.created_at.desc())
        records = list(session.scalars(stmt).all())
        classroom_ids = list({r.classroom_id for r in records if r.classroom_id})
        classroom_names: dict[str, str] = {}
        if classroom_ids:
            classroom_names = dict(
                session.execute(
                    select(Classroom.id, Classroom.name).where(Classroom.id.in_(classroom_ids))
                ).all()
            )
        return [
            SharedDatasetResponse(
                id=r.id,
                title=r.title,
                description=r.description,
                schemaName=r.schema_name,
                tableNames=[t.strip() for t in r.table_names.split(",") if t.strip()],
                classroomId=r.classroom_id,
                classroomName=classroom_names.get(r.classroom_id) if r.classroom_id else None,
                createdBy=r.created_by,
                createdByName=r.created_by_name,
                isActive=r.is_active,
                createdAt=r.created_at,
            )
            for r in records
        ]

    def get_shared_dataset_detail(
        self,
        session: Session,
        dataset_id: str,
        *,
        user_id: str | None = None,
        user_role: str | None = None,
    ) -> SharedDatasetDetailResponse:
        record = session.scalar(
            select(SharedDataset).where(
                SharedDataset.id == dataset_id, SharedDataset.is_active == True  # noqa: E712
            )
        )
        if not record:
            raise PublicApiError(
                status_code=404,
                code="SHARED_DATASET_NOT_FOUND",
                message=f"Dataset bersama dengan ID '{dataset_id}' tidak ditemukan.",
            )
        if user_id is not None and user_role is not None:
            if record.classroom_id is not None:
                self.classroom_service.assert_classroom_access(
                    session,
                    classroom_id=record.classroom_id,
                    user_id=user_id,
                    role=user_role,
                )
            elif user_role == "dosen" and record.created_by != user_id:
                raise PublicApiError(
                    status_code=403,
                    code="FORBIDDEN",
                    message="Anda tidak memiliki akses ke dataset bersama ini.",
                )

        classroom_name: str | None = None
        if record.classroom_id:
            classroom_name = session.scalar(
                select(Classroom.name).where(Classroom.id == record.classroom_id)
            )

        tables = self._get_schema_tables(session, record.schema_name)
        return SharedDatasetDetailResponse(
            id=record.id,
            title=record.title,
            description=record.description,
            schemaName=record.schema_name,
            tableNames=[t.strip() for t in record.table_names.split(",") if t.strip()],
            classroomId=record.classroom_id,
            classroomName=classroom_name,
            createdBy=record.created_by,
            createdByName=record.created_by_name,
            isActive=record.is_active,
            createdAt=record.created_at,
            tables=tables,
        )

    def get_shared_dataset_record(
        self, session: Session, dataset_id: str
    ) -> SharedDataset | None:
        return session.scalar(
            select(SharedDataset).where(
                SharedDataset.id == dataset_id, SharedDataset.is_active == True  # noqa: E712
            )
        )

    def get_schema_for_shared_dataset(
        self, session: Session, dataset_id: str
    ) -> str | None:
        record = self.get_shared_dataset_record(session, dataset_id)
        return record.schema_name if record else None

    def create_shared_dataset_from_csv(
        self,
        session: Session,
        *,
        user_id: str,
        user_name: str,
        title: str,
        description: str,
        files: list[tuple[str, str]],
        classroom_id: str | None = None,
    ) -> SharedDatasetDetailResponse:
        classroom_name: str | None = None
        if classroom_id is not None:
            classroom = self.classroom_service.assert_classroom_owner(
                session, classroom_id=classroom_id, user_id=user_id
            )
            classroom_name = classroom.name

        parsed_tables, ordered_table_names = parse_csv_files(files)

        dataset_id = str(uuid4())
        short_id = dataset_id.replace("-", "")[:12]
        schema = f"shared_{short_id}"

        session.execute(text(f'CREATE SCHEMA "{schema}"'))
        create_tables_from_parsed_csv(session, schema, parsed_tables)

        table_names_str = ",".join(ordered_table_names)
        record = SharedDataset(
            id=dataset_id,
            title=title.strip(),
            description=description.strip(),
            schema_name=schema,
            table_names=table_names_str,
            classroom_id=classroom_id,
            created_by=user_id,
            created_by_name=user_name,
            is_active=True,
        )
        session.add(record)
        session.commit()

        tables = self._get_schema_tables(session, schema)
        return SharedDatasetDetailResponse(
            id=record.id,
            title=record.title,
            description=record.description,
            schemaName=record.schema_name,
            tableNames=ordered_table_names,
            classroomId=record.classroom_id,
            classroomName=classroom_name,
            createdBy=record.created_by,
            createdByName=record.created_by_name,
            isActive=record.is_active,
            createdAt=record.created_at,
            tables=tables,
        )

    def create_shared_dataset_from_sql(
        self,
        session: Session,
        *,
        user_id: str,
        user_name: str,
        title: str,
        description: str,
        sql_content: str,
        classroom_id: str | None = None,
    ) -> SharedDatasetDetailResponse:
        classroom_name: str | None = None
        if classroom_id is not None:
            classroom = self.classroom_service.assert_classroom_owner(
                session, classroom_id=classroom_id, user_id=user_id
            )
            classroom_name = classroom.name

        validated_statements = validate_dataset_sql_statements(
            sql_content, forbidden_code="FORBIDDEN_SQL_IN_SHARED_DATASET"
        )

        dataset_id = str(uuid4())
        short_id = dataset_id.replace("-", "")[:12]
        schema = f"shared_{short_id}"

        session.execute(text(f'CREATE SCHEMA "{schema}"'))
        execute_dataset_sql_in_schema(
            session,
            schema,
            validated_statements,
            error_message="Gagal menjalankan skrip SQL pada dataset bersama. Periksa sintaks CREATE TABLE dan INSERT INTO Anda.",
        )

        tables = self._get_schema_tables(session, schema)
        table_names_str = ",".join(t.name for t in tables)

        record = SharedDataset(
            id=dataset_id,
            title=title.strip(),
            description=description.strip(),
            schema_name=schema,
            table_names=table_names_str,
            classroom_id=classroom_id,
            created_by=user_id,
            created_by_name=user_name,
            is_active=True,
        )
        session.add(record)
        session.commit()

        return SharedDatasetDetailResponse(
            id=record.id,
            title=record.title,
            description=record.description,
            schemaName=record.schema_name,
            tableNames=[t.name for t in tables],
            classroomId=record.classroom_id,
            classroomName=classroom_name,
            createdBy=record.created_by,
            createdByName=record.created_by_name,
            isActive=record.is_active,
            createdAt=record.created_at,
            tables=tables,
        )

    def delete_shared_dataset(
        self, session: Session, dataset_id: str, user_id: str, user_role: str = "dosen"
    ) -> None:
        del user_role
        record = session.scalar(
            select(SharedDataset).where(SharedDataset.id == dataset_id)
        )
        if not record:
            raise PublicApiError(
                status_code=404,
                code="SHARED_DATASET_NOT_FOUND",
                message=f"Dataset bersama dengan ID '{dataset_id}' tidak ditemukan.",
            )

        if record.created_by != user_id:
            raise PublicApiError(
                status_code=403,
                code="FORBIDDEN",
                message="Anda tidak memiliki izin untuk menghapus dataset bersama ini.",
            )

        session.execute(text(f'DROP SCHEMA IF EXISTS "{record.schema_name}" CASCADE'))
        session.delete(record)
        session.commit()
