# XpenserPro

**Your Money. Your Clarity. Your Future.**

A personal finance management and analytics platform built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **Sass**, **Recharts**, **Framer Motion**, **Lenis**, and **Firebase**.

## Features Implemented (Stages 01–17)

- **Public Marketing Site:** `/`, `/features`, `/about`, `/faq` with a clearly labeled demo product preview, accessible FAQ accordion, Framer Motion entrances, and scoped Lenis smooth scrolling (`prefers-reduced-motion` aware).
- **Authentication & Isolation:** `/login`, `/register`, `/forgot-password` using Firebase Auth (email/password + optional Google sign-in), `ProtectedRoute` guard, and automatic INR profile + default category seeding.
- **Dashboard & Charts:** `/dashboard` with collapsible sidebar, mobile drawer, sticky glass top bar, date-range selector (`30D`, `90D`, `YTD`, `All`), 6 live KPI cards, and theme-aware Recharts visualizations.
- **Transactions Ledger:** `/transactions` with atomic Firestore `runTransaction` CRUD keeping linked account balances synchronized, inline custom categories, search, filter, sort, detail view, and delete confirmation.
- **Income & Expenses:** Dedicated `/income` and `/expenses` views with period KPIs, monthly bar charts, and source/category breakdown donuts.
- **Budgets & Goals:** `/budgets` (weekly/monthly/category limits, near-limit & over-budget alerts, history) and `/goals` (targets, incremental savings contributions, active/completed tabs).
- **Manual Accounts:** `/accounts` for cash, bank, savings, and credit card manual ledgers (no live bank linking).
- **Analytics & Reports:** `/analytics` with custom date/category filtering, savings rate, category summary table, RFC-4180 **CSV export**, and printable report layout.
- **CSV / Excel Import:** Guided multi-step import modal (`.csv`, `.xlsx`, `.xls`, max 5 MB) with auto column mapping, Indian `DD/MM/YYYY` date parsing, duplicate detection, row-level validation, and final import summary.
- **Settings & Security:** `/settings` for profile editing, theme/date/alert preferences, custom category management, full JSON backup export, App Check status, and hardened `firestore.rules` + HTTP security headers in `next.config.ts`.

## Financial Accuracy

- Monetary values are persisted strictly as **integer minor units (paise for INR)** to avoid floating-point rounding drift (`₹100.50` → `10050`).
- Display formatting uses `Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" })`.
- Internal account transfers (`type: "transfer"`) are excluded from income and expense totals to prevent double-counting.

## Getting Started

1. Copy `.env.example` to `.env.local` and fill in your public Firebase client keys.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run locally:
   ```bash
   npm run dev
   ```
4. Verify tests, lint, types, and production build:
   ```bash
   npm test
   npm run lint
   npx tsc --noEmit
   npm run build
   ```

## Deployment & Docs

- [Product & Technical Spec](./docs/PROJECT_SPEC.md)
- [Design System](./docs/DESIGN_SYSTEM.md)
- [Deployment Guide (Vercel + Firebase)](./docs/DEPLOYMENT.md)
- [Stage-by-Stage Progress Log](./PROGRESS.md)

## Known Limitations

- `.env.local` ships with empty placeholders until you attach your Firebase project credentials.
- `firebase` CLI is not pre-installed globally on this machine; emulator rule tests and `firebase deploy` require `firebase-tools`.
