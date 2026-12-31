# XpenserPro — Product & Technical Specification (Loop 1: Discovery)

## 1. Product Scope
XpenserPro is a free, multi-user personal finance management and analytics platform focused on clarity, data accuracy, and security.

- **Public Marketing Experience:** `/`, `/features`, `/about`, `/faq`
- **Authentication Experience:** `/login`, `/register`, `/forgot-password`
- **Private Financial Workspace:** `/dashboard`, `/transactions`, `/income`, `/expenses`, `/budgets`, `/goals`, `/analytics`, `/accounts`, `/settings`

## 2. Core Technical Stack (Stage 01 Baseline)
- **Framework:** Next.js `16.5.3` (App Router, Turbopack), React `19.3.1`, TypeScript `5`
- **Styling:** Tailwind CSS `4.3.3` + Sass (`_tokens.scss`) + `next-themes` (dark/light/system)
- **Validation & Utilities:** `zod`, `clsx`, `tailwind-merge`, `class-variance-authority`, `lucide-react`
- **Backend Infrastructure:** Firebase Authentication, Cloud Firestore (isolated per-user subcollections), Firestore Security Rules (`firestore.rules`), composite indexes (`firestore.indexes.json`)
- **Deferred Until Assigned Stages (No Unnecessary Bloat):**
  - Recharts (Stage 06)
  - CSV/XLSX parser (`xlsx`/PapaParse) (Stage 13)
  - GSAP, Framer Motion, Lenis, Lottie, Three.js / React Three Fiber (Stage 15)
  - Vitest, React Testing Library, Playwright (Stage 16)

## 3. Financial Data Accuracy Rules
- Every monetary figure is persisted as an **integer minor unit (paise for INR)** (`₹100.50` -> `10050`).
- Display formatting uses `Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" })` via `src/utils/currency.ts`.
- Transfers between a user's own accounts carry `type: "transfer"` and are excluded from income and expense totals to prevent double-counting.
- Account balances represent manual ledgers (no live bank-link claims).

## 4. Security Architecture
- Deny-by-default Firestore Security Rules (`firestore.rules`).
- Strict tenant isolation under `/users/{userId}/...` verified against `request.auth.uid == userId`.
- Server-side rule validation requires positive integer `amountPaise` on transactions/budgets and valid enum types.
- Environment variables (`.env.local`) hold only public client Firebase config and are gitignored. No Firebase Admin or service account credentials ever enter client code.

## 5. Missing External Configuration / Risks
- **Firebase Project Credentials:** `.env.local` ships with empty placeholders. Auth/Firestore live persistence activates once the user supplies their Firebase project config (or enables local Firebase emulators).
- **Firebase CLI:** Not installed globally on this Windows host; emulator testing and rule deployment require installing `firebase-tools` (`npm i -g firebase-tools`).
- **Node Engine Warning:** `@firebase/*` v13 packages report `>=24.12.0` engine preference; host runs Node `v22.18.0`. Verified against TypeScript and Next.js production build.
