export type TransactionType = "income" | "expense" | "transfer";

export type AccountType =
  | "cash"
  | "bank"
  | "savings"
  | "credit_card"
  | "other";

export type PaymentMethod =
  | "upi"
  | "card"
  | "bank_transfer"
  | "cash"
  | "net_banking"
  | "other";

export type BudgetPeriod = "weekly" | "monthly";

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  currency: "INR";
  createdAt: string;
  updatedAt: string;
}

export interface FinancialAccount {
  id: string;
  name: string;
  type: AccountType;
  openingBalancePaise: number;
  currentBalancePaise: number;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  group: "food" | "lifestyle" | "essential" | "financial" | "custom";
  type: TransactionType;
  icon: string;
  color: string;
  isDefault: boolean;
}

export interface Transaction {
  id: string;
  title: string;
  amountPaise: number;
  type: TransactionType;
  categoryId: string;
  categoryName: string;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  accountId: string;
  toAccountId?: string; // Used only when type === "transfer"
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Budget {
  id: string;
  name: string;
  period: BudgetPeriod;
  monthKey: string; // YYYY-MM
  categoryId?: string; // undefined = overall budget
  allocatedPaise: number;
  createdAt: string;
  updatedAt: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetPaise: number;
  savedPaise: number;
  targetDate?: string; // YYYY-MM-DD
  description?: string;
  isCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserSettings {
  theme: "system" | "dark" | "light";
  currency: "INR";
  budgetAlertThresholdPercent: number; // default 80
  emailNotifications: boolean;
  dateFormat: "DD/MM/YYYY" | "YYYY-MM-DD";
}
