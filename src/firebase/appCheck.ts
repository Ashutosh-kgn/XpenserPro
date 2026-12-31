import {
  initializeAppCheck,
  ReCaptchaV3Provider,
  type AppCheck,
} from "firebase/app-check";
import { getFirebaseApp } from "./config";

let cachedAppCheck: AppCheck | null = null;

export function isAppCheckConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_FIREBASE_APP_CHECK_SITE_KEY);
}

/**
 * Lazily initializes Firebase App Check on the client when a reCAPTCHA v3
 * site key is configured in .env.local. Safe no-op in unconfigured environments.
 */
export function ensureFirebaseAppCheck(): AppCheck | null {
  if (typeof window === "undefined") return null;
  const siteKey = process.env.NEXT_PUBLIC_FIREBASE_APP_CHECK_SITE_KEY;
  if (!siteKey) return null;
  const app = getFirebaseApp();
  if (!app) return null;
  if (!cachedAppCheck) {
    cachedAppCheck = initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(siteKey),
      isTokenAutoRefreshEnabled: true,
    });
  }
  return cachedAppCheck;
}
