"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Clock,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  X,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useDateTime } from "@/components/providers/DateTimeProvider";
import { Button, XpenserProLogo, Input, ThemeToggle, useToast } from "@/components/ui";
import { logoutUser } from "@/services/authService";
import { cn } from "@/utils/cn";
import { dashboardNavItems } from "./dashboardNavConfig";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile } = useAuth();
  const { dateLabel, timeLabel, timezone, synced, resync } = useDateTime();
  const { notify } = useToast();

  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [notifOpen, setNotifOpen] = React.useState(false);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const displayName = profile?.displayName || user?.displayName || "XpenserPro User";
  const email = profile?.email || user?.email || "";
  const initials = displayName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    try {
      await logoutUser();
      notify({ title: "Signed out", variant: "info" });
      router.replace("/login");
    } catch {
      notify({
        title: "Could not sign out",
        description: "Please try again.",
        variant: "error",
      });
    }
  };

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      router.push(`/transactions?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/transactions");
    }
  };

  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* Desktop collapsible sidebar */}
      <aside
        aria-label="Sidebar navigation"
        className={cn(
          "hidden lg:flex lg:flex-col lg:shrink-0 border-r border-border bg-surface transition-[width] duration-200",
          collapsed ? "w-[72px]" : "w-60",
        )}
      >
        <div
          className={cn(
            "flex h-16 items-center border-b border-border",
            collapsed ? "justify-center gap-1 px-2" : "justify-between px-4",
          )}
        >
          <Link href="/dashboard" aria-label="XpenserPro dashboard">
            <XpenserProLogo compact={collapsed} />
          </Link>
          {collapsed ? (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 shrink-0 text-muted-foreground"
              aria-label="Expand sidebar"
              title="Expand sidebar"
              onClick={() => setCollapsed(false)}
            >
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              onClick={() => setCollapsed(true)}
            >
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}
        </div>

        <nav aria-label="Dashboard sections" className="flex-1 space-y-1 p-3">
          {dashboardNavItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                  collapsed && "justify-center px-0",
                  active
                    ? "bg-surface-muted font-medium text-foreground"
                    : "text-muted-foreground hover:bg-surface-muted/60 hover:text-foreground",
                )}
              >
                <Icon
                  className={cn("h-4 w-4 shrink-0", active && "text-income")}
                  aria-hidden="true"
                />
                {!collapsed ? <span className="truncate">{item.label}</span> : null}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border p-3 space-y-2">
          {!collapsed ? (
            <div className="flex items-center gap-2.5 rounded-lg bg-surface-muted/50 px-2.5 py-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-foreground text-[11px] font-semibold text-background">
                {initials}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-foreground">
                  {displayName}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {email || "INR Workspace"}
                </p>
              </div>
            </div>
          ) : null}

          <Button
            variant="ghost"
            size={collapsed ? "icon" : "sm"}
            onClick={handleLogout}
            title={collapsed ? "Sign out" : undefined}
            aria-label="Sign out"
            className={cn(
              "text-muted-foreground hover:text-expense",
              collapsed ? "w-full h-9" : "w-full justify-start",
            )}
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            {!collapsed ? <span>Sign out</span> : null}
          </Button>
        </div>
      </aside>

      {/* Mobile navigation drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="presentation">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="relative z-10 flex h-full w-64 flex-col border-r border-border bg-surface"
          >
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
                <XpenserProLogo />
              </Link>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close navigation menu"
                onClick={() => setMobileOpen(false)}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
            <nav aria-label="Mobile dashboard sections" className="flex-1 space-y-1 p-3">
              {dashboardNavItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                      active
                        ? "bg-surface-muted font-medium text-foreground"
                        : "text-muted-foreground hover:bg-surface-muted/60 hover:text-foreground",
                    )}
                  >
                    <Icon
                      className={cn("h-4 w-4 shrink-0", active && "text-income")}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-border p-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="w-full justify-start text-muted-foreground hover:text-expense"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign out
              </Button>
            </div>
          </aside>
        </div>
      ) : null}

      {/* Main workspace column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass-surface sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-x-0 border-t-0 px-4 sm:px-6">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Button
              variant="outline"
              size="icon"
              className="lg:hidden shrink-0"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </Button>

            <form onSubmit={handleSearch} className="relative hidden max-w-sm flex-1 sm:block">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                aria-label="Search transactions"
                placeholder="Search transactions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-8 pl-8 text-xs"
              />
            </form>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {synced ? (
              <button
                type="button"
                onClick={resync}
                title={`Auto-synced local clock (${timezone}). Click to resync.`}
                aria-label={`Live date and time: ${dateLabel} ${timeLabel}`}
                className="hidden xl:inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface/80 px-2.5 py-1.5 text-[11px] font-mono text-muted-foreground hover:text-foreground transition-colors"
                suppressHydrationWarning
              >
                <span
                  className="h-1.5 w-1.5 rounded-full bg-income"
                  aria-hidden="true"
                />
                <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{dateLabel}</span>
                <span className="text-border">|</span>
                <span>{timeLabel}</span>
              </button>
            ) : null}

            <Link href="/transactions?new=1">
              <Button size="sm" variant="income" className="h-8 px-3 text-xs">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Add Transaction</span>
              </Button>
            </Link>

            <div className="relative">
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                aria-label="Notifications"
                aria-expanded={notifOpen}
                onClick={() => setNotifOpen((prev) => !prev)}
              >
                <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
              {notifOpen ? (
                <div className="glass-surface absolute right-0 mt-2 w-72 rounded-xl p-4 shadow-lg">
                  <p className="text-xs font-semibold text-foreground">
                    Notifications
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    No alerts right now. Budget threshold alerts will appear here
                    once budgets are configured.
                  </p>
                </div>
              ) : null}
            </div>

            <ThemeToggle className="h-8 w-8" />

            <Link
              href="/settings"
              aria-label="Account settings"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-[11px] font-semibold text-foreground hover:bg-surface-muted transition-colors"
            >
              {initials}
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
