"use client";

import * as React from "react";
import {
  formatLiveClockDisplay,
  formatLocalDateISO,
  formatLocalMonthKey,
  getLocalCurrentMonthKey,
  getLocalTodayISO,
} from "@/utils/dateTime";

export interface DateTimeContextValue {
  /** Live synced Date on the client, or `null` during SSR/initial hydration. */
  now: Date | null;
  /** Local `YYYY-MM-DD`, auto-updated at midnight and on tab focus/wake. */
  todayISO: string;
  /** Local `YYYY-MM`, auto-updated on month rollover and on tab focus/wake. */
  currentMonthKey: string;
  /** Local 4-digit year, auto-updated on year rollover. */
  currentYear: number;
  /** Formatted local date label (e.g. `1 Jan 2027`). */
  dateLabel: string;
  /** Formatted local time label (e.g. `01:30:12 am`). */
  timeLabel: string;
  /** Detected IANA timezone (e.g. `Asia/Kolkata`). */
  timezone: string;
  /** `true` once hydrated and synced with the device clock. */
  synced: boolean;
  /** Force an immediate clock resync. */
  resync: () => void;
}

const DateTimeContext = React.createContext<DateTimeContextValue | null>(null);

const SSR_YEAR = 2026;
const SSR_MONTH_KEY = "2026-12";
const SSR_TODAY_ISO = "2026-12-31";

export function DateTimeProvider({ children }: { children: React.ReactNode }) {
  const [now, setNow] = React.useState<Date | null>(null);

  const resync = React.useCallback(() => {
    setNow(new Date());
  }, []);

  React.useEffect(() => {
    const tick = () => setNow(new Date());
    tick();

    const intervalId = window.setInterval(tick, 1000);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        tick();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", tick);
    window.addEventListener("online", tick);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", tick);
      window.removeEventListener("online", tick);
    };
  }, []);

  const value = React.useMemo<DateTimeContextValue>(() => {
    if (!now) {
      return {
        now: null,
        todayISO: SSR_TODAY_ISO,
        currentMonthKey: SSR_MONTH_KEY,
        currentYear: SSR_YEAR,
        dateLabel: "",
        timeLabel: "",
        timezone: "",
        synced: false,
        resync,
      };
    }

    const { dateLabel, timeLabel, timezone } = formatLiveClockDisplay(now);
    return {
      now,
      todayISO: formatLocalDateISO(now),
      currentMonthKey: formatLocalMonthKey(now),
      currentYear: now.getFullYear(),
      dateLabel,
      timeLabel,
      timezone,
      synced: true,
      resync,
    };
  }, [now, resync]);

  return (
    <DateTimeContext.Provider value={value}>
      {children}
    </DateTimeContext.Provider>
  );
}

/**
 * Access the auto-synced local date and time context.
 * Safe even if rendered outside `DateTimeProvider` in isolated tests.
 */
export function useDateTime(): DateTimeContextValue {
  const ctx = React.useContext(DateTimeContext);
  if (ctx) return ctx;

  return {
    now: null,
    todayISO: getLocalTodayISO(),
    currentMonthKey: getLocalCurrentMonthKey(),
    currentYear: new Date().getFullYear(),
    dateLabel: "",
    timeLabel: "",
    timezone: "",
    synced: false,
    resync: () => {},
  };
}

/** Hydration-safe auto-synced current year for static Server Components like the footer. */
export function LiveYear({ fallback = SSR_YEAR }: { fallback?: number }) {
  const { currentYear, synced } = useDateTime();
  return <span suppressHydrationWarning>{synced ? currentYear : fallback}</span>;
}
