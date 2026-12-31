import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "@/utils/validation";
import { transactionFormSchema } from "@/utils/transactionValidation";

describe("XpenserPro Zod validation schemas", () => {
  it("validates login credentials", () => {
    expect(loginSchema.safeParse({ email: "a@b.com", password: "password1" }).success).toBe(true);
    expect(loginSchema.safeParse({ email: "bad", password: "123" }).success).toBe(false);
  });

  it("rejects mismatched registration passwords", () => {
    const res = registerSchema.safeParse({
      displayName: "Aarav",
      email: "aarav@example.com",
      password: "Password123",
      confirmPassword: "DifferentPassword",
    });
    expect(res.success).toBe(false);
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
