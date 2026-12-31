import { updateProfile } from "firebase/auth";
import { deleteDoc, doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { getFirebaseAuth } from "@/firebase/auth";
import { getFirebaseDb, userDocRef } from "@/firebase/firestore";
import { fetchWorkspaceSnapshot } from "@/services/financeService";
import type { UserSettings } from "@/types/finance";

const DEFAULT_SETTINGS: UserSettings = {
  theme: "dark",
  currency: "INR",
  budgetAlertThresholdPercent: 80,
  emailNotifications: true,
  dateFormat: "DD/MM/YYYY",
};

export async function getUserSettings(userId: string): Promise<UserSettings> {
  const db = getFirebaseDb();
  if (!db) return DEFAULT_SETTINGS;
  const snap = await getDoc(doc(db, "users", userId, "settings", "preferences"));
  if (!snap.exists()) return DEFAULT_SETTINGS;
  return { ...DEFAULT_SETTINGS, ...(snap.data() as Partial<UserSettings>) };
}

export async function saveUserSettings(
  userId: string,
  settings: UserSettings,
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) throw new Error("Firebase is not configured.");
  await setDoc(doc(db, "users", userId, "settings", "preferences"), settings);
}

export async function updateDisplayName(
  userId: string,
  displayName: string,
): Promise<void> {
  const db = getFirebaseDb();
  const auth = getFirebaseAuth();
  if (!db || !auth) throw new Error("Firebase is not configured.");
  const trimmed = displayName.trim();
  if (auth.currentUser) {
    await updateProfile(auth.currentUser, { displayName: trimmed });
  }
  await updateDoc(userDocRef(db, userId), {
    displayName: trimmed,
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteCustomCategory(
  userId: string,
  categoryId: string,
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) throw new Error("Firebase is not configured.");
  await deleteDoc(doc(db, "users", userId, "categories", categoryId));
}

export async function exportWorkspaceBackupJson(userId: string): Promise<string> {
  const snapshot = await fetchWorkspaceSnapshot(userId);
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      currency: "INR",
      unit: "integer_paise",
      ...snapshot,
    },
    null,
    2,
  );
}
