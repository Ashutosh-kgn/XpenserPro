import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  LayoutDashboard,
  PiggyBank,
  ReceiptText,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export interface DashboardNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const dashboardNavItems: DashboardNavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Transactions", href: "/transactions", icon: ReceiptText },
  { label: "Income", href: "/income", icon: ArrowUpRight },
  { label: "Expenses", href: "/expenses", icon: ArrowDownRight },
  { label: "Budgets", href: "/budgets", icon: SlidersHorizontal },
  { label: "Savings Goals", href: "/goals", icon: PiggyBank },
  { label: "Analytics", href: "/analytics", icon: BarChart3 },
  { label: "Intelligence", href: "/intelligence", icon: Sparkles },
  { label: "Accounts", href: "/accounts", icon: Wallet },
  { label: "Settings", href: "/settings", icon: Settings },
];
