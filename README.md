<div align="center">

# Quotes & Sales Tracker

**An offline-first, real-time web PWA and native cross-platform desktop application for tracking insurance quotes, reviews, compliance rules, and sales across multi-branch operations.**

Built to demonstrate production full-stack architecture with **Next.js 16 (Static Export + Turbopack)**, **Tauri v2 (Rust)**, **Supabase (PostgreSQL + RLS + Realtime)**, and a custom **transactional IndexedDB sync engine**.

<p>
  <img src="https://img.shields.io/badge/Next.js-16.5.3-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 16.5.3" />
  <img src="https://img.shields.io/badge/React-19.3.1-61DAFB?style=flat-square&logo=react&logoColor=000000" alt="React 19.3.1" />
  <img src="https://img.shields.io/badge/TypeScript-6.0.3-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 6.0.3" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4.3.5-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4.3.5" />
  <img src="https://img.shields.io/badge/Tauri-2.13.1-FFC131?style=flat-square&logo=tauri&logoColor=000000" alt="Tauri 2.13.1" />
  <img src="https://img.shields.io/badge/Supabase-2.121.0-3ECF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase 2.121.0" />
  <img src="https://img.shields.io/badge/Hosted_on-Vercel-000000?style=flat-square&logo=vercel&logoColor=white" alt="Hosted on Vercel" />
  <img src="https://img.shields.io/badge/npm_audit-0_vulnerabilities-22C55E?style=flat-square&logo=npm&logoColor=white" alt="npm audit 0 vulnerabilities" />
</p>

<p>
  <a href="https://quotes-and-sales-tracker.vercel.app"><strong>🌐 Live Web App</strong></a>
  &nbsp;&bull;&nbsp;
  <a href="https://github.com/kamru1i/quotes-and-sales-tracker/releases"><strong>🖥️ Desktop Releases (Win &amp; macOS)</strong></a>
  &nbsp;&bull;&nbsp;
  <a href="#local-development-setup"><strong>⚙️ Run Locally</strong></a>
</p>

</div>

<br />

<div align="center">
  <img src="docs/preview.png" alt="Quotes & Sales Tracker — Login & Cross-Platform Desktop Installer Screen (1280x900)" width="100%" />
</div>

<br />

> **30-Second Reviewer Walkthrough**
> - Open the [**Live Web App**](https://quotes-and-sales-tracker.vercel.app) to inspect the responsive dark-slate glassmorphism login view, codename-to-email authentication flow, and architecture-aware desktop installer cards (**Windows NSIS**, **macOS Apple Silicon**, **macOS Intel**) backed dynamically by the GitHub Releases API.
> - Because this is an internal enterprise operations platform with strict PostgreSQL Row-Level Security (`admin` and `user` staff accounts provisioned by administrators), public demo credentials are intentionally not exposed.
> - To explore the complete authenticated dashboard—including offline-first IndexedDB delta sync, inline table editing, Quotes Portal, 6-source IP Checker, Outlook `.docx` exporter, and SVG Analytics—connect your own free Supabase project using the SQL schemas in `supabase/` (see [Local Development Setup](#local-development-setup)), or download a signed native desktop installer from [**GitHub Releases**](https://github.com/kamru1i/quotes-and-sales-tracker/releases).

---

## Table of Contents

- [Project Overview & System Architecture](#project-overview--system-architecture)
- [Key Features](#key-features)
- [Application Routes & Views](#application-routes--views)
- [Desktop IPC & Database Interface](#desktop-ipc--database-interface)
- [Performance & Security Highlights](#performance--security-highlights)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Local Development Setup](#local-development-setup)
- [CI/CD & Deployment](#cicd--deployment)
- [Author](#author)

---

## Project Overview & System Architecture

Office quotation and sales teams processing thousands of entries per month across multiple insurance branches face recurring friction: unstable office connectivity, strict per-staff category permissions, scattered branch compliance rules, repetitive Outlook/Word reporting, and slow manual record audits.

**Quotes & Sales Tracker** solves these challenges in a single unified codebase that ships simultaneously as a **Vercel-hosted PWA** and a **signed native Tauri v2 desktop application** (Windows & macOS):

- **Offline-First Resilience:** A custom transactional IndexedDB layer (`QuotesOfflineDB`) caches records, profiles, and an offline mutation outbox, reconciling changes via background delta sync, active server-delete pruning, and server-wins conflict handling.
- **Database-Enforced Authorization:** PostgreSQL Row-Level Security (RLS), `SECURITY DEFINER` RPCs, and category-permission triggers guarantee data isolation and auditability even below the UI layer.
- **Native Desktop Capabilities:** A Rust Tauri v2 backend provides pooled HTTP/1.1 multi-source IP diagnostics (bypassing browser CORS), sanitized native file/folder dialogs (`rfd`) for Outlook rich-HTML `.docx` exports, and Minisign-verified background auto-updates.

```mermaid
flowchart LR
    subgraph Client["Client App (Next.js 16 Static Export + React 19)"]
        UI["Dashboard & Portal UI (Lazy Panels, Analytics, Helpers)"]
        IDB["IndexedDB Sync Engine (QuotesOfflineDB: Delta Sync & Outbox)"]
        PWA["PWA Service Worker (Web Browser Only)"]
        UI <--> IDB
        UI --- PWA
    end

    subgraph Desktop["Tauri v2 Native Layer (Rust — Desktop Only)"]
        IPC["ACL-Guarded IPC Commands (save_file, save_file_to_dir, pick_directory)"]
        HTTP["Pooled reqwest 0.13 + rustls ring (fetch_ip_batch, detect_my_ip)"]
        UPD["Signed Auto-Updater (tauri-plugin-updater + custom_relaunch)"]
    end

    subgraph Backend["Supabase Cloud (PostgreSQL + Realtime)"]
        AUTH["Supabase Auth + Codename RPC"]
        DB["PostgreSQL Tables + RLS Policies (profiles, records, rules, todos, audit_logs)"]
        RT["Realtime WebSocket Channels (Debounced Silent Refetch)"]
    end

    subgraph CICD["CI/CD & Distribution"]
        GH["GitHub Push (main / v*)"]
        VERCEL["Vercel Production (quotes-and-sales-tracker.vercel.app)"]
        GHA["GitHub Actions Parallel Matrix (macOS ARM64, macOS x64, Windows NSIS)"]
        REL["GitHub Releases + latest.json"]
        GH --> VERCEL
        GH --> GHA --> REL
    end

    UI <-->|"HTTPS / WSS"| AUTH
    IDB <-->|"Paginated REST & RPC"| DB
    RT -->|"Live Mutations"| UI
    UI <-->|"invokeTauri"| IPC
    UI <-->|"invokeTauri"| HTTP
    UPD -->|"Signature Check"| REL
```

---

## Key Features

| Area | Capabilities | Engineering Highlights |
|---|---|---|
| **Authentication & Onboarding** | Codename (`e.g. KI1024`) or email login, mandatory first-login profile verification & password change (6–12 chars), and 21-day inactivity auto-logout. | Custom `get_user_email_by_username` RPC resolves codenames to account emails; `complete_profile_setup` RPC unlocks the dashboard; logout wipes all IndexedDB stores (`clearAllCache`) for multi-user cache isolation. |
| **Offline-First Sync Engine** | Works seamlessly during network outages with queued outbox writes, automatic background delta sync, and graceful offline failover. | Transactional `QuotesOfflineDB` with 5 object stores (`records_cache`, `profiles_cache`, `user_profile_cache`, `pending_records`, `sync_metadata`), 30s clock-skew delta window, 1,000-row PostgREST pagination loops, and batched `deleteCacheItems` pruning. |
| **Daily & Monthly Logging** | Submit across 10 active file types (`Quote`, `Requote`, `Requote Van`, `Requote Bike`, `Review`, `Individual Review`, `Other Site`, `Van`, `Bike`, `Sale` with `SOLD`/`UNSOLD` tagging), 19 branch codes, backdated custom entries, inline cell editing, bulk save/delete, and UTF-8 BOM Excel CSV export. | Dual-mode `CustomEntryModal` (Admin All-Data vs. Staff), slow-double-click & double-click inline editors, `O(1)` `Map`/`Set` row selection and lookup, and `check_record_type_permission` PostgreSQL trigger enforcement. |
| **Quotes Portal & Compliance** | Searchable company/universal compliance rules, admin fines, automatic edit-history archiving, shared Login Codes manager, and a 6-source IP Geolocation & Risk Checker. | Company keyword relevance filtering, right-click context menus, automatic `archive_rule_changes` SQL trigger, and staggered parallel IP checks (`ip-api`, `ipinfo`, `ipwho`, `ipapi`, `ip2location`, `criminalip`) via Rust `fetch_ip_batch` on desktop. |
| **Copy & Save File Helpers** | Rich-text Copy Helper formatting `*` star-marked entries as bold HTML for Outlook/Word, plus Save File Helper to paste Outlook HTML tables and export `.docx` files organized into `Sold/` and `Unsold/` folders. | `ClipboardItem` `text/html` payloads, File System Access API on modern browsers, native Rust `rfd` folder picker + `save_file_to_dir` / `overwrite_file` on desktop, and daily `localStorage` auto-cleanup. |
| **Performance Analytics & Badges** | Zero-dependency interactive SVG bar/line charts, Period-over-Period growth badges, 12-category breakdown, branch share distribution, staff leaderboard, and monthly Top-5 verified badges. | Single-pass `O(N)` `calculateTopPerformerBadges` aggregation over cached records, lazy-loaded panel bundle, and dynamic `Other Site` exclusion rules in `StatsGrid`. |
| **Admin Governance & Todos** | Staff account creation, granular category permission matrix, password resets, diff-based System Audit Logs, and a superadmin daily/permanent Todo workspace with automatic carry-over. | `SECURITY DEFINER` PostgreSQL RPCs (`create_new_user`, `admin_update_user_credentials`, `delete_user_by_id`), smart property-diff `UPDATE_USER` logs, and offline admin action guards. |
| **Native Desktop & Auto-Updater** | Standalone offline bundle for Windows (NSIS) and macOS (Apple Silicon & Intel), native window chrome (`#020617` dark background), and silent background update downloads with user-triggered restart. | Tauri v2 with `tauri-plugin-updater` Minisign verification, `tauri-plugin-process` macOS `app.restart()`, and a 1.2s Windows WebView2 file-lock release delay on relaunch. |

---

## Application Routes & Views

This Next.js App Router project compiles with `output: 'export'` and `trailingSlash: true` into static HTML/JS bundles shared across Vercel and Tauri.

| Route | Layout | Access | Description |
|---|---|---|---|
| `/` | `RootLayout` (`src/app/layout.tsx`) | **Protected** *(Authenticated; redirects to `/login/` without session; enforces first-login onboarding when `has_changed_password === false`)* | Primary workspace with collapsible sidebar navigation (`entry`, `monthly`, `rules`, plus admin-only `analytics`, `users`, `audit_logs`, and superadmin `todo`), live stats grid, inline-editable records table, and Copy/Save helpers. |
| `/login/` | `RootLayout` (`src/app/layout.tsx`) | **Public** *(Redirects to `/` if already signed in)* | Codename/email sign-in form with visibility toggle, validation feedback, and web-only Desktop App installer download cards (automatically hidden inside Tauri). |
| *Error Boundary* (`src/app/error.tsx`) | `RootLayout` | **Global Fallback** | Styled runtime recovery view showing error diagnostics with `Try Again` (`reset()`) and `Go to Home` actions. |

---

## Desktop IPC & Database Interface

Rather than running a separate REST backend server, the application combines **Supabase PostgreSQL RPCs/RLS** with **8 ACL-restricted Tauri Rust IPC commands** (configured in `src-tauri/permissions/allow-save-file.toml`).

### Native Tauri IPC Commands (`src-tauri/src/lib.rs`)

| Command | Arguments | Purpose |
|---|---|---|
| `save_file` | `file_name`, `content: Vec<u8>` | Sanitizes filename and opens native OS Save dialog (`rfd`) to write bytes to disk. |
| `pick_directory` | — | Opens native OS folder picker dialog (`rfd`) for daily Outlook `.docx` export root. |
| `save_file_to_dir` | `base_dir`, `sub_folder?`, `file_name`, `content: Vec<u8>` | Validates relative subfolder against path traversal, sanitizes filename, creates nested directories (`Sold`/`Unsold`), and writes file. |
| `overwrite_file` | `file_path`, `content: Vec<u8>` | Updates an already saved `.docx` document in place from the Save File history list. |
| `detect_my_ip` | — | Queries `api.ipify.org` via pooled `reqwest` client (5s timeout) to auto-detect the operator's public IP. |
| `fetch_ip_data` | `url`, `headers?` | Executes a single native HTTP/1.1 lookup (8s timeout) bypassing WebView CORS restrictions. |
| `fetch_ip_batch` | `requests: Vec<BatchRequest>` | Runs staggered parallel lookups (150ms spacing) across IP providers using `tokio::spawn` and returns safe JSON payloads. |
| `custom_relaunch` | `app: AppHandle` | Restarts the desktop app after an update (`app.restart()` on macOS/Linux; delayed `cmd.exe` relaunch on Windows to prevent WebView2 locks). |

### Supabase PostgreSQL Schema & Key RPCs (`supabase/`)

| Object | Type | Purpose |
|---|---|---|
| `profiles`, `records`, `compliance_rules`, `rules_history`, `login_codes`, `todos`, `audit_logs` | Tables (RLS Enabled) | Core domain tables enforcing row-level ownership for staff and global management policies for admins. |
| `get_user_email_by_username` | RPC | Resolves staff codenames to authentication emails at login. |
| `complete_profile_setup` | RPC (`SECURITY DEFINER`) | Finalizes first-time onboarding (full name, codename, password) and marks `has_changed_password = true`. |
| `create_new_user`, `admin_update_user_credentials`, `delete_user_by_id` | RPCs (`SECURITY DEFINER`) | Admin user lifecycle operations directly managing auth & profile records. |
| `check_record_type_permission`, `archive_rule_changes` | Triggers | Enforce per-user permitted file types on write and automatically snapshot rule edits/deletes into `rules_history`. |

---

## Performance & Security Highlights

- **Verified Production Build (`npm run build` — Next.js 16.5.3 Turbopack):**
  - Compiled in **1.93s**; TypeScript verification completed in **6.3s**; **5/5** static routes prerendered with **0 build warnings**.
  - **29 static chunks** totaling **1,371.9 KB raw / 365.9 KB gzipped** (`1.9 MB` total `out/` export); largest JS chunk is **243.1 KB raw (63.4 KB gz)** and the unified CSS bundle is **126.3 KB raw (16.9 KB gz)**.
- **Code Splitting & Render Efficiency:**
  - 10 heavy dashboard modules (`StatsGrid`, `RecordsTable`, `DailyEntryForm`, `AnalyticsPanel`, `AuditLogsPanel`, `QuoteRulesPanel`, `CopyHelperPanel`, `SaveFileHelperPanel`, `UserManagementPanel`, `TodoPanel`) are lazily loaded via `React.lazy` + `Suspense` with bespoke `SkeletonLoader` presets.
  - Refactored `calculateTopPerformerBadges` to a single `O(N)` pass, used `Map`/`Set` for `O(1)` table lookups and selection toggles, debounced Realtime subscriptions (500ms), and freed temporary Blob URLs via `URL.revokeObjectURL`.
- **Static Analysis & Supply-Chain Hygiene:**
  - `npx tsc --noEmit`: **0 errors**
  - `npm run lint` (ESLint 9.39.5 + `eslint-config-next@16.5.3`): **0 errors, 0 warnings**
  - `npm audit`: **0 vulnerabilities**
  - `cargo check --all-targets` & `cargo clippy --all-targets -- -D warnings`: **0 errors, 0 warnings**
- **Security Controls:**
  - PostgreSQL RLS policies and DB-level category triggers across all tables; strict multi-user IndexedDB purge on logout; 21-day inactivity session expiry.
  - Tauri v2 capability ACL (`allow-save-file.toml`), Rust filename sanitization & path-traversal rejection (`validate_sub_folder`), `serde_json::json!` safe error serialization, `noopener,noreferrer` external links, and Minisign-signed updater artifacts.
  - Vercel production deployment served over HTTP/2 with HSTS (`max-age=63072000; includeSubDomains; preload`).

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend & UI** | Next.js `16.5.3` (App Router, Static Export, Turbopack), React `19.3.1`, TypeScript `6.0.3`, Tailwind CSS `4.3.5`, Lucide React `1.97.0`, React Hot Toast `2.6.1`, Geist Font |
| **Offline & State** | Custom IndexedDB Engine (`QuotesOfflineDB`), `localStorage` preferences/sessions, React Hooks, PWA Service Worker (`public/sw.js`) |
| **Backend & Database** | Supabase (`@supabase/supabase-js` `2.121.0`), PostgreSQL, Row-Level Security (RLS), PL/pgSQL `SECURITY DEFINER` RPCs, Database Triggers, Supabase Realtime |
| **Desktop & Native** | Tauri `2.13.1` (`@tauri-apps/cli`, `plugin-updater` `2.14.1`, `plugin-process` `2.4.0`), Rust (`rust-version` `1.92+`), `reqwest` `0.13.6` + `rustls` `0.23.49` (`ring`), `rfd` `0.18.0`, `tokio` `1.55.1` |
| **Quality & Telemetry** | ESLint `9.39.5`, `eslint-config-next` `16.5.3`, Clippy, `@vercel/speed-insights` `2.1.1` |
| **Hosting & CI/CD** | Vercel (Web PWA), GitHub Actions (`tauri-apps/tauri-action@v0`), GitHub Releases (signed installers & `latest.json`) |

---

## Project Structure

```text
quotes-and-sales-tracker/
├── .github/
│   └── workflows/
│       └── release.yml                # Parallel 3-target Tauri build & signed GitHub Release workflow
├── docs/
│   └── preview.png                    # Verified 1280x900 desktop preview screenshot
├── public/
│   ├── manifest.json                  # PWA web app manifest & icons
│   └── sw.js                          # Service worker (auto-skipped inside Tauri WebView)
├── src/
│   ├── app/
│   │   ├── error.tsx                  # Global React error boundary
│   │   ├── globals.css                # Tailwind v4 theme tokens, scrollbars & animations
│   │   ├── layout.tsx                 # Root layout, theme preloader, ToastProvider, AppUpdater, SpeedInsights
│   │   ├── page.tsx                   # Protected multi-tab dashboard & onboarding gate
│   │   ├── pwa-register.tsx           # Browser-only service worker registration
│   │   └── login/
│   │       └── page.tsx               # Codename/email login & desktop installer selector
│   ├── components/
│   │   ├── AnalyticsPanel.tsx         # Zero-dependency SVG charts, PoP growth & staff leaderboard
│   │   ├── AppUpdater.tsx             # Tauri background update download & restart banner
│   │   ├── AuditLogsPanel.tsx         # Admin system activity logs viewer
│   │   ├── BranchSelector.tsx         # 19-branch selector with Compare sub-options
│   │   ├── CopyHelperPanel.tsx        # Rich HTML bold copy helper for Outlook/Word
│   │   ├── DailyEntryForm.tsx         # File entry submission form
│   │   ├── IPCheckerModal.tsx         # 6-source IP geolocation & risk diagnostic tool
│   │   ├── LoginCodesModal.tsx        # Shared company login codes manager
│   │   ├── Navbar.tsx                 # Header bar, online badge, profile tooltip & desktop download menu
│   │   ├── QuoteRulesPanel.tsx        # Quotes Portal: rules search, CRUD, and history archive
│   │   ├── RecordsTable.tsx           # Paginated table with inline cell editing & bulk actions
│   │   ├── SaveFileHelperPanel.tsx    # Outlook rich-HTML editor & .docx folder saver
│   │   ├── SkeletonLoader.tsx         # Glassmorphism loading skeletons for lazy panels
│   │   ├── StatsGrid.tsx              # Real-time category count & percentage pills
│   │   ├── TodoPanel.tsx              # Superadmin daily/permanent todo board with carry-over
│   │   ├── UserManagementPanel.tsx    # Admin user accounts & category permission table
│   │   ├── VerifiedBadge.tsx          # Top-performer verified badge tooltip
│   │   └── modals/                    # AddUser, Confirm, CustomEntry, EditProfile, EditRecord, SaleStatus
│   ├── hooks/
│   │   ├── useAdminActions.ts         # Admin user CRUD & credential reset actions
│   │   ├── useCopyHelper.ts           # Copy Helper state & rich HTML clipboard formatting
│   │   ├── useDashboardData.ts        # Auth, delta sync, IndexedDB cache & Realtime orchestration
│   │   ├── useRecordActions.ts        # Optimistic record CRUD & bulk update mutations
│   │   ├── useSaveFileHelper.ts       # Directory picker, .docx serialization & history state
│   │   └── useTheme.ts                # System-aware dark/light theme toggle
│   ├── types/
│   │   └── index.ts                   # Shared TypeScript domain interfaces
│   └── utils/
│       ├── constants.ts               # Shared file types, branches, months, date & error helpers
│       ├── dashboardHelpers.ts        # Stats aggregation, date formatting & Excel CSV export
│       ├── downloadHelper.ts          # Dynamic GitHub Releases installer resolver
│       ├── initialRulesData.ts        # Default compliance rules seed dataset
│       ├── leaderboardHelper.ts       # Single-pass O(N) monthly Top-5 badge calculator
│       ├── offlineSync.ts             # Transactional IndexedDB cache & batch delete helper
│       ├── supabase.ts                # Supabase client initialization
│       ├── tauri.ts                   # Typed isTauriEnv() and invokeTauri<T>() bridge
│       └── validator.ts               # Form & password validation rules
├── src-tauri/
│   ├── Cargo.toml                     # Rust dependencies (tauri 2.13, reqwest 0.13, rfd 0.18, tokio 1.55)
│   ├── tauri.conf.json                # Window config, NSIS/DMG bundler & signed updater endpoint
│   ├── capabilities/default.json      # Tauri v2 remote & local capability bindings
│   ├── permissions/allow-save-file.toml # Explicit IPC command allow-list
│   └── src/
│       ├── lib.rs                     # Native file I/O, pooled IP batch fetcher & relaunch commands
│       └── main.rs                    # Desktop entry point
├── supabase/
│   ├── schema.sql                     # Core profiles, records, RLS policies, triggers & RPCs
│   ├── migration.sql                  # updated_at trigger migration
│   ├── rules_migration.sql            # compliance_rules, rules_history & archive trigger
│   ├── login_codes.sql                # login_codes table & RLS policies
│   └── todos_schema.sql               # todos table, indexes & user-scoped RLS
├── .env.local.example                 # Environment variable template
├── next.config.ts                     # Static export config + dev-only API proxy rewrites
└── package.json                       # Scripts and pinned production dependencies
```

---

## Local Development Setup

### Prerequisites

- **Node.js** `20+` (LTS recommended) and **npm**
- **Supabase Project** (free tier works out of the box)
- *(Optional — for Desktop development)* **Rust** `1.92+` (`rustup`) and platform-specific [Tauri v2 prerequisites](https://v2.tauri.app/start/prerequisites/)

### 1. Clone & Install

```bash
git clone https://github.com/kamru1i/quotes-and-sales-tracker.git
cd quotes-and-sales-tracker
npm install
```

### 2. Configure Environment Variables

Copy the template and populate your project values:

```bash
cp .env.local.example .env.local
```

| Variable | Description | Example / Default |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | **Required.** Supabase project API URL. | `your_supabase_project_url` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | **Required.** Supabase public anonymous API key (scoped by RLS). | `your_supabase_anon_public_key` |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional. Service-role key for local admin/database scripts only (never expose client-side). | `your_supabase_service_role_key` |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Optional. Web Push VAPID public key if push notifications are enabled. | `your_vapid_public_key` |
| `VAPID_PRIVATE_KEY` | Optional. Web Push VAPID private key (server/tooling only). | `your_vapid_private_key` |
| `NEXT_PUBLIC_IP2LOCATION_KEY` | Optional. Custom IP2Location.io API key for the Quotes Portal IP Checker. | `your_ip2location_api_key` |
| `NEXT_PUBLIC_CRIMINALIP_KEY` | Optional. Custom CriminalIP API key for IP threat/VPN scoring. | `your_criminalip_api_key` |
| `NEXT_PUBLIC_IPINFO_TOKEN` | Optional. Custom IPinfo.io token for higher geolocation rate limits. | `your_ipinfo_token` |

### 3. Initialize Supabase Database

Run the SQL scripts in the **Supabase SQL Editor** in the following order:

1. `supabase/schema.sql` — creates `profiles`, `records`, RLS policies, permission triggers, and RPCs.
2. `supabase/migration.sql` — attaches `updated_at` triggers.
3. `supabase/rules_migration.sql` — creates `compliance_rules`, `rules_history`, and the automatic history archive trigger.
4. `supabase/login_codes.sql` — creates `login_codes` with RLS.
5. `supabase/todos_schema.sql` — creates `todos` with user-scoped RLS and indexes.

### 4. Run & Build Commands

```bash
# Start Next.js web dev server (http://localhost:3000)
npm run dev

# Build static production bundle (outputs to ./out)
npm run build

# Run ESLint & TypeScript checks
npm run lint
npx tsc --noEmit

# Launch Tauri desktop app in development mode (requires npm run dev running on :3000)
npm run tauri:dev

# Build native production desktop installer for your current OS
npm run tauri:build
```

---

## CI/CD & Deployment

- **Web App (Vercel):** Pushing to `main` automatically triggers a Vercel production deployment serving the Next.js static build at [quotes-and-sales-tracker.vercel.app](https://quotes-and-sales-tracker.vercel.app) with `@vercel/speed-insights` performance monitoring.
- **Desktop Installers & Auto-Updater (GitHub Actions):** `.github/workflows/release.yml` runs on pushes to `main` and `v*` tags across a **3-target parallel matrix**:
  1. `macos-latest` → `--target aarch64-apple-darwin` (Apple Silicon `.dmg` / `.app`)
  2. `macos-latest` → `--target x86_64-apple-darwin` (Intel `.dmg` / `.app`)
  3. `windows-latest` → NSIS `.exe` installer
- Using `tauri-apps/tauri-action@v0`, the workflow injects `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `TAURI_SIGNING_PRIVATE_KEY`, and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` from GitHub Secrets, signs updater bundles, and publishes installers plus `latest.json` directly to **GitHub Releases** for automatic in-app desktop updates.

---

## Author

**Kamrul Islam** — IT Officer & Full-Stack / Desktop Application Developer

- **GitHub:** [@kamru1i](https://github.com/kamru1i)
- **Live Application:** [quotes-and-sales-tracker.vercel.app](https://quotes-and-sales-tracker.vercel.app)
- **Desktop Releases:** [github.com/kamru1i/quotes-and-sales-tracker/releases](https://github.com/kamru1i/quotes-and-sales-tracker/releases)
