<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This repo runs Next.js `16.2.10`, which includes breaking changes relative to older Next.js conventions. Check `node_modules/next/dist/docs/` before relying on unfamiliar Next.js APIs and heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# CHẤM CÔNG (`attendance-expense-app`)

Personal tutoring attendance, recurring schedule, tuition/cash-flow, savings fund, and Gmail IMAP bank-receipt tracking app running locally on SQLite with bidirectional sync to Cloudflare Workers + D1 SQLite.

## 1. Quick Facts
- **Archetype**: Full-stack local + Cloudflare Workers Next.js web app (Local SQLite + Cloudflare D1 SQLite)
- **Stack**: Next.js `16.2.10`, React `19.2.4`, TypeScript `5`, Tailwind CSS `4`, `better-sqlite3` (`data/local.db`), Cloudflare Worker (`src/worker.ts`) + D1 (`chamcong-db`), `imapflow` + `mailparser`, `@tanstack/react-table` v8, `@dnd-kit`, `lucide-react`, Material Symbols font, `exceljs`, `xlsx`, `jspdf`
- **Entrypoint / Launch**: `py start.py` (supports `--background` for silent Windows boot startup; auto-resolves `npm.cmd`)
- **Local Port**: `9000` (runs at Windows Startup via `ChamCongServer.vbs` alongside `Quizizz Creator` on `7000` and `Center_Manager_App` on `8000`)
- **Deploy Target**: Cloudflare Workers + Static Assets (`./out`) + D1 (`chamcong-db`) -> `https://chamcong.buiduchung2004.workers.dev` via `py deploy_cloudflare.py` (or `npm run deploy:cf`)
- **Git Remote**: `origin` -> `https://github.com/CallMeMrPenguin/attendance-expense-app.git` (`main`)
- **Status**: Active

## 2. Architecture Map
- `src/app/` — App Router entry (`page.tsx`, `layout.tsx`, `globals.css`, `login/`, `api/`). When `CLOUDFLARE_EXPORT=1`, `next.config.ts` compiles `.tsx` pages directly into `./out` (`distDir: "out"`) without clobbering local `.next/`.
- `src/worker.ts` — Canonical Cloudflare Worker (`nodejs_compat`) serving `/api/*` (`db`, `sync`, `login`, `teachers`, `bank-receipts`, `bank-receipts/sync`, `schedule/export`, `version`) backed by D1 binding `DB` (`chamcong-db`) plus `ASSETS` static export (`./out`).
- `src/lib/db.ts` — Local SQLite (`better-sqlite3`, WAL mode) singleton, statement/query caching, auto-recovery, and `VALID_TABLES` whitelist.
- `src/lib/sqlite-client.ts` & `src/lib/sqlite-server.ts` — Standard SQLite client/server query & auth helpers (browser calls `/api/db` seamlessly on both Local SQLite and Cloudflare D1; server routes use local `better-sqlite3`).
- `src/lib/sync-engine.ts` — Bidirectional Local SQLite <-> Cloudflare D1 sync with tombstone tracking (`sync_deletions`) and 30-day trash bin (`trash_items`).
- `src/lib/imap-service.ts` — Gmail IMAP bank-receipt scanner (runs standalone locally even when cloud is offline; synced receipts push to Cloudflare D1 automatically).
- `src/lib/export-schedule-excel.ts` — `exceljs` multi-sheet styled schedule exporter (`Tổng hợp` main sheet + one color-themed sheet per class/schedule), shared by both local `/api/schedule/export` and Cloudflare Worker `src/worker.ts`.
- `src/hooks/` — `useAuthSession`, `useBackgroundSave`, `useBankReceipts`, `useFinanceData`, `useScheduleData`, `useSyncManager`, `useTrashBin`.
- `src/context/` — `ThemeContext.tsx` (light/dark toggle), `ToastContext.tsx`.
- `src/components/` — Subfolders (`dashboard/`, `flow/`, `layout/`, `saving/`, `schedule/`, `session-modal/`, `sync/`) plus shared controls (`DataTable.tsx`, `CustomDatePicker.tsx`, `CustomSelect.tsx`, `ConfirmModal.tsx`, `MaterialSymbol.tsx`) and modals (`EditSessionModal.tsx`, `AddSessionModal.tsx`, `ManageTeachersModal.tsx` — extract new sub-pieces into subfolders rather than inflating them).
- `data/` — Live SQLite runtime (`local.db`, `local.db-shm`, `local.db-wal`), `seed_data.json`, `seed_runner.cjs`.
- `scratch/` — Houses permanent diagnostic scripts (`check_db_sync.cjs`, `check_connections.cjs`).
- Root ops & schema — `start.py`, `start.bat`, `deploy_cloudflare.py`, `wrangler.toml`, `schema.sql` (standard SQLite DDL compatible with both local SQLite and Cloudflare D1).

## 3. Skill & Rule Governance
- **Allowed (General)**: `project-architect`, `folder-organizer`, `info-extraction`, `code-review`, `simplify-code`, `perf-opt`, `security-audit`, `diff-review`
- **Allowed (Stack / Domain)**: `ui-standards`, `cf-worker-d1`, `react-patterns`, `react-perf`, `react-transitions`, `web-ui-audit`
- **Disallowed**: `postgres-sql` (app uses standard SQLite locally and Cloudflare D1 SQLite in production), `vercel-deploy` (deploys to Cloudflare Workers + D1), `playwright-tool`, `scroll-landing`, `humanize-prose`, `docx-pywin32-only`, and domain exam/quiz skills.
- **Shared Rule Overrides**:
  - **Clean obsidian dark + light mode toggle**: do **not** reintroduce the legacy neon-glow indigo space aesthetic (`#5c36f5` glows), pipe (`|`) separators, nested card-in-card layouts, or filler copy.
  - Keep dark-theme outlines, element borders, and calendar grids clearly high-contrast and distinguishable, and ensure light mode remains crisp and legible.
  - Preserve the no-`localStorage` rule for persistent app/financial records (UI preferences like sidebar pin/theme remain in `localStorage`).

## 4. Non-Negotiable Domain & Data Invariants
- **Admin display name**: `Hùng` (not `Hưng`).
- **Persistence & offline resilience**:
  - Never persist application or financial records in browser `localStorage`; read/write strictly through SQLite (`/api/db`, local `data/local.db` or Cloudflare D1 `chamcong-db`) and `sync-engine.ts`.
  - Keep local Gmail IMAP receipt syncing (`src/lib/imap-service.ts`) functional standalone in local mode when cloud is unreachable.
  - Preserve credit account number matching (unique per bank account) for receipt auto-classification rather than matching ambiguous beneficiary names.
  - Preserve batch transactions, tombstone deletions (`sync_deletions`), 30-day trash bin (`trash_items`), and `updated_at` LWW conflict ordering.
  - Never guess schema columns, indexes, or row counts — inspect `data/local.db` or `schema.sql` directly using a diagnostic script.
- **Schedule logic**:
  - Adding a fixed/recurring schedule must generate all matching weeks of the month consistently and honor normalized template keys across inline rename and modal edits.
  - When editing a recurring schedule, modal Save/Close must never jam, and permanent updates ("effective next week" / "effective next month") must persist across month rollovers instead of reverting to stale templates.
  - Auto-attendance for due/past non-cancelled sessions must remain accurate across week/month views.
- **Permanent `scratch/` diagnostics & execution rules**:
  - **Never delete** `scratch/check_db_sync.cjs` or `scratch/check_connections.cjs`.
  - After changing database tables, schema, or sync behavior, execute `scratch/check_db_sync.cjs` (or a temporary script that you run yourself and delete afterward) rather than pasting commands in chat for the user to run.
  - **Scratch browser restriction**: Scratch test scripts must **not** launch a browser to capture images or override user control.
- **Tables & UI**: All data tables must use `src/components/DataTable.tsx` (TanStack Table, 20 rows/page, no row-count dropdown). Use Google Material Symbols where established (`currency_exchange` for Dòng tiền, `finance_mode` for Quỹ tích lũy, `monitoring` for Thu nhập dự kiến). Truncate displayed calculated figures to 1 decimal place without rounding; record missing numeric fields as `null`, never `0`.
- **Do not read `new_session_default_rules.md`**: It is a stale copy from `Center_Manager_App` (kept pending user-approved deletion).

## 5. Folder Placement & Target Tree
- Full blueprint: [project-trees.md](../.agents/skills/folder-organizer/references/project-trees.md).
- Protected live paths: `start.py` (Windows Startup), `wrangler.toml` (`database_id`), `data/local.db` + `-wal` + `-shm`, `scratch/check_db_sync.cjs`, `scratch/check_connections.cjs`.
- **Secrets & generated runtime artifacts (never stage, commit, or print)**: `.env.local`, `.dev.vars`, `.wrangler/`, `.next/`, `.next-cf/`, `out/`, `data/local.db*`.
- Write new one-off debug scripts to the conversation scratch folder (or clean them immediately if run inside `scratch/`).

## 6. Verification Checklist (PowerShell 5.1)
1. Local production build: `npm run build` (0 TypeScript/Next.js errors).
2. Cloudflare static build + deploy (when changing frontend/worker/schema): `py deploy_cloudflare.py` (uses `CLOUDFLARE_EXPORT=1`, `distDir: "out"`, outputs `./out`, runs `wrangler deploy`).
3. Lint modified areas: `npm run lint` (when editing TS/TSX).
4. If DB or sync code changed: run `node scratch/check_db_sync.cjs` and verify clean output.
5. Git: after every verified change, update `current_status.md`, stage modified tracked files explicitly (`git add <files>` — never stage `.env.local`, `.dev.vars`, `.wrangler/`, or `data/local.db*`), commit, and automatically push to `origin main`.

## 7. Session Handoff (`current_status.md`) & Context Updates
- **Always read [current_status.md](./current_status.md)** at the start of every new conversation before making edits.
- **Always update [current_status.md](./current_status.md)** after every code, schema, sync, config, or doc change (keeping file map, state, gaps, and changelog current).
- When modifying Worker bindings, D1 schema, or UI/schedule rules, follow `project-architect` to update this file and `.agents/skills.json`.
