import { describe, expect, it } from "vitest";
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
} from "@/utils/validation";
import { transactionFormSchema } from "@/utils/transactionValidation";

describe("XpenserPro Zod validation schemas", () => {
  it("validates login credentials", () => {
    expect(loginSchema.safeParse({ email: "a@b.com", password: "password1" }).success).toBe(true);
    expect(loginSchema.safeParse({ email: "bad", password: "123" }).success).toBe(false);
  });

  it("enforces hidden strong password rules on registration without leaking details", () => {
    const weak = registerSchema.safeParse({
      displayName: "Aarav",
      email: "aarav@example.com",
      password: "Password123",
      confirmPassword: "Password123",
    });
    expect(weak.success).toBe(false);
    if (!weak.success) {
      expect(weak.error.issues[0]?.message).toBe(
        "Please choose a stronger password.",
      );
    }

    const strong = registerSchema.safeParse({
      displayName: "Aarav",
      email: "aarav@example.com",
      password: "Strong@Password1",
      confirmPassword: "Strong@Password1",
    });
    expect(strong.success).toBe(true);
  });

  it("rejects mismatched registration passwords", () => {
    const res = registerSchema.safeParse({
      displayName: "Aarav",
      email: "aarav@example.com",
      password: "Strong@Password1",
      confirmPassword: "Different@Password2",
    });
    expect(res.success).toBe(false);
  });

  it("validates change password schema", () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "Old@Password1",
        newPassword: "New@Password2",
        confirmNewPassword: "New@Password2",
      }).success,
    ).toBe(true);

    expect(
      changePasswordSchema.safeParse({
        currentPassword: "Old@Password1",
        newPassword: "Old@Password1",
        confirmNewPassword: "Old@Password1",
      }).success,
    ).toBe(false);

    expect(
      changePasswordSchema.safeParse({
        currentPassword: "Old@Password1",
        newPassword: "weak",
        confirmNewPassword: "weak",
      }).success,
    ).toBe(false);
  });

  it("rejects transfers between the same account", () => {
    const res = transactionFormSchema.safeParse({
      title: "Self transfer",
      amountRupees: "1000",
      type: "transfer",
      categoryId: "account_transfer",
      date: "2026-12-10",
      paymentMethod: "bank_transfer",
      accountId: "acc1",
      toAccountId: "acc1",
    });
    expect(res.success).toBe(false);
  });

  it("rejects non-positive transaction amounts", () => {
    const res = transactionFormSchema.safeParse({
      title: "Coffee",
      amountRupees: "0",
      type: "expense",
      categoryId: "coffee",
      date: "2026-12-10",
      paymentMethod: "upi",
      accountId: "acc1",
    });
    expect(res.success).toBe(false);
  });
});
