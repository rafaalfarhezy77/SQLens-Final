from uuid import uuid4
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.core.errors import PublicApiError
from app.models.shared_dataset import SharedDataset
from app.schemas.datasets import DatasetTableResponse
from app.schemas.shared_dataset import (
    SharedDatasetDetailResponse,
    SharedDatasetResponse,
)
from app.services.custom_dataset import (
    _json_value,
    create_tables_from_parsed_csv,
    execute_dataset_sql_in_schema,
    parse_csv_files,
    validate_dataset_sql_statements,
)


class SharedDatasetService:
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

    def list_shared_datasets(self, session: Session) -> list[SharedDatasetResponse]:
        stmt = (
            select(SharedDataset)
            .where(SharedDataset.is_active == True)  # noqa: E712
            .order_by(SharedDataset.created_at.desc())
        )
        records = list(session.scalars(stmt).all())
        return [
            SharedDatasetResponse(
                id=r.id,
                title=r.title,
                description=r.description,
                schemaName=r.schema_name,
                tableNames=[t.strip() for t in r.table_names.split(",") if t.strip()],
                createdBy=r.created_by,
                createdByName=r.created_by_name,
                isActive=r.is_active,
                createdAt=r.created_at,
            )
            for r in records
        ]

    def get_shared_dataset_detail(
        self, session: Session, dataset_id: str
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

        tables = self._get_schema_tables(session, record.schema_name)
        return SharedDatasetDetailResponse(
            id=record.id,
            title=record.title,
            description=record.description,
            schemaName=record.schema_name,
            tableNames=[t.strip() for t in record.table_names.split(",") if t.strip()],
            createdBy=record.created_by,
            createdByName=record.created_by_name,
            isActive=record.is_active,
            createdAt=record.created_at,
            tables=tables,
        )

    def get_schema_for_shared_dataset(
        self, session: Session, dataset_id: str
    ) -> str | None:
        record = session.scalar(
            select(SharedDataset).where(
                SharedDataset.id == dataset_id, SharedDataset.is_active == True  # noqa: E712
            )
        )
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
    ) -> SharedDatasetDetailResponse:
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
    ) -> SharedDatasetDetailResponse:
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
