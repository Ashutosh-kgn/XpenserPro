import { describe, expect, it } from "vitest";
import {
  formatINR,
  paiseToRupees,
  rupeesToPaise,
  safePercentage,
} from "@/utils/currency";

describe("XpenserPro currency & integer-paise math", () => {
  it("converts rupee strings and numbers into exact integer paise", () => {
    expect(rupeesToPaise(100.5)).toBe(10050);
    expect(rupeesToPaise("1,50,000.25")).toBe(15000025);
    expect(rupeesToPaise(0.1) + rupeesToPaise(0.2)).toBe(30);
  });

  it("rejects negative amounts unless explicitly allowed", () => {
    expect(() => rupeesToPaise(-10)).toThrow();
    expect(rupeesToPaise(-25.5, { allowNegative: true })).toBe(-2550);
  });

  it("formats INR values using Indian numbering system", () => {
    expect(formatINR(15000000, { showDecimals: false })).toBe("₹1,50,000");
    expect(formatINR(10050)).toBe("₹100.50");
  });

  it("converts integer paise back to rupees and rejects non-integers", () => {
    expect(paiseToRupees(10050)).toBe(100.5);
    expect(() => paiseToRupees(10.5)).toThrow();
  });

  it("calculates safe percentages without NaN or Infinity", () => {
    expect(safePercentage(5000, 0)).toBe(0);
    expect(safePercentage(2500, 10000)).toBe(25);
    expect(safePercentage(10800, 10000)).toBe(108);
  });
});
