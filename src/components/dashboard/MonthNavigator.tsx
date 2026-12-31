"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/utils/cn";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function SlideControl({
  onStep,
  prevLabel,
  nextLabel,
  title,
  children,
  className,
}: {
  onStep: (delta: number) => void;
  prevLabel: string;
  nextLabel: string;
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  const dragStartX = React.useRef<number | null>(null);

  return (
    <div
      className={cn(
        "flex items-center gap-0.5 touch-pan-y cursor-ew-resize",
        className,
      )}
      title={title}
      onPointerDown={(e) => {
        dragStartX.current = e.clientX;
      }}
      onPointerUp={(e) => {
        if (dragStartX.current === null) return;
        const dx = e.clientX - dragStartX.current;
        dragStartX.current = null;
        if (Math.abs(dx) >= 24) {
          onStep(dx < 0 ? 1 : -1);
        }
      }}
      onWheel={(e) => {
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 6) {
          e.preventDefault();
          onStep(e.deltaX > 0 ? 1 : -1);
        }
      }}
    >
      <button
        type="button"
        onClick={() => onStep(-1)}
        aria-label={prevLabel}
        className="inline-flex h-6 w-5 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground cursor-pointer"
      >
        <ChevronLeft className="h-3 w-3" aria-hidden="true" />
      </button>
      {children}
      <button
        type="button"
        onClick={() => onStep(1)}
        aria-label={nextLabel}
        className="inline-flex h-6 w-5 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground cursor-pointer"
      >
        <ChevronRight className="h-3 w-3" aria-hidden="true" />
      </button>
    </div>
  );
}

export interface MonthNavigatorProps {
  year: number;
  monthIndex: number; // 0..11
  currentMonthKey: string; // YYYY-MM
  onChange: (nextYear: number, nextMonthIndex: number) => void;
  className?: string;
}

export function MonthNavigator({
  year,
  monthIndex,
  currentMonthKey,
  onChange,
  className,
}: MonthNavigatorProps) {
  const shouldReduceMotion = useReducedMotion();

  const currentYear = Number(currentMonthKey.slice(0, 4));
  const currentMonthIdx = Number(currentMonthKey.slice(5, 7)) - 1;
  const isCurrentSelected =
    year === currentYear && monthIndex === currentMonthIdx;

  const stepMonth = (delta: number) => {
    const total = year * 12 + monthIndex + delta;
    onChange(Math.floor(total / 12), ((total % 12) + 12) % 12);
  };

  const stepYear = (delta: number) => {
    onChange(year + delta, monthIndex);
  };

  return (
    <nav
      aria-label="Compact month and year slider"
      className={cn(
        "glass-surface inline-flex h-9 items-center gap-1 rounded-lg px-1.5 shadow-xs select-none",
        className,
      )}
    >
      <SlideControl
        onStep={stepYear}
        prevLabel="Previous year"
        nextLabel="Next year"
        title="Click arrows or slide horizontally to change year"
        className="border-r border-border pr-1.5"
      >
        <div className="relative min-w-[2.5rem] overflow-hidden text-center">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={year}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.14 }}
              className="block font-mono text-[11px] font-semibold tabular-nums text-foreground"
              aria-live="polite"
            >
              {year}
            </motion.span>
          </AnimatePresence>
        </div>
      </SlideControl>

      <SlideControl
        onStep={stepMonth}
        prevLabel="Previous month"
        nextLabel="Next month"
        title="Click arrows or slide horizontally to change month"
      >
        <div className="relative min-w-[3rem] overflow-hidden text-center">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={`${year}-${monthIndex}`}
              initial={shouldReduceMotion ? false : { opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0, x: -8 }}
              transition={{ duration: 0.14 }}
              className="inline-flex items-center justify-center rounded bg-income px-2 py-0.5 font-mono text-[11px] font-semibold text-white"
              aria-live="polite"
            >
              {MONTHS[monthIndex]}
            </motion.span>
          </AnimatePresence>
        </div>
      </SlideControl>

      {!isCurrentSelected ? (
        <button
          type="button"
          onClick={() => onChange(currentYear, currentMonthIdx)}
          title="Jump to current month"
          aria-label="Jump to current month"
          className="ml-0.5 inline-flex h-6 w-6 items-center justify-center rounded border-l border-border pl-1 text-muted-foreground transition-colors hover:text-income cursor-pointer"
        >
          <Calendar className="h-3 w-3" aria-hidden="true" />
        </button>
      ) : null}
    </nav>
  );
}
