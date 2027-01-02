"use client";

import * as React from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import {
  Download,
  KeyRound,
  Plus,
  ShieldCheck,
  Tag,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
  Skeleton,
  useToast,
} from "@/components/ui";
import { isAppCheckConfigured } from "@/firebase/appCheck";
import { changeUserPassword, formatFirebaseAuthError } from "@/services/authService";
import { changePasswordSchema } from "@/utils/validation";
import {
  deleteCustomCategory,
  exportWorkspaceBackupJson,
  getUserSettings,
  saveUserSettings,
  updateDisplayName,
} from "@/services/settingsService";
import { createCustomCategory, listCategories } from "@/services/transactionService";
import type { Category, TransactionType, UserSettings } from "@/types/finance";

export function SettingsWorkspace() {
  const { user, profile, refreshProfile } = useAuth();
  const { setTheme } = useTheme();
  const { notify } = useToast();

  const [loading, setLoading] = React.useState(true);
  const [displayName, setDisplayName] = React.useState(profile?.displayName ?? "");
  const [settings, setSettings] = React.useState<UserSettings>({
    theme: "dark",
    currency: "INR",
    budgetAlertThresholdPercent: 80,
    emailNotifications: true,
    dateFormat: "DD/MM/YYYY",
  });
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [newCatName, setNewCatName] = React.useState("");
  const [newCatType, setNewCatType] = React.useState<TransactionType>("expense");
  const [saving, setSaving] = React.useState(false);

  // Change password state
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmNewPassword, setConfirmNewPassword] = React.useState("");
  const [passwordError, setPasswordError] = React.useState<string | null>(null);
  const [changingPassword, setChangingPassword] = React.useState(false);

  React.useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all([getUserSettings(user.uid), listCategories(user.uid)])
      .then(([prefs, cats]) => {
        if (!active) return;
        setSettings(prefs);
        setCategories(cats);
        setDisplayName(profile?.displayName || user.displayName || "");
      })
      .catch(() => {
        if (active) notify({ title: "Could not load settings", variant: "error" });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, profile?.displayName, notify]);

  const handleSaveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || !displayName.trim()) return;
    setSaving(true);
    try {
      await updateDisplayName(user.uid, displayName);
      await refreshProfile();
      notify({ title: "Profile updated", variant: "success" });
    } catch {
      notify({ title: "Could not update profile", variant: "error" });
    } finally {
      setSaving(false);
    }
  };

  const handleSavePreferences = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await saveUserSettings(user.uid, settings);
      setTheme(settings.theme);
      notify({ title: "Preferences saved", variant: "success" });
    } catch {
      notify({ title: "Could not save preferences", variant: "error" });
    } finally {
      setSaving(false);
    }
  };

  const handleAddCategory = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || !newCatName.trim()) return;
    try {
      const created = await createCustomCategory(user.uid, {
        name: newCatName.trim(),
        type: newCatType,
      });
      setCategories((prev) => [...prev, created]);
      setNewCatName("");
      notify({ title: `Added category "${created.name}"`, variant: "success" });
    } catch {
      notify({ title: "Could not create category", variant: "error" });
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    if (!user || cat.isDefault) return;
    try {
      await deleteCustomCategory(user.uid, cat.id);
      setCategories((prev) => prev.filter((item) => item.id !== cat.id));
      notify({ title: `Deleted "${cat.name}"`, variant: "info" });
    } catch {
      notify({ title: "Could not delete category", variant: "error" });
    }
  };

  const handleChangePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setPasswordError(null);
    const parsed = changePasswordSchema.safeParse({
      currentPassword,
      newPassword,
      confirmNewPassword,
    });
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message ?? "Please check your entries.";
      setPasswordError(firstIssue);
      return;
    }
    setChangingPassword(true);
    try {
      await changeUserPassword({
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      notify({ title: "Password updated successfully", variant: "success" });
    } catch (error) {
      setPasswordError(formatFirebaseAuthError(error));
    } finally {
      setChangingPassword(false);
    }
  };

  const handleExportBackup = async () => {
    if (!user) return;
    try {
      const json = await exportWorkspaceBackupJson(user.uid);
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `XpenserPro-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      notify({ title: "JSON backup downloaded", variant: "success" });
    } catch {
      notify({ title: "Backup export failed", variant: "error" });
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-48 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Profile, INR formatting preferences, custom categories, backups, and security.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Profile */}
        <Card>
          <CardHeader>
            <CardTitle>Profile Settings</CardTitle>
            <CardDescription>
              Email: <span className="font-mono text-foreground">{user?.email}</span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="settings-name">Full name</Label>
                <Input
                  id="settings-name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>
              <Button type="submit" size="sm" isLoading={saving}>
                Save Profile
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Preferences */}
        <Card>
          <CardHeader>
            <CardTitle>Currency, Theme &amp; Alerts</CardTitle>
            <CardDescription>Primary currency is Indian Rupee (INR · ₹).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="settings-theme">Theme</Label>
                <Select
                  id="settings-theme"
                  value={settings.theme}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      theme: e.target.value as UserSettings["theme"],
                    }))
                  }
                  options={[
                    { label: "Dark", value: "dark" },
                    { label: "Light", value: "light" },
                    { label: "System", value: "system" },
                  ]}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="settings-date-fmt">Date format</Label>
                <Select
                  id="settings-date-fmt"
                  value={settings.dateFormat}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      dateFormat: e.target.value as UserSettings["dateFormat"],
                    }))
                  }
                  options={[
                    { label: "DD/MM/YYYY", value: "DD/MM/YYYY" },
                    { label: "YYYY-MM-DD", value: "YYYY-MM-DD" },
                  ]}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="settings-threshold">
                Budget alert threshold ({settings.budgetAlertThresholdPercent}%)
              </Label>
              <Input
                id="settings-threshold"
                type="number"
                min="50"
                max="100"
                value={settings.budgetAlertThresholdPercent}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    budgetAlertThresholdPercent: Math.min(
                      100,
                      Math.max(50, Number(e.target.value) || 80),
                    ),
                  }))
                }
              />
            </div>

            <Button size="sm" onClick={handleSavePreferences} isLoading={saving}>
              Save Preferences
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Category Management */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-info" aria-hidden="true" />
            Category Management
          </CardTitle>
          <CardDescription>
            Built-in categories are protected; custom categories can be added or removed anytime.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleAddCategory} className="flex flex-wrap gap-2">
            <Input
              aria-label="New category name"
              placeholder="New category name"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              className="max-w-xs"
            />
            <Select
              aria-label="New category type"
              value={newCatType}
              onChange={(e) => setNewCatType(e.target.value as TransactionType)}
              options={[
                { label: "Expense", value: "expense" },
                { label: "Income", value: "income" },
                { label: "Transfer", value: "transfer" },
              ]}
              className="w-36"
            />
            <Button type="submit" size="sm" variant="income">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add
            </Button>
          </form>

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <span
                key={cat.id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-muted/60 px-2.5 py-1 text-xs"
              >
                <span className="font-medium text-foreground">{cat.name}</span>
                <Badge
                  variant={
                    cat.type === "income"
                      ? "income"
                      : cat.type === "expense"
                        ? "expense"
                        : "info"
                  }
                >
                  {cat.type}
                </Badge>
                {!cat.isDefault ? (
                  <button
                    type="button"
                    aria-label={`Delete ${cat.name}`}
                    onClick={() => handleDeleteCategory(cat)}
                    className="ml-0.5 text-muted-foreground hover:text-expense cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  </button>
                ) : null}
              </span>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Data Backup & Security */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Data Management</CardTitle>
            <CardDescription>
              Download a full JSON snapshot of your transactions, budgets, goals, and accounts.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" size="sm" onClick={handleExportBackup}>
              <Download className="h-4 w-4" aria-hidden="true" />
              Export JSON Backup
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-info" aria-hidden="true" />
              Change Password
            </CardTitle>
            <CardDescription>
              Re-authenticate with your current password before setting a new one.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleChangePassword} className="space-y-3" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="settings-current-password">Current password</Label>
                <Input
                  id="settings-current-password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="settings-new-password">New password</Label>
                <Input
                  id="settings-new-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="settings-confirm-new-password">
                  Confirm new password
                </Label>
                <Input
                  id="settings-confirm-new-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Confirm new password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                />
              </div>
              {passwordError ? (
                <p
                  role="alert"
                  className="rounded-lg border border-expense/30 bg-expense/10 px-3 py-2 text-xs text-expense"
                >
                  {passwordError}
                </p>
              ) : null}
              <Button type="submit" size="sm" isLoading={changingPassword}>
                Update Password
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Security Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-income" aria-hidden="true" />
            Security Status
          </CardTitle>
          <CardDescription>Tenant isolation and request protection.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-xs text-muted-foreground">
          <div className="flex items-center justify-between">
            <span>Firestore User Isolation Rules</span>
            <Badge variant="income">Configured</Badge>
          </div>
          <div className="flex items-center justify-between">
            <span>Firebase App Check</span>
            <Badge variant={isAppCheckConfigured() ? "income" : "muted"}>
              {isAppCheckConfigured() ? "Enabled" : "Optional Key Missing"}
            </Badge>
          </div>
          <div className="pt-2">
            <Link href="/forgot-password">
              <Button variant="outline" size="sm">
                Send Password Reset Email
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
