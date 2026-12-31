import { getDocs, orderBy, query } from "firebase/firestore";
import { getFirebaseDb, userCollectionRef } from "@/firebase/firestore";
import type {
  Budget,
  Category,
  FinancialAccount,
  SavingsGoal,
  Transaction,
} from "@/types/finance";

export interface WorkspaceSnapshot {
  transactions: Transaction[];
  accounts: FinancialAccount[];
  budgets: Budget[];
  goals: SavingsGoal[];
  categories: Category[];
}

export async function fetchWorkspaceSnapshot(
  userId: string,
): Promise<WorkspaceSnapshot> {
  const db = getFirebaseDb();
  if (!db) {
    return {
      transactions: [],
      accounts: [],
      budgets: [],
      goals: [],
      categories: [],
    };
  }

  const [txSnap, accSnap, budgetSnap, goalSnap, catSnap] = await Promise.all([
    getDocs(
      query(
        userCollectionRef(db, userId, "transactions"),
        orderBy("date", "desc"),
      ),
    ),
    getDocs(userCollectionRef(db, userId, "accounts")),
    getDocs(userCollectionRef(db, userId, "budgets")),
    getDocs(userCollectionRef(db, userId, "goals")),
    getDocs(userCollectionRef(db, userId, "categories")),
  ]);

  return {
    transactions: txSnap.docs.map(
      (d) => ({ id: d.id, ...d.data() }) as Transaction,
    ),
    accounts: accSnap.docs.map(
      (d) => ({ id: d.id, ...d.data() }) as FinancialAccount,
    ),
    budgets: budgetSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as Budget),
    goals: goalSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as SavingsGoal),
    categories: catSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as Category),
  };
}
