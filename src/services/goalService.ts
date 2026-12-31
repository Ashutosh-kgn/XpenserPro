import { deleteDoc, doc, getDocs, setDoc, updateDoc } from "firebase/firestore";
import { getFirebaseDb, userCollectionRef } from "@/firebase/firestore";
import type { SavingsGoal } from "@/types/finance";

export interface GoalWriteInput {
  name: string;
  targetPaise: number;
  savedPaise: number;
  targetDate?: string;
  description?: string;
}

export async function listGoals(userId: string): Promise<SavingsGoal[]> {
  const db = getFirebaseDb();
  if (!db) return [];
  const snap = await getDocs(userCollectionRef(db, userId, "goals"));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }) as SavingsGoal)
    .sort((a, b) => Number(a.isCompleted) - Number(b.isCompleted));
}

export async function createGoal(
  userId: string,
  input: GoalWriteInput,
): Promise<SavingsGoal> {
  const db = getFirebaseDb();
  if (!db) throw new Error("Firebase is not configured.");
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const goal: SavingsGoal = {
    id,
    name: input.name.trim(),
    targetPaise: input.targetPaise,
    savedPaise: input.savedPaise,
    ...(input.targetDate ? { targetDate: input.targetDate } : {}),
    ...(input.description ? { description: input.description.trim() } : {}),
    isCompleted: input.savedPaise >= input.targetPaise,
    createdAt: now,
    updatedAt: now,
  };
  await setDoc(doc(db, "users", userId, "goals", id), goal);
  return goal;
}

export async function updateGoal(
  userId: string,
  existing: SavingsGoal,
  input: GoalWriteInput,
): Promise<SavingsGoal> {
  const db = getFirebaseDb();
  if (!db) throw new Error("Firebase is not configured.");
  const now = new Date().toISOString();
  const updated: SavingsGoal = {
    ...existing,
    name: input.name.trim(),
    targetPaise: input.targetPaise,
    savedPaise: input.savedPaise,
    ...(input.targetDate ? { targetDate: input.targetDate } : { targetDate: undefined }),
    ...(input.description ? { description: input.description.trim() } : { description: undefined }),
    isCompleted: input.savedPaise >= input.targetPaise,
    updatedAt: now,
  };
  const clean = Object.fromEntries(
    Object.entries(updated).filter(([, value]) => value !== undefined),
  );
  await setDoc(doc(db, "users", userId, "goals", existing.id), clean);
  return updated;
}

export async function addGoalContribution(
  userId: string,
  existing: SavingsGoal,
  addPaise: number,
): Promise<SavingsGoal> {
  const db = getFirebaseDb();
  if (!db) throw new Error("Firebase is not configured.");
  const nextSaved = existing.savedPaise + addPaise;
  const isCompleted = nextSaved >= existing.targetPaise;
  const now = new Date().toISOString();
  await updateDoc(doc(db, "users", userId, "goals", existing.id), {
    savedPaise: nextSaved,
    isCompleted,
    updatedAt: now,
  });
  return { ...existing, savedPaise: nextSaved, isCompleted, updatedAt: now };
}

export async function deleteGoal(userId: string, goalId: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) throw new Error("Firebase is not configured.");
  await deleteDoc(doc(db, "users", userId, "goals", goalId));
}
