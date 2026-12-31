import { connectAuthEmulator, getAuth, type Auth } from "firebase/auth";
import { getFirebaseApp } from "./config";

let cachedAuth: Auth | null = null;
let emulatorConnected = false;

export function getFirebaseAuth(): Auth | null {
  const app = getFirebaseApp();
  if (!app) {
    return null;
  }
  if (!cachedAuth) {
    cachedAuth = getAuth(app);
  }
  if (
    !emulatorConnected &&
    process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "true" &&
    typeof window !== "undefined"
  ) {
    connectAuthEmulator(cachedAuth, "http://127.0.0.1:9099", {
      disableWarnings: true,
    });
    emulatorConnected = true;
  }
  return cachedAuth;
}
