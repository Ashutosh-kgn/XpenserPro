import {
  deleteDoc,
  doc,
  getDocs,
  setDoc,
} from "firebase/firestore";
import { getFirebaseDb, userCollectionRef } from "@/firebase/firestore";
import type { Budget, BudgetPeriod } from "@/types/finance";

export interface BudgetWriteInput {
  name: string;
  period: BudgetPeriod;
  monthKey: string; // YYYY-MM
  categoryId?: string;
  allocatedPaise: number;
}

export async function listBudgets(userId: string): Promise<Budget[]> {
  const db = getFirebaseDb();
  if (!db) return [];
  const snap = await getDocs(userCollectionRef(db, userId, "budgets"));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }) as Budget)
    .sort((a, b) => b.monthKey.localeCompare(a.monthKey));
}

export async function createBudget(
  userId: string,
  input: BudgetWriteInput,
): Promise<Budget> {
  const db = getFirebaseDb();
  if (!db) throw new Error("Firebase is not configured.");
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const budget: Budget = {
    id,
    name: input.name.trim(),
    period: input.period,
    monthKey: input.monthKey,
    ...(input.categoryId ? { categoryId: input.categoryId } : {}),
    allocatedPaise: input.allocatedPaise,
    createdAt: now,
    updatedAt: now,
  };
  await setDoc(doc(db, "users", userId, "budgets", id), budget);
  return budget;
}

export async function updateBudget(
  userId: string,
  existing: Budget,
  input: BudgetWriteInput,
): Promise<Budget> {
  const db = getFirebaseDb();
  if (!db) throw new Error("Firebase is not configured.");
  const now = new Date().toISOString();
  const updated: Budget = {
    ...existing,
    name: input.name.trim(),
    period: input.period,
    monthKey: input.monthKey,
    allocatedPaise: input.allocatedPaise,
    ...(input.categoryId ? { categoryId: input.categoryId } : { categoryId: undefined }),
    updatedAt: now,
  };
  const clean = Object.fromEntries(
    Object.entries(updated).filter(([, value]) => value !== undefined),
  );
  await setDoc(doc(db, "users", userId, "budgets", existing.id), clean);
  return updated;
}

export async function deleteBudget(userId: string, budgetId: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) throw new Error("Firebase is not configured.");
  await deleteDoc(doc(db, "users", userId, "budgets", budgetId));
}
