# XpenserPro Deployment Guide (Vercel + Firebase)

## 1. Firebase Backend Setup

1. Create a new project in the [Firebase Console](https://console.firebase.google.com/).
2. Enable **Authentication** providers:
   - **Email/Password** (required).
   - **Google** (optional).
3. Create a **Cloud Firestore** database in production mode.
4. Register a **Web App** in Project Settings and copy its public SDK config values into `.env.local` (matching `.env.example`).
5. *(Optional)* Enable **Firebase App Check** with reCAPTCHA v3 and set `NEXT_PUBLIC_FIREBASE_APP_CHECK_SITE_KEY`.

## 2. Deploy Firestore Rules & Indexes

Install the Firebase CLI globally if not present:

```bash
npm install -g firebase-tools
firebase login
firebase use <your-firebase-project-id>
firebase deploy --only firestore
```

This deploys:
- `firestore.rules` (deny-by-default rules, per-user isolation, bounded integer-paise checks, ISO date regex)
- `firestore.indexes.json` (composite indexes for transaction and budget queries)

## 3. Deploy Frontend to Vercel

1. Push `XpenserPro/` to your Git repository (never commit `.env.local`).
2. Import the project into [Vercel](https://vercel.com/) with framework preset **Next.js**.
3. Add all `NEXT_PUBLIC_FIREBASE_*` environment variables from `.env.example` under **Project Settings → Environment Variables**.
4. Deploy. `vercel.json` is preconfigured for `npm install` and `npm run build`.
5. Add your Vercel production domain to **Firebase Console → Authentication → Settings → Authorized domains**.

## 4. Pre-Production Checklist

- [ ] Populate real Firebase keys in `.env.local` and Vercel env vars.
- [ ] Run `firebase emulators:start` and verify `firestore.rules` against cross-user access attempts.
- [ ] Run `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build`, and `npm audit` cleanly.
- [ ] Never commit Firebase Admin credentials or service account JSON files.
