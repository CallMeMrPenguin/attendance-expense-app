<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This repo runs Next.js `16.2.10`, which includes breaking changes relative to older Next.js conventions. Check `node_modules/next/dist/docs/` before relying on unfamiliar Next.js APIs and heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# CHẤM CÔNG (`attendance-expense-app`)

Personal tutoring attendance, recurring schedule, tuition/cash-flow, savings fund, and Gmail IMAP bank-receipt tracking app running locally on SQLite with bidirectional sync to the production VPS.

## 1. Quick Facts
- **Archetype**: Full-stack local + VPS Next.js web app (SQLite + custom sync, NOT hosted Supabase)
- **Stack**: Next.js `16.2.10`, React `19.2.4`, TypeScript `5`, Tailwind CSS `4`, `better-sqlite3` (`data/local.db`), `imapflow` + `mailparser`, `@tanstack/react-table` v8, `@dnd-kit`, `lucide-react`, Material Symbols font, `xlsx`, `jspdf`
- **Entrypoint / Launch**: `py start.py` (supports `--background` for silent Windows boot startup; auto-resolves `npm.cmd`)
- **Local Port**: `9000` (runs at Windows Startup via `ChamCongServer.vbs` alongside `Quizizz Creator` on `7000` and `Center_Manager_App` on `8000`)
- **Deploy Target**: Linux VPS (`chamcong.upkidscentermanager.io.vn`) via `.github/workflows/deploy.yml` running `bash auto_update.sh` on every push to `main`
- **Git Remote**: `origin` -> `https://github.com/CallMeMrPenguin/attendance-expense-app.git` (`main`, **auto-deploys to VPS on push**)
- **Status**: Active

## 2. Architecture Map
- `src/app/` — App Router entry (`page.tsx`, `layout.tsx`, `globals.css`, `login/`, `api/`).
- `src/lib/db.ts` — Local SQLite (`better-sqlite3`, WAL mode) singleton, statement/query caching, auto-recovery, and `VALID_TABLES` whitelist.
- `src/lib/supabase.ts` & `src/lib/supabase-server.ts` — **Local compatibility query-builder shims** (the app migrated off hosted Supabase to SQLite + VPS sync; filenames remain for import compatibility).
- `src/lib/sync-engine.ts` — Bidirectional local <-> VPS sync with tombstone tracking (`sync_deletions`), 30-day trash bin (`trash_items`), and DNS fallback wrapper for `*.upkidscentermanager.io.vn`.
- `src/lib/imap-service.ts` — Gmail IMAP bank-receipt scanner (must work reliably when running locally even if the web/VPS host is unreachable).
- `src/hooks/` — `useAuthSession`, `useBackgroundSave`, `useBankReceipts`, `useFinanceData`, `useScheduleData` (47.4 KB), `useSyncManager`, `useTrashBin`.
- `src/context/` — `ThemeContext.tsx` (light/dark toggle), `ToastContext.tsx`.
- `src/components/` — Subfolders (`dashboard/`, `flow/`, `layout/`, `saving/`, `schedule/`, `session-modal/`, `sync/`) plus shared controls (`DataTable.tsx`, `CustomDatePicker.tsx`, `CustomSelect.tsx`, `ConfirmModal.tsx`, `MaterialSymbol.tsx`) and modals (`EditSessionModal.tsx` 85.6 KB, `AddSessionModal.tsx` 49.1 KB, `ManageTeachersModal.tsx` 30.7 KB — extract new sub-pieces into subfolders rather than inflating them).
- `data/` — Live SQLite runtime (`local.db`, `local.db-shm`, `local.db-wal`), `seed_data.json`, `seed_runner.cjs`.
- `scratch/` — Houses permanent diagnostic scripts (`check_db_sync.cjs`, `check_connections.cjs`).
- Root ops scripts & docs — `auto_update.sh`, `deploy_vps.sh`, `ecosystem.config.cjs`, `fix.sh`, `install_cloudflared.sh`, `setup_tunnel.sh`, `schema.sql`, `HUONG_DAN_*.md`.

## 3. Skill & Rule Governance
- **Allowed (General)**: `project-architect`, `folder-organizer`, `code-review`, `simplify-code`, `perf-opt`, `security-audit`, `diff-review`
- **Allowed (Stack / Domain)**: `ui-standards`, `react-patterns`, `react-perf`, `react-transitions`, `web-ui-audit`
- **Disallowed**: `postgres-sql` (app uses SQLite `better-sqlite3`, not hosted Postgres/Supabase — only filenames remain `supabase*.ts`), `vercel-deploy` (deploys to VPS via SSH + `auto_update.sh`), `cf-worker-d1` (uses VPS, only Tunnel for ingress), `playwright-tool`, `scroll-landing`, `humanize-prose`, `docx-pywin32-only`, and domain exam/quiz skills.
- **Shared Rule Overrides**:
  - **Clean obsidian dark + light mode toggle** (commit `8d3a6cd`, `c6d9941`, `ecc560c`): do **not** reintroduce the legacy neon-glow indigo space aesthetic (`#5c36f5` glows), pipe (`|`) separators, nested card-in-card layouts, or filler copy from legacy global templates or other repos.
  - Keep dark-theme outlines, element borders, and calendar grids clearly high-contrast and distinguishable (not washed-out dark-on-dark), and ensure light mode remains crisp and legible.
  - Supersedes older `AGENTS.md` instruction that data lives in hosted Supabase; **do** preserve the no-`localStorage` rule for persistent app/financial records.

## 4. Non-Negotiable Domain & Data Invariants
- **Admin display name**: `Hùng` (not `Hưng`).
- **Persistence & offline resilience**:
  - Never persist application or financial records in browser `localStorage`; read/write strictly through the SQLite-backed API and `sync-engine.ts`.
  - Keep local Gmail IMAP receipt syncing (`src/lib/imap-service.ts`) functional standalone in local mode when the remote VPS is down.
  - Preserve credit account number matching (unique per bank account) for receipt auto-classification rather than matching ambiguous beneficiary names.
  - Preserve batch transactions, tombstone deletions (`sync_deletions`), 30-day trash bin (`trash_items`), `updated_at` ordering, and the DNS fallback wrapper in `src/lib/sync-engine.ts`.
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
- Protected live paths: `start.py` (Windows Startup), `auto_update.sh` (invoked directly by `.github/workflows/deploy.yml`), `data/local.db` + `-wal` + `-shm`, `scratch/check_db_sync.cjs`, `scratch/check_connections.cjs`.
- **Secrets (never stage, commit, or print)**: `.env.local`, `vps_config.json` (canonical copy; supersedes duplicate at parent root), `THONG_TIN_TRIEN_KHAI_VPS.txt`.
- Write new one-off debug scripts to the conversation scratch folder (or clean them immediately if run inside `scratch/`).

## 6. Verification Checklist (PowerShell 5.1)
1. Production build: `npm run build` (0 TypeScript/Next.js errors).
2. Lint modified areas: `npm run lint` (when editing TS/TSX).
3. If DB or sync code changed: run `node scratch/check_db_sync.cjs` and verify clean output (no browser-opening capture scripts).
4. Git: after every verified change, update `current_status.md`, stage modified tracked files explicitly (`git add <files>` — never stage `vps_config.json`, `.env.local`, or live SQLite WAL files), commit, and automatically push to `origin main` (ensure `npm run build` passed first when app code changed, since push triggers `.github/workflows/deploy.yml` on the live VPS).

## 7. Session Handoff (`current_status.md`) & Context Updates
- **Always read [current_status.md](./current_status.md)** at the start of every new conversation before making edits.
- **Always update [current_status.md](./current_status.md)** after every code, schema, sync, config, or doc change (keeping file map, state, gaps, and changelog current).
- When modifying sync architecture, moving deploy scripts into `deploy/` (updating `deploy.yml` in lockstep), or changing UI/schedule rules, follow `project-architect` to update this file and `.agents/skills.json`.
