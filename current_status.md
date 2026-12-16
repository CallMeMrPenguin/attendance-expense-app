# Current Status - CHẤM CÔNG (`attendance-expense-app`)

- **Last Updated**: 2026-12-16
- **Status**: Active (runs daily locally at Windows Startup and live on VPS)
- **Primary Stack**: Next.js `16.2.10`, React `19.2.4`, TypeScript `5`, Tailwind CSS `4`, `better-sqlite3` (WAL mode, `data/local.db`), `imapflow` + `mailparser` (Gmail IMAP), `@tanstack/react-table` v8, `@dnd-kit`, `lucide-react`, Material Symbols, `exceljs`, `xlsx`, `jspdf`
- **Launch / Port**: `py start.py` (supports `--background` for Windows Startup) -> `http://localhost:9000`
- **Deploy Target**: Linux VPS (`chamcong.upkidscentermanager.io.vn`) via `.github/workflows/deploy.yml` running `bash auto_update.sh` on every push to `main`
- **Git**: Branch `main` | Remote `origin` (`https://github.com/CallMeMrPenguin/attendance-expense-app.git`) | Latest commit `9e94b37` (2026-12-16) prior to sidebar + schedule Excel export commit | Runtime-only local modification: `data/local.db` (never staged)

## 1. Purpose & Core Capabilities
Personal tutoring attendance, recurring weekly/monthly schedule management, tuition/cash-flow accounting, savings funds, and Gmail IMAP bank-receipt auto-classification web app. Runs locally on port `9000` with SQLite (`data/local.db`) so it works fully offline (including local Gmail IMAP syncing when the web/VPS host is unreachable) and synchronizes bidirectionally with the production VPS instance.
- **Core tabs**: Dashboard (KPIs, trend chart, distribution, recent activity), Lịch trình / Schedule (month & week calendars, recurring fixed schedules with permanent next-week/next-month updates, auto-attendance, 30-day trash bin, styled multi-sheet Excel export via `exceljs`), Dòng tiền / Flow (categories, budgets, manual transactions, Vietcombank Gmail receipt import & credit-account classification, Trang account card), Quỹ tích lũy / Saving (funds, radial progress, history), and Cài đặt / Settings (teachers, sync controls, theme toggle).
- **Theme & UI**: Clean obsidian dark theme (high-contrast outlines/calendar grids) + light mode toggle; zero neon glows, zero nested card-in-card, zero pipe clutter, zero emojis. Admin display name is `Hùng`.

## 2. Complete File & Module Map

### Root Launchers, Ops Scripts & Config
- `start.py` (`342L`) & `start.bat` (`25L`) — Windows launcher (resolves `npm.cmd`, verifies `/api/version` + `/api/sync` SQLite health on port `9000`, detects stale/broken `.next/node_modules` NTFS junctions or `.build_root` mismatches after folder moves and auto-cleans/rebuilds `.next`, supports `--background` silent boot startup).
- `auto_update.sh` (`143L`) — VPS auto-update script executed by `.github/workflows/deploy.yml` on push to `main`.
- `deploy_vps.sh` (`150L`), `ecosystem.config.cjs` (`26L`), `fix.sh` (`78L`), `install_cloudflared.sh` (`59L`), `setup_tunnel.sh` (`59L`) — VPS provisioning, PM2 config, and Cloudflare Tunnel setup scripts.
- `.github/workflows/deploy.yml` — GitHub Actions SSH auto-deploy workflow triggered on push to `main`.
- `schema.sql` (`273L`) — Reference database schema (tables mirror SQLite `VALID_TABLES`).
- `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `postcss.config.mjs`, `package.json`, `.env.example` — Next.js 16 build/lint config.
- `HUONG_DAN_DEPLOY_VPS.md`, `HUONG_DAN_TAI_SU_DUNG_VPS.md`, `README.md` — VPS deployment guides and default Next.js README.
- `AGENTS.md`, `.agents/skills.json`, `current_status.md` — Agent rules, 12 allowed shared skills, and this living status file.
- **Untracked secrets / server info (never commit/print)**: `.env.local`, `vps_config.json` (canonical copy), `THONG_TIN_TRIEN_KHAI_VPS.txt`.
- **Stale cleanup candidates at root**: `new_session_default_rules.md` (`494L`, outdated `Center_Manager_App` copy), `RULE.md` (`65L`), empty `CLAUDE.md` (`1L`).

### `src/app/` (Pages & API Routes)
- `src/app/layout.tsx` (`64L`), `globals.css` (`321L`), `page.tsx` (`458L`) — Root layout, obsidian/light CSS tokens, main dashboard shell.
- `src/app/login/page.tsx` (`298L`) — Login screen.
- `src/app/api/login/route.ts` (`26L`) — Authentication endpoint.
- `src/app/api/db/route.ts` (`98L`) — Local SQLite query/mutation API backing `src/lib/supabase.ts`.
- `src/app/api/sync/route.ts` (`204L`) — Bidirectional local <-> VPS sync endpoint with tombstones.
- `src/app/api/finance/route.ts` (`282L`) — Aggregated financial dataset GET/POST API.
- `src/app/api/teachers/route.ts` (`219L`) — Teacher roster CRUD (`POST`, `PUT`, `DELETE`).
- `src/app/api/schedule/export/route.ts` (`58L`) — Styled multi-sheet Excel (`.xlsx`) schedule export endpoint (`POST`).
- `src/app/api/bank-receipts/route.ts` (`303L`), `sync/route.ts` (`89L`), `sync-cron/route.ts` (`20L`) — Gmail IMAP bank receipt fetch, rule classification, and scheduled sync routes.
- `src/app/api/migrate/route.ts` (`104L`), `rebuild-sqlite/route.ts` (`47L`) — Migration and SQLite recovery/rebuild routes.
- `src/app/api/diag/route.ts`, `diagnostics/route.ts`, `safe-diag/route.ts`, `test-node/route.ts`, `version/route.ts` — Health, diagnostics, and version inspection endpoints.
- `src/instrumentation.ts` (`3L`) — Next.js server instrumentation hook.

### `src/lib/`, `src/hooks/`, `src/context/`, `src/types/`
- `src/lib/db.ts` (`1066L`) — `better-sqlite3` singleton, WAL mode, prepared statement & query caches, auto-recovery, `VALID_TABLES` whitelist.
- `src/lib/supabase.ts` (`529L`) & `supabase-server.ts` (`440L`) — **Local SQLite compatibility query-builder shims** (kept under original filenames for import compatibility after migrating off hosted Supabase).
- `src/lib/sync-engine.ts` (`420L`) — Bidirectional sync engine (`SYNC_TABLES`), tombstones (`sync_deletions`), 30-day trash (`trash_items`), and automatic DNS fallback wrapper for `*.upkidscentermanager.io.vn`.
- `src/lib/imap-service.ts` (`668L`) — Gmail IMAP listener & Vietcombank email parser (`imapflow` + `mailparser`), works standalone locally.
- `src/lib/export-schedule-excel.ts` (`723L`) — `exceljs` styled multi-sheet workbook builder (`Tổng hợp` main sheet + 1 color-themed sheet per schedule, colored canvas/banners/KPI cards, semantic status fills, internal hyperlinks, `SUM`/`SUMIF` totals).
- `src/lib/utils.ts` (`365L`) & `src/lib/constants/categories.ts` (`65L`) — Date/weekday math, session time helpers, default cash-flow category icons/keywords.
- `src/hooks/` — `useAuthSession.ts` (`158L`), `useBackgroundSave.ts` (`21L`), `useBankReceipts.ts` (`418L`), `useFinanceData.ts` (`817L`), `useScheduleData.ts` (`1213L`), `useSyncManager.ts` (`188L`), `useTrashBin.ts` (`250L`).
- `src/context/` — `ThemeContext.tsx` (`79L`), `ToastContext.tsx` (`81L`).
- `src/types/auth.ts` (`8L`) — `UserProfile` type.

### `src/components/`
- Shared controls & modals at root: `DataTable.tsx` (`1229L`), `EditSessionModal.tsx` (`2008L`), `AddSessionModal.tsx` (`1175L`), `ManageTeachersModal.tsx` (`726L`), `TransactionModal.tsx` (`405L`), `CalendarWeekView.tsx` (`403L`), `CalendarMonthView.tsx` (`368L`), `SettingsTab.tsx` (`352L`), `Sidebar.tsx` (`242L`), `ChangePasswordModal.tsx` (`184L`), `CustomDatePicker.tsx` (`184L`), `ConfirmModal.tsx` (`100L`), `CustomSelect.tsx` (`100L`), `MaterialSymbol.tsx` (`39L`), plus thin re-export shims (`DashboardTab.tsx`, `FlowTab.tsx`, `SavingTab.tsx`, `ScheduleTab.tsx`).
- `dashboard/` — `DashboardTab.tsx`, `DashboardMetricCards.tsx`, `DashboardTrendChart.tsx`, `DashboardDistributionSection.tsx`, `RecentActivityFeed.tsx`, `dashboard-constants.ts`.
- `flow/` — `FlowTab.tsx`, `FlowSummaryCards.tsx`, `FlowCategoryGrid.tsx`, `FlowDonutCharts.tsx`, `FlowTransactionsSection.tsx`, `ReceiptClassifyModal.tsx`, `AddCategoryModal.tsx`, `EditCategoryModal.tsx`, `EditTransactionModal.tsx`, `IconPickerPopover.tsx`, `MonthPickerDropdown.tsx`, `TrangAccountCard.tsx`, `TrangBalanceModal.tsx`, `flow-constants.tsx`.
- `saving/` — `SavingTab.tsx`, `SavingFundCards.tsx`, `SavingTransactionModal.tsx`, `SavingsHistorySection.tsx`, `RadialProgress.tsx`, `SleekDonutChart.tsx`, `saving-types.ts`.
- `schedule/` — `ScheduleTab.tsx`, `ScheduleHeader.tsx`, `ScheduleDetailModal.tsx`, `ScheduleStatsView.tsx`, `DeleteScheduleModal.tsx`, `TrashModal.tsx`.
- `session-modal/` — `SessionRecurringConfigsSection.tsx`, `SessionStudentRosterSection.tsx`, `SessionOverlapDeleteModals.tsx`.
- `sync/` — `SyncModal.tsx`, `SyncStatusBadge.tsx`.
- `layout/` — `AppModals.tsx`, `MobileHeader.tsx`.

### `data/`, `scratch/`, `backup/`
- `data/` — Live SQLite files (`local.db`, `local.db-wal`, `local.db-shm` — gitignored runtime), `seed_data.json`, `seed_runner.cjs` (`314L`).
- `scratch/` — **Permanent required diagnostics**: `check_db_sync.cjs` (`45L`), `check_connections.cjs` (`23L`). One-off historical files still present: `check_income.cjs`, `diagnose_33tr.cjs`, `backup_preserved_data.json`, `vps_live_backup.json`.
- `backup/` — Legacy API route backups (`backup/api/data/teachers/route.ts`, `backup/api/sessions/route.ts`).

## 3. Current State & Recently Completed Work
- Local SQLite + VPS bidirectional sync (0ms tombstone/conflict cleanup + DNS fallback), 30-day trash bin, standalone local Gmail IMAP receipt syncing, recurring schedule template normalization with permanent next-week/next-month edit options, silent `--background` Windows Startup launch on port `9000`, obsidian dark + light mode toggle with boosted outlines, and admin name fix (`Hùng`) are all live on `main`.
- **2026-12-16 recovery & launcher hardening (`9e94b37`)**: Rebuilt stale post-move `.next` junctions (`better-sqlite3-*`, `pino-*`) and hardened `start.py` (`is_server_healthy` checks `/api/sync`, plus `has_stale_or_broken_next_build` + `.next/.build_root`).
- **2026-12-16 sidebar closing & styled multi-sheet Excel export**: Fixed desktop sidebar collapse toggle (`PanelLeftClose`/`PanelLeftOpen` in `Sidebar.tsx`, removed fighting hover auto-expand in `page.tsx`, added compact icon-only collapsed mode in `SyncStatusBadge.tsx`), fixed blocked mobile drawer close button (`X` now renders cleanly inside `Sidebar.tsx` header + `Escape` key handler in `page.tsx`), and implemented styled multi-sheet Schedule Excel export (`exceljs`, `src/lib/export-schedule-excel.ts`, `POST /api/schedule/export`, `Xuất Excel` toolbar button in `ScheduleTab.tsx`) with a colored `Tổng hợp` master sheet + one color-themed sheet per schedule/class.

## 4. Known Issues, Gaps & What Is Missing
- **Monolithic modal & hook files**: `EditSessionModal.tsx` (`2008L`), `AddSessionModal.tsx` (`1175L`), `useScheduleData.ts` (`1213L`), and `DataTable.tsx` (`1229L`) are large and should be broken down further when touched.
- **Misleading legacy filenames**: `src/lib/supabase.ts` and `supabase-server.ts` actually talk to local SQLite/API, not Supabase (keep noted so new agents never try to install Postgres/Supabase packages).
- **No automated test suite**: Verification relies on `npm run build`, `npm run lint`, and `node scratch/check_db_sync.cjs`.
- **Diagnostic routes exposed in `src/app/api/`**: Multiple debug endpoints (`diag`, `diagnostics`, `safe-diag`, `test-node`, `rebuild-sqlite`) remain in `src/app/api/`; confirm auth/access protection if exposed publicly on VPS.
- **CI triggers on docs-only pushes**: `.github/workflows/deploy.yml` runs on every push to `main` without `paths-ignore`, so pushing `AGENTS.md` or `current_status.md` will trigger a VPS rebuild unless `paths-ignore` is added or commits are batched with code changes.
- **Root clutter**: 5 shell scripts, stale `new_session_default_rules.md`, duplicate `RULE.md`, 0-byte `CLAUDE.md`, legacy `backup/`, and one-off JSON/JS files in `scratch/` remain pending approved cleanup. Also default `create-next-app` `README.md` has never been replaced with project documentation.

## 5. Active Runtime, Data & Integration Dependencies
- Port `9000` (Windows Startup via `ChamCongServer.vbs` -> `py start.py --background`, alongside `Quizizz Creator` on `7000` and `Center_Manager_App` on `8000`; workspace relocated to `C:\Users\ACER\Desktop\Mr.P Projects\CHẤM CÔNG` on `2026-12-13`).
- Local SQLite runtime: `data/local.db`, `data/local.db-wal`, `data/local.db-shm` (never separate WAL/SHM from DB while running).
- Remote VPS sync endpoint: `chamcong.upkidscentermanager.io.vn` (Cloudflare Tunnel + PM2).
- Gmail IMAP credentials & VPS settings: `.env.local`, `vps_config.json`, `THONG_TIN_TRIEN_KHAI_VPS.txt` (all untracked secrets — never stage/commit/print).
- Permanent diagnostic scripts that must NOT be deleted: `scratch/check_db_sync.cjs`, `scratch/check_connections.cjs`.

## 6. Immediate Next Steps / Open Decisions
- Decide whether to add `paths-ignore` (`*.md`, `.agents/**`) to `.github/workflows/deploy.yml` before committing `AGENTS.md`, `.agents/`, and `current_status.md` to `origin main`.
- Decide whether to execute safe root cleanup (remove stale `new_session_default_rules.md`, `RULE.md`, empty `CLAUDE.md`, old `backup/`, and archive one-off `scratch/*.json` snapshots).
- Audit public protection on `src/app/api/rebuild-sqlite` and `diag*` routes on the VPS deployment.

## 7. Recent Change Log
- 2026-12-16: Fixed desktop sidebar collapse toggle, compact collapsed `SyncStatusBadge`, and mobile drawer close (`X` + `Escape`); added `exceljs` styled multi-sheet schedule Excel export (`Tổng hợp` + per-schedule colored sheets) via `/api/schedule/export` and `ScheduleTab.tsx`.
- 2026-12-16 (`9e94b37`): Fixed broken post-move `.next/node_modules` NTFS junctions (`better-sqlite3-*`, `pino-*`) that caused HTTP 500 on `/api/db` and `/api/sync`, hardened `start.py` to detect stale `.next` builds and verify SQLite health on startup, rebuilt `.next`, and restarted local server on port `9000`.
- 2026-12-13 (`fe6f1c9`, `c00a92b`): Updated `AGENTS.md`, added `.agents/skills.json` and `current_status.md`, and updated workspace relocation path (`Mr.P Projects`).
- 2026-12-12: Created initial `current_status.md` baseline from full codebase and git audit.
- 2026-12-10: Updated `AGENTS.md` from stale Supabase instructions to actual SQLite + VPS sync architecture and added `.agents/skills.json`.
- 2026-12-02 (`79dcd81`, `ecc560c`): Fixed admin display name (`Hùng`) and boosted dark-theme outlines, borders, and calendar grid contrast.
- 2026-11-29 (`c6d9941`, `8d3a6cd`): Added light/dark theme toggle and switched to clean obsidian theme without neon glows, pipes, or nested cards.
