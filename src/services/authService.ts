import { FirebaseError } from "firebase/app";
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  type User,
} from "firebase/auth";
import { doc, getDoc, setDoc, writeBatch } from "firebase/firestore";
import { getFirebaseAuth } from "@/firebase/auth";
import { getFirebaseDb, userDocRef } from "@/firebase/firestore";
import type { UserProfile, UserSettings } from "@/types/finance";
import { DEFAULT_CATEGORIES } from "@/utils/defaultCategories";

export function formatFirebaseAuthError(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case "auth/invalid-credential":
      case "auth/wrong-password":
      case "auth/user-not-found":
        return "Invalid email or password. Please try again.";
      case "auth/email-already-in-use":
        return "An account with this email already exists.";
      case "auth/weak-password":
        return "Choose a stronger password (at least 8 characters).";
      case "auth/invalid-email":
        return "Enter a valid email address.";
      case "auth/too-many-requests":
        return "Too many attempts. Please wait a moment and try again.";
      case "auth/popup-closed-by-user":
        return "Google sign-in popup was closed before completing.";
      case "auth/network-request-failed":
        return "Network error. Check your connection and try again.";
      default:
        return "Authentication failed. Please check your configuration and try again.";
    }
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "An unexpected authentication error occurred.";
}

const DEFAULT_SETTINGS: UserSettings = {
  theme: "dark",
  currency: "INR",
  budgetAlertThresholdPercent: 80,
  emailNotifications: true,
  dateFormat: "DD/MM/YYYY",
};

/**
 * Ensures the signed-in user has a profile document, default INR settings,
 * and default categories seeded inside their isolated Firestore path.
 */
export async function ensureUserWorkspace(
  user: User,
  displayNameOverride?: string,
): Promise<UserProfile> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error(
      "Firebase is not configured. Add your project keys in .env.local first.",
    );
  }

  const profileRef = userDocRef(db, user.uid);
  const existing = await getDoc(profileRef);
  const now = new Date().toISOString();

  if (existing.exists()) {
    return existing.data() as UserProfile;
  }

  const profile: UserProfile = {
    uid: user.uid,
    email: user.email ?? "",
    displayName: displayNameOverride || user.displayName || "XpenserPro User",
    currency: "INR",
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(profileRef, profile);
  await setDoc(doc(db, "users", user.uid, "settings", "preferences"), DEFAULT_SETTINGS);

  const batch = writeBatch(db);
  for (const category of DEFAULT_CATEGORIES) {
    batch.set(doc(db, "users", user.uid, "categories", category.id), category);
  }
  await batch.commit();

  return profile;
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const db = getFirebaseDb();
  if (!db) return null;
  const snapshot = await getDoc(userDocRef(db, uid));
  return snapshot.exists() ? (snapshot.data() as UserProfile) : null;
}

export async function registerWithEmail(input: {
  displayName: string;
  email: string;
  password: string;
}): Promise<UserProfile> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error(
      "Firebase is not configured. Add your project keys in .env.local first.",
    );
  }
  const credential = await createUserWithEmailAndPassword(
    auth,
    input.email,
    input.password,
  );
  await updateProfile(credential.user, { displayName: input.displayName });
  return ensureUserWorkspace(credential.user, input.displayName);
}

export async function loginWithEmail(input: {
  email: string;
  password: string;
}): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error(
      "Firebase is not configured. Add your project keys in .env.local first.",
    );
  }
  const credential = await signInWithEmailAndPassword(
    auth,
    input.email,
    input.password,
  );
  await ensureUserWorkspace(credential.user);
  return credential.user;
}

export async function loginWithGoogle(): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error(
      "Firebase is not configured. Add your project keys in .env.local first.",
    );
  }
  const provider = new GoogleAuthProvider();
  const credential = await signInWithPopup(auth, provider);
  await ensureUserWorkspace(credential.user);
  return credential.user;
}

export async function requestPasswordReset(email: string): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error(
      "Firebase is not configured. Add your project keys in .env.local first.",
    );
  }
  await sendPasswordResetEmail(auth, email);
}

export async function changeUserPassword(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<void> {
  const auth = getFirebaseAuth();
  const user = auth?.currentUser;
  if (!auth || !user || !user.email) {
    throw new Error("Sign in with an email/password account to change your password.");
  }
  const hasPasswordProvider = user.providerData.some(
    (p) => p.providerId === "password",
  );
  if (!hasPasswordProvider) {
    throw new Error(
      "This account uses Google Sign-In. Manage your password in your Google account settings.",
    );
  }
  const credential = EmailAuthProvider.credential(user.email, input.currentPassword);
  await reauthenticateWithCredential(user, credential);
  await updatePassword(user, input.newPassword);
}

export async function logoutUser(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) return;
  await signOut(auth);
}
