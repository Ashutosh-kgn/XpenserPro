import { z } from "zod";

export const transactionFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Enter a transaction title.")
      .max(160, "Title must be 160 characters or fewer."),
    amountRupees: z
      .string()
      .trim()
      .refine((val) => {
        const num = Number(val.replaceAll(",", ""));
        return Number.isFinite(num) && num > 0;
      }, "Enter an amount greater than ₹0."),
    type: z.enum(["income", "expense", "transfer"]),
    categoryId: z.string().min(1, "Select a category."),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format."),
    paymentMethod: z.enum([
      "upi",
      "card",
      "bank_transfer",
      "cash",
      "net_banking",
      "other",
    ]),
    accountId: z.string().default("general"),
    toAccountId: z.string().optional(),
    description: z.string().max(500, "Description is too long.").optional(),
  })
  .refine(
    (data) =>
      data.type !== "transfer" ||
      !data.toAccountId ||
      data.toAccountId !== data.accountId,
    {
      message: "Source and destination accounts must be different.",
      path: ["toAccountId"],
    },
  );

export type TransactionFormValues = z.infer<typeof transactionFormSchema>;
