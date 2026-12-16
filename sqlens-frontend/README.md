# SQLens — Database Query Tutor

SQLens is a Next.js App Router frontend that helps students connect a SQL query with its result and the processing stages that produced it. When configured, the playground uses the real Next BFF → FastAPI → PostgreSQL path; it does not silently fall back to frontend simulation.

## Architecture

```text
Browser
  -> Next.js App Router
  -> /api/query-history and /api/query-executions BFF routes
  -> FastAPI (SQLens-backend)
  -> PostgreSQL / restricted SQL engine
```

- Server Components render routes and real query result/visualization data by default.
- Client components are limited to interactive leaves such as the SQL editor, selected visualization step, and query-history area.
- Zustand holds only `activeVisualizationStepId`.
- TanStack Query owns remote Query History state and talks only to Next BFF routes.
- Zod validates frontend input and external transport data. FastAPI responses are also parsed at the BFF boundary.

## Feature surface

- Mahasiswa: dashboard dinamis dari riwayat query, multi-case SQL Playground (Akademik, E-Commerce, Perpustakaan, Shared Dataset Dosen, Custom DB), modul pembelajaran + materi dosen terpublikasi, Query History, AI Tutor (lewat FastAPI `/v1/ai-tutor/ask`), IoT monitoring, dan Profile.
- Dosen: portal ringkasan live dari BFF, class shared dataset manager (CSV/SQL upload), full CRUD materi ajar (`POST`/`PUT`/`DELETE`), monitoring aktivitas & progres mahasiswa, SQL Playground, AI Tutor, Query History, IoT monitoring, dan Profile.

## Major routes

| Route | Access | Purpose |
| --- | --- | --- |
| `/login`, `/register` | Public | Authentication entry points |
| `/dashboard` | Authenticated (`requireSession`) | Learning activity/progress dashboard |
| `/dashboard/playground` | Authenticated (`requireSession`) | BFF-backed SQL Playground |
| `/dashboard/learning` | Authenticated (`requireSession`) | Curriculum modules & published lecturer materials |
| `/dashboard/learning/[slug]` | Authenticated (`requireSession`) | Module or lecturer material detail page |
| `/dashboard/query-history` | Authenticated (`requireSession`) | User query execution history |
| `/dashboard/ai-tutor` | Authenticated (`requireSession`) | Server-side AI Tutor via FastAPI `/v1/ai-tutor/ask` |
| `/dashboard/profile` | Authenticated (`requireSession`) | Session-backed profile display & update |
| `/dashboard/lecturer` | Dosen (`requireDosen`) | Live lecturer overview & shared dataset manager |
| `/dashboard/lecturer/materials` | Dosen (`requireDosen`) | Material CRUD UI |
| `/dashboard/lecturer/students` | Dosen (`requireDosen`) | Student activity monitoring UI |
| `/dashboard/lecturer/progress` | Dosen (`requireDosen`) | Student progress UI |
| `/dashboard/iot` | Authenticated (`requireSession`) | Live IoT readings monitor |

## Requirements

- Node.js 22 or later
- npm
- Optional for real integration: Python/FastAPI service in `../sqlens-backend` and PostgreSQL

## Local setup

```bash
cd SQLens-Final/sqlens-frontend
npm ci
copy .env.example .env.local
npm run dev
```

Set `SQLENS_FASTAPI_BASE_URL`, `SQLENS_BFF_SHARED_SECRET`, and `SQLENS_SESSION_SECRET` in `.env.local`, with matching backend values, to enable login, real playground execution, educational datasets, query history, AI Tutor, and dashboard activity. Never use a `NEXT_PUBLIC_` prefix for backend URLs or secrets.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Next.js development server. |
| `npm run typecheck` | Run strict TypeScript validation. |
| `npm run check` | Run Biome linting on application source. |
| `npm run format:check` | Check source formatting with Biome. |
| `npm run format` | Format source files with Biome. |
| `npm run test` | Run Vitest unit and component tests. |
| `npm run test:coverage` | Run tests and write coverage to `coverage/`. |
| `npm run build` | Create a production Next.js build. |

## Quality and deployment

- `biome.json` contains the current source lint configuration.
- `sonar-project.properties` points SonarQube at `app`, `components`, `lib`, `tests`, and `coverage/lcov.info`.
- `.github/workflows/ci.yml` runs type checking, Biome, coverage, production build, and an optional Sonar scan when repository secrets are configured.
- The app uses system font stacks, so build does not fetch Google Fonts at build time.
- The current configured Vitest coverage scope measured 95.50% statements, 83.16% branches, 98.21% functions, and 96.53% lines after Phase 10B. This is not a SonarQube project coverage result. Server-only BFF modules require separate Node/FastAPI integration coverage because Vitest's V8 remapper cannot parse them in this workspace.
- `npm run build` completed successfully on 18 September 2026. Windows may still log a non-fatal EPERM warning while updating the local `.next` prerender cache.

Before deployment (for example to Vercel), provide server-only values for the FastAPI BFF connection. A deployment URL, Core Web Vitals measurement, SonarQube Quality Gate result, and production backend availability are not included in this repository and must be verified in the target environment.

## Known limitations

- Backend educational stages support `FROM`, `JOIN` (single & multi-join), `WHERE`, `GROUP BY`, `HAVING`, `SELECT`, `ORDER BY`, `LIMIT`, and `WITH ... SELECT` CTE over the seeded study cases, lecturer shared datasets, and user custom datasets. Other valid `SELECT` statements receive a reduced truthful final-result stage.
- Dosen registration via `/register` requires a valid `inviteCode` matching the backend `LECTURER_INVITE_CODE` environment variable.
- Runtime backend/PostgreSQL and OpenRouter verification depends on local environment configuration.
- SonarQube Quality Gate, Lighthouse/Core Web Vitals, GitHub Actions execution, and deployment URL require external evidence and are not claimed by this repository.
