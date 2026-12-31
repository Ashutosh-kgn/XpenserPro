import {
  collection,
  connectFirestoreEmulator,
  doc,
  getFirestore,
  type CollectionReference,
  type DocumentReference,
  type Firestore,
} from "firebase/firestore";
import { getFirebaseApp } from "./config";

let cachedDb: Firestore | null = null;
let emulatorConnected = false;

export function getFirebaseDb(): Firestore | null {
  const app = getFirebaseApp();
  if (!app) {
    return null;
  }
  if (!cachedDb) {
    cachedDb = getFirestore(app);
  }
  if (
    !emulatorConnected &&
    process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "true" &&
    typeof window !== "undefined"
  ) {
    connectFirestoreEmulator(cachedDb, "127.0.0.1", 8080);
    emulatorConnected = true;
  }
  return cachedDb;
}

export type UserSubcollection =
  | "transactions"
  | "budgets"
  | "goals"
  | "accounts"
  | "categories"
  | "settings";

export function userDocRef(db: Firestore, userId: string): DocumentReference {
  return doc(db, "users", userId);
}

export function userCollectionRef(
  db: Firestore,
  userId: string,
  subcollection: UserSubcollection,
): CollectionReference {
  return collection(db, "users", userId, subcollection);
}
