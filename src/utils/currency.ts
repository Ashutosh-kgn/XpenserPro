/**
 * XpenserPro Financial Arithmetic & Formatting Utilities
 *
 * Monetary values are stored strictly as integer minor units (paise for INR)
 * to eliminate IEEE-754 floating-point rounding drift in totals and ledgers.
 * Example: ₹100.50 -> 10050 paise.
 */

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const inrWholeFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/** Maximum allowed single amount in paise (₹1,00,00,00,000.00 = ₹100 crore). */
export const MAX_AMOUNT_PAISE = 100_000_000_000;

/**
 * Convert a rupee string or number (e.g. "1500.50") to exact integer paise.
 * Throws if the value is non-finite, exceeds bounds, or is negative when disallowed.
 */
export function rupeesToPaise(
  value: number | string,
  options: { allowNegative?: boolean } = {},
): number {
  const numeric =
    typeof value === "string" ? Number(value.replaceAll(",", "").trim()) : value;

  if (!Number.isFinite(numeric)) {
    throw new Error("Amount must be a valid finite number.");
  }
  if (!options.allowNegative && numeric < 0) {
    throw new Error("Amount cannot be negative.");
  }

  const paise = Math.round(numeric * 100);
  if (!Number.isSafeInteger(paise) || Math.abs(paise) > MAX_AMOUNT_PAISE) {
    throw new Error("Amount exceeds the maximum permitted limit.");
  }

  return paise;
}

/**
 * Convert integer paise back to a rupee floating value for chart axes/inputs only.
 */
export function paiseToRupees(paise: number): number {
  if (!Number.isInteger(paise)) {
    throw new Error("Internal monetary value must be an integer in paise.");
  }
  return paise / 100;
}

/**
 * Format integer paise as Indian Rupee currency (e.g. ₹1,50,000.00 or ₹1,50,000).
 */
export function formatINR(
  paise: number,
  options: { showDecimals?: boolean } = {},
): string {
  const rupees = paise / 100;
  if (options.showDecimals === false && paise % 100 === 0) {
    return inrWholeFormatter.format(rupees);
  }
  return options.showDecimals === false
    ? inrWholeFormatter.format(Math.round(rupees))
    : inrFormatter.format(rupees);
}

/**
 * Compute percentage safely without NaN/Infinity.
 */
export function safePercentage(partPaise: number, totalPaise: number): number {
  if (totalPaise <= 0) {
    return 0;
  }
  return Math.round((partPaise / totalPaise) * 1000) / 10;
}
