# SQLens Final

SQLens Final contains three coordinated services:

```text
SQLens-Final/
  sqlens-frontend/  Next.js 16 frontend and BFF
  sqlens-backend/   FastAPI backend & SQL Sandbox Engine
  sqlens-mobile/    Flutter cross-platform mobile client
```

PostgreSQL remains an external dependency. The frontend calls the backend through
its server-side BFF, while the mobile client communicates with FastAPI via JWT Bearer tokens.

## Features Across All Platforms
- **Multi-Studi Kasus & Real-World Databases:** Sistem Akademik Kampus, E-Commerce & Retail, Sirkulasi Perpustakaan.
- **Tantangan SQL & Petunjuk (Hints):** Soal latihan interaktif dengan pemuatan query cepat.
- **Dataset Kelas Bersama Dosen:** Dosen dapat mengunggah CSV atau skrip SQL yang langsung tersedia bagi mahasiswa.
- **Upload Database Kustom Mahasiswa:** Pengguna dapat mengunggah file CSV atau skrip SQL mandiri ke skema terisolasi.
- **Visualisasi Transformasi Alur Data (Step-by-Step):** `FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT` dengan tampilan Topologi Graf, Split, dan Kartu.
- **Portal Dosen & Manajemen Materi:** Dashboard ringkasan kelas, CRUD materi ajar & modul kurikulum, serta pemantauan aktivitas dan progres mahasiswa.
- **Monitoring Telemetri IoT:** Perekaman dan pemantauan data sensor laboratorium secara real-time melalui `/v1/iot/*`.
- **AI Tutor Interaktif:** Asisten pedagogis Socratic berbahasa Indonesia melalui endpoint terpusat FastAPI `/v1/ai-tutor/ask`.

## Local setup

1. Configure and start PostgreSQL.
2. In `sqlens-backend`, copy `.env.example` to `.env`. Set `DATABASE_URL`, a
   32+ char `BFF_SHARED_SECRET`, and a 32+ char `JWT_SECRET_KEY` (wajib untuk
   menjalankan server FastAPI). Opsional: isi `LECTURER_INVITE_CODE` jika ingin
   mengaktifkan pendaftaran akun Dosen via UI, `IOT_API_KEY` untuk ingest
   perangkat IoT, serta `OPENROUTER_API_KEY` untuk LLM AI Tutor. Lalu
   bootstrap dan run FastAPI:

   ```powershell
   python -m app.db.bootstrap
   uvicorn app.main:app --reload --port 8000
   ```

3. In `sqlens-frontend`, copy `.env.example` to `.env.local` when it does not
   already exist. Set `SQLENS_FASTAPI_BASE_URL=http://localhost:8000`, and set
   `SQLENS_BFF_SHARED_SECRET` to the exact same value as the backend's
   `BFF_SHARED_SECRET`. Set a separate `SQLENS_SESSION_SECRET`.
4. Start the frontend:

   ```powershell
   npm ci
   npm run dev
   ```

Login, registration, query history, real SQL execution, and backend-driven
dashboard activity need both FastAPI and PostgreSQL to be running.

## Checks

Run these in `sqlens-frontend`:

```powershell
npm run typecheck
npm run check
npm test
```

Run backend tests in `sqlens-backend`:

```powershell
.\.venv\Scripts\pytest.exe -q
```

`sqlens-frontend/.env.local` and `sqlens-backend/.env` contain secrets and are
ignored by Git. Do not commit them.
