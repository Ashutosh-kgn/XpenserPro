import {
  doc,
  getDocs,
  orderBy,
  query,
  runTransaction,
  setDoc,
} from "firebase/firestore";
import { getFirebaseDb, userCollectionRef } from "@/firebase/firestore";
import type {
  Category,
  FinancialAccount,
  PaymentMethod,
  Transaction,
  TransactionType,
} from "@/types/finance";
import { DEFAULT_CATEGORIES } from "@/utils/defaultCategories";

export interface TransactionWriteInput {
  title: string;
  amountPaise: number;
  type: TransactionType;
  categoryId: string;
  categoryName: string;
  date: string;
  paymentMethod: PaymentMethod;
  accountId: string;
  toAccountId?: string;
  description?: string;
}

function deltaForAccount(
  tx: {
    type: TransactionType;
    amountPaise: number;
    accountId: string;
    toAccountId?: string;
  },
  accountId: string,
): number {
  if (tx.type === "income" && tx.accountId === accountId) {
    return tx.amountPaise;
  }
  if (tx.type === "expense" && tx.accountId === accountId) {
    return -tx.amountPaise;
  }
  if (tx.type === "transfer") {
    if (tx.accountId === accountId) return -tx.amountPaise;
    if (tx.toAccountId === accountId) return tx.amountPaise;
  }
  return 0;
}

export async function listTransactions(userId: string): Promise<Transaction[]> {
  const db = getFirebaseDb();
  if (!db) return [];
  const snap = await getDocs(
    query(userCollectionRef(db, userId, "transactions"), orderBy("date", "desc")),
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Transaction);
}

export async function listCategories(userId: string): Promise<Category[]> {
  const db = getFirebaseDb();
  if (!db) return DEFAULT_CATEGORIES;
  const snap = await getDocs(userCollectionRef(db, userId, "categories"));
  if (snap.empty) return DEFAULT_CATEGORIES;
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Category);
}

export async function listAccounts(userId: string): Promise<FinancialAccount[]> {
  const db = getFirebaseDb();
  if (!db) return [];
  const snap = await getDocs(userCollectionRef(db, userId, "accounts"));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as FinancialAccount);
}

export async function createCustomCategory(
  userId: string,
  input: { name: string; type: TransactionType; color?: string },
): Promise<Category> {
  const db = getFirebaseDb();
  if (!db) throw new Error("Firebase is not configured.");
  const slug = input.name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
  const id = `custom_${slug || crypto.randomUUID().slice(0, 6)}`;
  const category: Category = {
    id,
    name: input.name.trim(),
    group: "custom",
    type: input.type,
    icon: "tag",
    color: input.color ?? "#5d94d4",
    isDefault: false,
  };
  await setDoc(doc(db, "users", userId, "categories", id), category);
  return category;
}

export async function createTransaction(
  userId: string,
  input: TransactionWriteInput,
): Promise<Transaction> {
  const db = getFirebaseDb();
  if (!db) throw new Error("Firebase is not configured.");

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const txRef = doc(db, "users", userId, "transactions", id);

  const record: Transaction = {
    id,
    title: input.title,
    amountPaise: input.amountPaise,
    type: input.type,
    categoryId: input.categoryId,
    categoryName: input.categoryName,
    date: input.date,
    paymentMethod: input.paymentMethod,
    accountId: input.accountId,
    ...(input.toAccountId ? { toAccountId: input.toAccountId } : {}),
    ...(input.description ? { description: input.description } : {}),
    createdAt: now,
    updatedAt: now,
  };

  await runTransaction(db, async (txn) => {
    const touchedAccountIds = new Set<string>();
    if (record.accountId && record.accountId !== "general") {
      touchedAccountIds.add(record.accountId);
    }
    if (record.toAccountId && record.toAccountId !== "general") {
      touchedAccountIds.add(record.toAccountId);
    }

    for (const accId of touchedAccountIds) {
      const accRef = doc(db, "users", userId, "accounts", accId);
      const accSnap = await txn.get(accRef);
      if (accSnap.exists()) {
        const current = accSnap.data() as FinancialAccount;
        const delta = deltaForAccount(record, accId);
        if (delta !== 0) {
          txn.update(accRef, {
            currentBalancePaise: current.currentBalancePaise + delta,
            updatedAt: now,
          });
        }
      }
    }

    txn.set(txRef, record);
  });

  return record;
}

export async function updateTransaction(
  userId: string,
  existing: Transaction,
  input: TransactionWriteInput,
): Promise<Transaction> {
  const db = getFirebaseDb();
  if (!db) throw new Error("Firebase is not configured.");

  const now = new Date().toISOString();
  const txRef = doc(db, "users", userId, "transactions", existing.id);

  const updated: Transaction = {
    ...existing,
    title: input.title,
    amountPaise: input.amountPaise,
    type: input.type,
    categoryId: input.categoryId,
    categoryName: input.categoryName,
    date: input.date,
    paymentMethod: input.paymentMethod,
    accountId: input.accountId,
    ...(input.toAccountId ? { toAccountId: input.toAccountId } : { toAccountId: undefined }),
    ...(input.description ? { description: input.description } : { description: undefined }),
    updatedAt: now,
  };

  await runTransaction(db, async (txn) => {
    const touched = new Set<string>();
    for (const id of [
      existing.accountId,
      existing.toAccountId,
      updated.accountId,
      updated.toAccountId,
    ]) {
      if (id && id !== "general") touched.add(id);
    }

    for (const accId of touched) {
      const accRef = doc(db, "users", userId, "accounts", accId);
      const accSnap = await txn.get(accRef);
      if (accSnap.exists()) {
        const current = accSnap.data() as FinancialAccount;
        const revertDelta = -deltaForAccount(existing, accId);
        const applyDelta = deltaForAccount(updated, accId);
        const net = revertDelta + applyDelta;
        if (net !== 0) {
          txn.update(accRef, {
            currentBalancePaise: current.currentBalancePaise + net,
            updatedAt: now,
          });
        }
      }
    }

    const cleanRecord = Object.fromEntries(
      Object.entries(updated).filter(([, value]) => value !== undefined),
    );
    txn.set(txRef, cleanRecord);
  });

  return updated;
}

export async function deleteTransaction(
  userId: string,
  existing: Transaction,
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) throw new Error("Firebase is not configured.");

  const now = new Date().toISOString();
  const txRef = doc(db, "users", userId, "transactions", existing.id);

  await runTransaction(db, async (txn) => {
    const touched = new Set<string>();
    if (existing.accountId && existing.accountId !== "general") {
      touched.add(existing.accountId);
    }
    if (existing.toAccountId && existing.toAccountId !== "general") {
      touched.add(existing.toAccountId);
    }

    for (const accId of touched) {
      const accRef = doc(db, "users", userId, "accounts", accId);
      const accSnap = await txn.get(accRef);
      if (accSnap.exists()) {
        const current = accSnap.data() as FinancialAccount;
        const revertDelta = -deltaForAccount(existing, accId);
        if (revertDelta !== 0) {
          txn.update(accRef, {
            currentBalancePaise: current.currentBalancePaise + revertDelta,
            updatedAt: now,
          });
        }
      }
    }

    txn.delete(txRef);
  });
}
