/**
 * Local-timezone-safe date and time utilities for XpenserPro.
 *
 * Avoids `Date.prototype.toISOString().slice(0, 10)` for calendar dates,
 * which shifts dates backward for positive UTC offsets (e.g. IST UTC+5:30
 * between 00:00 and 05:29 local time).
 */

export function formatLocalDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatLocalMonthKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function getLocalTodayISO(): string {
  return formatLocalDateISO(new Date());
}

export function getLocalCurrentMonthKey(): string {
  return formatLocalMonthKey(new Date());
}

export function getDaysAgoLocalISO(days: number, from: Date = new Date()): string {
  const target = new Date(from);
  target.setDate(target.getDate() - days);
  return formatLocalDateISO(target);
}

export interface LiveClockDisplay {
  dateLabel: string;
  timeLabel: string;
  timezone: string;
}

export function formatLiveClockDisplay(date: Date): LiveClockDisplay {
  const dateLabel = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);

  const timeLabel = new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(date);

  const timezone =
    Intl.DateTimeFormat().resolvedOptions().timeZone || "Local";

  return { dateLabel, timeLabel, timezone };
}
