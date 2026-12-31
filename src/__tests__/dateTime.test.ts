import { describe, expect, it } from "vitest";
import {
  formatLiveClockDisplay,
  formatLocalDateISO,
  formatLocalMonthKey,
  getDaysAgoLocalISO,
} from "@/utils/dateTime";

describe("dateTime utilities", () => {
  it("formats local calendar dates without UTC shifting", () => {
    const localDate = new Date(2027, 0, 1, 0, 15, 0); // 1 Jan 2027 00:15 local
    expect(formatLocalDateISO(localDate)).toBe("2027-01-01");
    expect(formatLocalMonthKey(localDate)).toBe("2027-01");
  });

  it("pads single-digit months and days", () => {
    const localDate = new Date(2027, 2, 5, 9, 30, 0); // 5 Mar 2027
    expect(formatLocalDateISO(localDate)).toBe("2027-03-05");
    expect(formatLocalMonthKey(localDate)).toBe("2027-03");
  });

  it("computes relative local cutoff dates across year boundaries", () => {
    const anchor = new Date(2027, 0, 3, 12, 0, 0); // 3 Jan 2027
    expect(getDaysAgoLocalISO(7, anchor)).toBe("2026-12-27");
    expect(getDaysAgoLocalISO(0, anchor)).toBe("2027-01-03");
  });

  it("formats live clock display with date, time, and timezone", () => {
    const sample = new Date(2027, 0, 1, 14, 5, 9);
    const display = formatLiveClockDisplay(sample);
    expect(display.dateLabel).toMatch(/2027/);
    expect(display.timeLabel.length).toBeGreaterThan(0);
    expect(display.timezone.length).toBeGreaterThan(0);
  });
});
