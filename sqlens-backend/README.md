# SQLens FastAPI Backend

This service provides SQLens' read-only PostgreSQL execution, persisted users,
user-scoped query history, multi-case educational datasets (`academic`,
`ecommerce`, `library`), lecturer-managed materials & shared datasets, IoT
telemetry, centralized Socratic AI Tutor, and deterministic processing stages
(`FROM`, `JOIN`, `WHERE`, `GROUP BY`, `HAVING`, `SELECT`, `ORDER BY`, `LIMIT`,
and `WITH` CTE).

## Local setup

1. Create a PostgreSQL database and an application role with schema and table
   access for SQLens tables (`users`, `query_history`, `learning_materials`,
   `shared_datasets`, `iot_readings`) plus educational tables/views. SQL
   execution is constrained by an independent read-only policy (`SELECT` and
   `WITH ... SELECT`) and PostgreSQL `SET TRANSACTION READ ONLY`.
2. Copy `.env.example` to `.env` and replace each placeholder (including
   `DATABASE_URL`, 32+ char `BFF_SHARED_SECRET`, 32+ char `JWT_SECRET_KEY`, and
   optional `LECTURER_INVITE_CODE`, `IOT_API_KEY`, `OPENROUTER_API_KEY`).
3. Create a virtual environment, install `requirements.txt`, then run:

   ```bash
   python -m app.db.bootstrap
   uvicorn app.main:app --reload --port 8000
   ```

The bootstrap command reproducibly creates application tables, seeds the three
study-case datasets (`academic`, `ecommerce`, `library`) and local demo user
(`student@sqlens.edu`), for local development; production schema changes need a
reviewed migration process.

## Routes

- `GET /health`
- `POST /v1/auth/register` (Mahasiswa, atau Dosen jika `inviteCode` cocok dengan `LECTURER_INVITE_CODE`)
- `POST /v1/auth/login` (Mahasiswa atau Dosen, menghasilkan JWT)
- `PATCH /v1/auth/profile`
- `POST /v1/query-executions` (mendukung query `SELECT` & `WITH ... SELECT` pada dataset bawaan, dataset kustom, dan shared dataset dosen)
- `GET /v1/query-history`, `DELETE /v1/query-history`, `DELETE /v1/query-history/{history_id}`
- `GET /v1/datasets/educational`
- `GET /v1/datasets/custom`, `POST /v1/datasets/custom/upload-csv`, `POST /v1/datasets/custom/upload-sql`, `DELETE /v1/datasets/custom`
- `GET /v1/study-cases`, `GET /v1/study-cases/{case_id}`
- `GET /v1/shared-datasets`, `GET /v1/shared-datasets/{dataset_id}`
- `POST /v1/lecturer/shared-datasets/upload-csv`, `POST /v1/lecturer/shared-datasets/upload-sql`, `DELETE /v1/lecturer/shared-datasets/{dataset_id}`
- `GET /v1/materials`, `GET /v1/materials/{material_id}`, `POST /v1/materials`, `PUT /v1/materials/{material_id}`, `DELETE /v1/materials/{material_id}`
- `GET /v1/lecturer/activities`, `GET /v1/lecturer/progress`
- `POST /v1/iot/telemetry` (`X-IoT-API-Key` atau user auth fallback), `GET /v1/iot/readings`
- `POST /v1/ai-tutor/ask`

Protected routes support Dual-Mode Authentication: JWT Bearer tokens
(`Authorization: Bearer <token>`) and Next.js BFF HMAC-signed headers
(`x-sqlens-user-id`, `x-sqlens-user-role`, `x-sqlens-bff-timestamp`,
`x-sqlens-bff-signature`). Telemetry ingestion uses `X-IoT-API-Key` when
`IOT_API_KEY` is configured.

Passwords are PBKDF2-HMAC-SHA256 hashes, never plaintext. Public Dosen
registration is gated by `LECTURER_INVITE_CODE`.
