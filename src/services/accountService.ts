import { deleteDoc, doc, getDocs, setDoc } from "firebase/firestore";
import { getFirebaseDb, userCollectionRef } from "@/firebase/firestore";
import type { AccountType, FinancialAccount } from "@/types/finance";

export interface AccountWriteInput {
  name: string;
  type: AccountType;
  openingBalancePaise: number;
  description?: string;
}

export async function listAccounts(userId: string): Promise<FinancialAccount[]> {
  const db = getFirebaseDb();
  if (!db) return [];
  const snap = await getDocs(userCollectionRef(db, userId, "accounts"));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }) as FinancialAccount)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function createAccount(
  userId: string,
  input: AccountWriteInput,
): Promise<FinancialAccount> {
  const db = getFirebaseDb();
  if (!db) throw new Error("Firebase is not configured.");
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const account: FinancialAccount = {
    id,
    name: input.name.trim(),
    type: input.type,
    openingBalancePaise: input.openingBalancePaise,
    currentBalancePaise: input.openingBalancePaise,
    ...(input.description ? { description: input.description.trim() } : {}),
    createdAt: now,
    updatedAt: now,
  };
  await setDoc(doc(db, "users", userId, "accounts", id), account);
  return account;
}

export async function updateAccount(
  userId: string,
  existing: FinancialAccount,
  input: AccountWriteInput,
): Promise<FinancialAccount> {
  const db = getFirebaseDb();
  if (!db) throw new Error("Firebase is not configured.");
  const now = new Date().toISOString();
  const openingDelta = input.openingBalancePaise - existing.openingBalancePaise;
  const updated: FinancialAccount = {
    ...existing,
    name: input.name.trim(),
    type: input.type,
    openingBalancePaise: input.openingBalancePaise,
    currentBalancePaise: existing.currentBalancePaise + openingDelta,
    ...(input.description ? { description: input.description.trim() } : { description: undefined }),
    updatedAt: now,
  };
  const clean = Object.fromEntries(
    Object.entries(updated).filter(([, value]) => value !== undefined),
  );
  await setDoc(doc(db, "users", userId, "accounts", existing.id), clean);
  return updated;
}

export async function deleteAccount(
  userId: string,
  accountId: string,
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) throw new Error("Firebase is not configured.");
  await deleteDoc(doc(db, "users", userId, "accounts", accountId));
}
