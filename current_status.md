# Current Status - CHẤM CÔNG (`attendance-expense-app`)

- **Last Updated**: 2026-12-18
- **Status**: Active (runs daily locally at Windows Startup on port `9000` and live on Cloudflare Workers + D1)
- **Primary Stack**: Next.js `16.2.10`, React `19.2.4`, TypeScript `5`, Tailwind CSS `4`, `framer-motion`, `better-sqlite3` (WAL mode, `data/local.db`), Cloudflare Worker (`src/worker.ts`) + D1 SQLite (`chamcong-db`), `imapflow` + `mailparser` (Gmail IMAP), `@tanstack/react-table` v8, `@dnd-kit`, `lucide-react`, Material Symbols, `exceljs`, `xlsx`, `jspdf`
- **Launch / Port**: `py start.py` (supports `--background` for Windows Startup) -> `http://localhost:9000`
- **Deploy Target**: Cloudflare Workers + Static Assets (`./out`) + D1 (`chamcong-db`, APAC) -> `https://chamcong.buiduchung2004.workers.dev` via `py deploy_cloudflare.py` (`npm run deploy:cf`)
- **Git**: Branch `main` | Remote `origin` (`https://github.com/CallMeMrPenguin/attendance-expense-app.git`) | Latest commit `da1a6e6` (2026-12-16) prior to docked sidebar + vertical Dock commit | Runtime-only local file: `data/local.db` (gitignored)

## 1. Purpose & Core Capabilities
Personal tutoring attendance, recurring weekly/monthly schedule management, tuition/cash-flow accounting, savings funds, and Gmail IMAP bank-receipt auto-classification web app. Runs locally on port `9000` with standard SQLite (`data/local.db`) so it works fully offline (including local Gmail IMAP syncing) and synchronizes bidirectionally with the live Cloudflare Workers + D1 SQLite deployment (`https://chamcong.buiduchung2004.workers.dev`).
- **Core tabs**: Dashboard (KPIs, trend chart, distribution, recent activity), Lịch trình / Schedule (month & week calendars, recurring fixed schedules with permanent next-week/next-month updates, auto-attendance, 30-day trash bin, styled multi-sheet Excel export via `exceljs`), Dòng tiền / Flow (categories, budgets, manual transactions, Vietcombank Gmail receipt import & credit-account classification, Trang account card), Quỹ tích lũy / Saving (funds, radial progress, history), and Cài đặt / Settings (teachers, sync controls, theme toggle).
- **Theme & UI**: Clean obsidian dark theme (high-contrast outlines/calendar grids) + light mode toggle; Center Manager-style docked desktop sidebar (`w-56` <-> `w-16`, floating circular edge hover chevron toggle, macOS vertical `Dock` magnification with portal tooltips when collapsed) and closeable mobile drawer (`X` + `Escape`); zero neon glows, zero nested card-in-card, zero pipe clutter, zero emojis. Admin display name is `Hùng`.

## 2. Complete File & Module Map

### Root Launchers, Cloudflare Config & Docs
- `start.py` (`350L`) & `start.bat` (`25L`) — Windows launcher (resolves `npm.cmd`, verifies `/api/version` + `/api/sync` SQLite health on port `9000`, detects stale/broken `.next/node_modules` NTFS junctions, `.build_root` mismatches, or static-export-only `.next` builds missing `/api/*` routes and auto-cleans/rebuilds `.next`, supports `--background` silent boot startup).
- `deploy_cloudflare.py` (`146L`) — One-command Cloudflare Worker + Static Assets (`./out`) + D1 deployment script with UTF-8 subprocess handling, automatic `schema.sql` application, static export deploy, and automatic step `[5/5]` restoration of the local Next.js `.next` server build.
- `wrangler.toml` (`14L`) — Cloudflare Worker `chamcong`, `main = "src/worker.ts"`, `nodejs_compat`, `[assets] directory = "./out"`, `run_worker_first = ["/api/*"]`, D1 binding `DB` (`chamcong-db`, `5035f99e-a1cc-4799-be70-0af2044a866d`).
- `schema.sql` (`198L`) — Pure standard SQLite DDL (13 tables + 26 indexes) compatible with local SQLite (`data/local.db`) and Cloudflare D1 (`chamcong-db`).
- `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `postcss.config.mjs`, `package.json`, `.env.example` — Next.js 16 build/lint config (`CLOUDFLARE_EXPORT=1` emits static export files to `./out` with `pageExtensions: ["tsx"]`; `deploy_cloudflare.py` restores the full local `.next` build afterward and `start.py` guards against export-only `.next`).
- `AGENTS.md`, `.agents/skills.json`, `current_status.md` — Agent rules, 13 allowed shared skills (including `cf-worker-d1`), and this living status file.
- **Untracked local secrets / runtime (never commit/print)**: `.env.local`, `.dev.vars`, `.wrangler/`, `.next/`, `.next-cf/`, `out/`, `data/local.db*`.
- **Stale cleanup candidates at root**: `new_session_default_rules.md` (`494L`, outdated `Center_Manager_App` copy), `RULE.md` (`65L`), empty `CLAUDE.md` (`1L`), default `README.md`.

### `src/app/` (Pages & Local API Routes) & `src/worker.ts`
- `src/worker.ts` (`698L`) — Canonical Cloudflare Worker serving `/api/*` (`db`, `sync`, `login`, `teachers`, `bank-receipts`, `bank-receipts/sync`, `schedule/export`, `version`) over D1 `env.DB` + `ASSETS` (`./out`).
- `src/app/layout.tsx` (`64L`), `globals.css` (`321L`), `page.tsx` (`466L`) — Root layout, obsidian/light CSS tokens, main dashboard shell (docked flex sidebar + scrolling main viewport).
- `src/app/login/page.tsx` (`298L`) — Login screen.
- `src/app/api/login/route.ts` (`26L`) — Local SQLite authentication endpoint.
- `src/app/api/db/route.ts` (`98L`) — Local SQLite query/mutation API backing `src/lib/sqlite-client.ts`.
- `src/app/api/sync/route.ts` (`204L`) — Bidirectional Local SQLite <-> Cloudflare D1 sync endpoint with tombstones.
- `src/app/api/teachers/route.ts` (`219L`) — Teacher roster CRUD (`POST`, `PUT`, `DELETE`).
- `src/app/api/bank-receipts/route.ts` (`303L`), `sync/route.ts` (`89L`), `sync-cron/route.ts` (`20L`) — Gmail IMAP bank receipt fetch, rule classification, and scheduled local sync routes.
- `src/app/api/schedule/export/route.ts` (`58L`) — Styled multi-sheet Excel (`.xlsx`) schedule export endpoint (`POST`).
- `src/app/api/version/route.ts` (`55L`) — Build version endpoint.
- `src/instrumentation.ts` (`3L`) — Next.js server instrumentation hook.

### `src/lib/`, `src/hooks/`, `src/context/`, `src/types/`
- `src/lib/db.ts` (`1066L`) — `better-sqlite3` singleton, WAL mode, prepared statement & query caches, auto-recovery, `VALID_TABLES` whitelist.
- `src/lib/sqlite-client.ts` (`391L`) & `sqlite-server.ts` (`325L`) — Standard SQLite browser/server query and auth helpers (replaced legacy `supabase.ts` & `supabase-server.ts`).
- `src/lib/sync-engine.ts` (`391L`) — Bidirectional sync engine (`SYNC_TABLES`), tombstones (`sync_deletions`), 30-day trash (`trash_items`), defaulting to `https://chamcong.buiduchung2004.workers.dev`.
- `src/lib/imap-service.ts` (`668L`) — Gmail IMAP listener & Vietcombank email parser (`imapflow` + `mailparser`), works standalone locally.
- `src/lib/export-schedule-excel.ts` (`789L`) — `exceljs` styled multi-sheet workbook builder (`Tổng hợp` main sheet + 1 color-themed sheet per schedule, colored canvas/banners/KPI cards, omits `Học sinh` column by default with opt-in `includeStudents` toggle, full-row red background + red strikethrough on cancelled `'Hủy'` sessions, internal hyperlinks, `SUM`/`SUMIF` totals).
- `src/lib/utils.ts` (`365L`) & `src/lib/constants/categories.ts` (`65L`) — Date/weekday math, session time helpers, default cash-flow category icons/keywords.
- `src/hooks/` — `useAuthSession.ts` (`158L`), `useBackgroundSave.ts` (`21L`), `useBankReceipts.ts` (`418L`), `useFinanceData.ts` (`817L`), `useScheduleData.ts` (`1213L`), `useSyncManager.ts` (`188L`), `useTrashBin.ts` (`250L`).
- `src/context/` — `ThemeContext.tsx` (`79L`), `ToastContext.tsx` (`81L`).
- `src/types/auth.ts` (`8L`) — `UserProfile` type.

### `src/components/`
- Shared controls & modals at root: `DataTable.tsx` (`1229L`), `EditSessionModal.tsx` (`2008L`), `AddSessionModal.tsx` (`1175L`), `ManageTeachersModal.tsx` (`726L`), `TransactionModal.tsx` (`405L`), `CalendarWeekView.tsx` (`403L`), `CalendarMonthView.tsx` (`368L`), `SettingsTab.tsx` (`352L`), `Sidebar.tsx` (`379L`), `ChangePasswordModal.tsx` (`184L`), `CustomDatePicker.tsx` (`184L`), `ConfirmModal.tsx` (`100L`), `CustomSelect.tsx` (`100L`), `MaterialSymbol.tsx` (`39L`), plus thin re-export shims (`DashboardTab.tsx`, `FlowTab.tsx`, `SavingTab.tsx`, `ScheduleTab.tsx`).
- `ui/` — `dock.tsx` (`203L`, `framer-motion` macOS vertical/horizontal Dock spring magnification + portal tooltips used by collapsed `Sidebar.tsx`).
- `dashboard/`, `flow/`, `saving/`, `schedule/`, `session-modal/`, `sync/`, `layout/` — Domain tab views, modals (`layout/AppModals.tsx`, `269L`), and sync widgets (`SyncModal.tsx` updated for Cloudflare D1; `SyncStatusBadge.tsx` supports compact collapsed rail mode).

### `data/` & `scratch/`
- `data/` — Live SQLite files (`local.db`, `local.db-wal`, `local.db-shm` — gitignored runtime), `seed_data.json`, `seed_runner.cjs` (`314L`).
- `scratch/` — **Permanent required diagnostics**: `check_db_sync.cjs` (`45L`), `check_connections.cjs` (`23L`). Historical one-off files still present: `check_income.cjs`, `diagnose_33tr.cjs`, `backup_preserved_data.json`.

## 3. Current State & Recently Completed Work
- **2026-12-16 Center Manager-style docked sidebar collapse & build-safety hardening**:
  - Added `framer-motion` and created `src/components/ui/dock.tsx` (`Dock`, `DockItem`, `DockIcon`, `DockLabel`) with spring magnification (`1 -> 1.28 -> 1`) and portal-rendered tooltips themed for obsidian dark + light mode.
  - Redesigned `src/components/Sidebar.tsx`, `src/app/page.tsx`, and `src/components/layout/AppModals.tsx` to match `Center_Manager_App`: full-height docked flex `<aside>` (`w-56` <-> `w-16`, `overflow-visible`), floating circular edge chevron pill (`-right-3 top-6`, hover-reveal), smoothly collapsing brand header text, collapsed vertical macOS Dock icon rail, and flush mobile drawer.
  - Hardened `start.py` (`has_stale_or_broken_next_build` checks `.next/server/app/api/version/route.js`) and `deploy_cloudflare.py` (step `[5/5]` restores local `.next`) so `CLOUDFLARE_EXPORT=1` static builds never leave local port `9000` missing `/api/*` routes. Deployed live to Cloudflare Workers (`https://chamcong.buiduchung2004.workers.dev`) and verified both local `http://localhost:9000` and Cloudflare return HTTP 200 across `/` and `/api/sync`.
- **2026-12-16 Cloudflare Workers + D1 migration, VPS cleanup & standard SQLite refactor**:
  - Converted `schema.sql` from PostgreSQL/Supabase RLS to pure standard SQLite DDL (13 tables, 26 indexes) compatible with both local SQLite and Cloudflare D1.
  - Replaced `src/lib/supabase.ts` and `src/lib/supabase-server.ts` with `src/lib/sqlite-client.ts` (`dbClient`) and `src/lib/sqlite-server.ts` (`getSqliteServer`) and updated all 16 imports across `src/` (0 `supabase` references remain).
  - Removed all VPS scripts/configs/guides (`auto_update.sh`, `deploy_vps.sh`, `ecosystem.config.cjs`, `fix.sh`, `install_cloudflared.sh`, `setup_tunnel.sh`, `HUONG_DAN_*`, `THONG_TIN_TRIEN_KHAI_VPS.txt`, `vps_config.json`, `.github/workflows/deploy.yml`, `scratch/vps_live_backup.json`, `backup/`) and dead VPS/diagnostic API routes (`rebuild-sqlite`, `diag`, `diagnostics`, `safe-diag`, `test-node`, `migrate`, `finance`).
  - Created Cloudflare D1 database `chamcong-db` (APAC, `5035f99e-a1cc-4799-be70-0af2044a866d`), migrated all 1,261 live records from `data/local.db`, built static export `./out` (isolated in `.next-cf`), implemented `src/worker.ts` + `wrangler.toml` + `deploy_cloudflare.py`, and deployed live to `https://chamcong.buiduchung2004.workers.dev`.
  - Verified live Cloudflare endpoints (`/`, `/api/version`, `/api/sync`, `/api/db`, `/api/bank-receipts`, `/api/schedule/export`) and verified live bidirectional sync (`Local localhost:9000 <-> Cloudflare D1`).
- **2026-12-16 sidebar closing & styled multi-sheet Excel export (`028cf53`)**: Fixed desktop sidebar collapse toggle, compact collapsed `SyncStatusBadge`, and mobile drawer close (`X` + `Escape`); added `exceljs` styled multi-sheet Schedule Excel export.
- **2026-12-16 recovery & launcher hardening (`9e94b37`)**: Rebuilt stale post-move `.next` junctions and hardened `start.py` (`is_server_healthy` checks `/api/sync`, plus `has_stale_or_broken_next_build` + `.next/.build_root`).

## 4. Known Issues, Gaps & What Is Missing
- **Monolithic modal & hook files**: `EditSessionModal.tsx` (`2008L`), `AddSessionModal.tsx` (`1175L`), `useScheduleData.ts` (`1213L`), and `DataTable.tsx` (`1229L`) are large and should be broken down further when touched.
- **Gmail IMAP sync runs locally only**: Cloudflare Workers edge runtime cannot open raw TCP IMAP sockets, so Gmail Vietcombank receipt scanning runs locally on `localhost:9000` and pushes newly synced receipts to Cloudflare D1 automatically via bidirectional sync.
- **No automated test suite**: Verification relies on `npm run build`, `py deploy_cloudflare.py`, `npm run lint`, and `node scratch/check_db_sync.cjs`.
- **Remaining non-VPS root clutter**: `new_session_default_rules.md`, `RULE.md`, 0-byte `CLAUDE.md`, default `README.md`, and historical one-off files in `scratch/` (`check_income.cjs`, `diagnose_33tr.cjs`, `backup_preserved_data.json`) remain pending user-approved cleanup.

## 5. Active Runtime, Data & Integration Dependencies
- Local port `9000` (Windows Startup via `ChamCongServer.vbs` -> `py start.py --background`, alongside `Quizizz Creator` on `7000` and `Center_Manager_App` on `8000`).
- Local SQLite runtime: `data/local.db`, `data/local.db-wal`, `data/local.db-shm` (never separate WAL/SHM from DB while running).
- Cloudflare Production: Worker `chamcong` -> `https://chamcong.buiduchung2004.workers.dev` + D1 SQLite `chamcong-db` (`5035f99e-a1cc-4799-be70-0af2044a866d`, APAC).
- Gmail IMAP credentials: `.env.local` (untracked secret — never stage/commit/print).
- Permanent diagnostic scripts that must NOT be deleted: `scratch/check_db_sync.cjs`, `scratch/check_connections.cjs`.

## 6. Immediate Next Steps / Open Decisions
- Optional: bind a custom domain/route (e.g. `chamcong.<your-domain>`) to the Cloudflare Worker `chamcong` if desired instead of `chamcong.buiduchung2004.workers.dev`.
- Optional: configure `SYNC_SECRET` via `npx wrangler secret put SYNC_SECRET` (matching `.env.local`) for production sync hardening.
- Optional: remove remaining non-VPS stale files (`new_session_default_rules.md`, `RULE.md`, empty `CLAUDE.md`) once approved.

## 7. Recent Change Log
- 2026-12-18: Enabled shared `info-extraction` skill in `.agents/skills.json` and `AGENTS.md` (paired with universal `.agents/rules/file-size-limits.md`).
- 2026-12-16: Replaced floating-card sidebar with Center Manager-style docked flex sidebar (`w-56` <-> `w-16`), hover-reveal floating edge chevron toggle, and `framer-motion` macOS vertical `Dock` magnification (`src/components/ui/dock.tsx`, `src/components/Sidebar.tsx`, `src/app/page.tsx`, `src/components/layout/AppModals.tsx`); hardened `start.py` and `deploy_cloudflare.py` so `CLOUDFLARE_EXPORT=1` static exports never break local `.next` `/api/*` routes; redeployed live to Cloudflare and restarted local server on port `9000`.
- 2026-12-16 (`da1a6e6`): Fixed real login/logout flow (`useAuthSession.ts`, `src/app/login/page.tsx`, `src/app/page.tsx`): localhost auto-signs in unless user explicitly clicks `Đăng xuất`, clicking `Đăng xuất` cleanly signs out to `/login` for account switching, public Cloudflare requires one-time sign-in per browser, removed leftover forced-dark theme override, and normalized Sidebar admin display name to `Hùng`.
- 2026-12-16 (`9913f74`): Updated Schedule Excel export to omit the `Học sinh` column by default (with split-button opt-in checkbox in `ScheduleTab.tsx`), highlight entire cancelled (`Hủy`) rows in red with full-row strikethrough, fixed `next.config.ts` static export `distDir: "out"` so fresh assets upload cleanly to Cloudflare without touching local `.next/`, and re-deployed to `https://chamcong.buiduchung2004.workers.dev`.
- 2026-12-16 (`4fdb924`, `159c994`): Migrated `CHẤM CÔNG` to Cloudflare Workers + D1 SQLite (`https://chamcong.buiduchung2004.workers.dev`, `chamcong-db` with 1,261 live rows), removed all VPS scripts/configs/workflows/dead routes, replaced `supabase*.ts` shims with standard `sqlite-client.ts`/`sqlite-server.ts`, converted `schema.sql` to standard SQLite DDL, and verified bidirectional Local <-> Cloudflare sync.
- 2026-12-16 (`028cf53`): Fixed desktop sidebar collapse toggle, compact collapsed `SyncStatusBadge`, and mobile drawer close (`X` + `Escape`); added `exceljs` styled multi-sheet schedule Excel export.
- 2026-12-16 (`9e94b37`): Fixed broken post-move `.next/node_modules` NTFS junctions and hardened `start.py` to detect stale `.next` builds and verify SQLite health on startup.
- 2026-12-13 (`fe6f1c9`, `c00a92b`): Updated `AGENTS.md`, added `.agents/skills.json` and `current_status.md`, and updated workspace relocation path (`Mr.P Projects`).
- 2026-12-02 (`79dcd81`, `ecc560c`): Fixed admin display name (`Hùng`) and boosted dark-theme outlines, borders, and calendar grid contrast.
