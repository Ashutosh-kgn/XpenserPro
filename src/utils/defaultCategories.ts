import type { Category } from "@/types/finance";

export const DEFAULT_CATEGORIES: Category[] = [
  // Food
  { id: "groceries", name: "Groceries", group: "food", type: "expense", icon: "shopping-basket", color: "#10b981", isDefault: true },
  { id: "restaurants", name: "Restaurants", group: "food", type: "expense", icon: "utensils", color: "#e05a5a", isDefault: true },
  { id: "coffee", name: "Coffee", group: "food", type: "expense", icon: "coffee", color: "#c9a24b", isDefault: true },

  // Lifestyle
  { id: "shopping", name: "Shopping", group: "lifestyle", type: "expense", icon: "shopping-bag", color: "#5d94d4", isDefault: true },
  { id: "entertainment", name: "Entertainment", group: "lifestyle", type: "expense", icon: "film", color: "#8c7ae6", isDefault: true },
  { id: "travel", name: "Travel", group: "lifestyle", type: "expense", icon: "plane", color: "#3f73b0", isDefault: true },

  // Essential
  { id: "rent", name: "Rent", group: "essential", type: "expense", icon: "home", color: "#e05a5a", isDefault: true },
  { id: "electricity", name: "Electricity", group: "essential", type: "expense", icon: "zap", color: "#d4af59", isDefault: true },
  { id: "internet", name: "Internet", group: "essential", type: "expense", icon: "wifi", color: "#5d94d4", isDefault: true },
  { id: "healthcare", name: "Healthcare", group: "essential", type: "expense", icon: "heart-pulse", color: "#dc4c4c", isDefault: true },
  { id: "education", name: "Education", group: "essential", type: "expense", icon: "graduation-cap", color: "#4f86c6", isDefault: true },
  { id: "transportation", name: "Transportation", group: "essential", type: "expense", icon: "car", color: "#7f8c9a", isDefault: true },

  // Financial (Income / Transfer / Savings)
  { id: "salary", name: "Salary", group: "financial", type: "income", icon: "briefcase", color: "#10b981", isDefault: true },
  { id: "freelance", name: "Freelance", group: "financial", type: "income", icon: "laptop", color: "#0d9f6e", isDefault: true },
  { id: "business", name: "Business", group: "financial", type: "income", icon: "building-2", color: "#10b981", isDefault: true },
  { id: "investments", name: "Investments", group: "financial", type: "income", icon: "trending-up", color: "#d4af59", isDefault: true },
  { id: "rental_income", name: "Rental Income", group: "financial", type: "income", icon: "key", color: "#0d9f6e", isDefault: true },
  { id: "other_income", name: "Other Income", group: "financial", type: "income", icon: "plus-circle", color: "#10b981", isDefault: true },
  { id: "savings", name: "Savings", group: "financial", type: "transfer", icon: "piggy-bank", color: "#d4af59", isDefault: true },
  { id: "account_transfer", name: "Account Transfer", group: "financial", type: "transfer", icon: "arrow-left-right", color: "#5d94d4", isDefault: true },
  { id: "other_expense", name: "Other", group: "financial", type: "expense", icon: "tag", color: "#949ba8", isDefault: true },
];
