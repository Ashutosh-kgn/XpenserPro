"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MonthlyCashFlowPoint } from "@/utils/analytics";
import { formatINR } from "@/utils/currency";

function formatCompactRupee(value: number): string {
  if (Math.abs(value) >= 100000) {
    return `₹${(value / 100000).toFixed(1)}L`;
  }
  if (Math.abs(value) >= 1000) {
    return `₹${(value / 1000).toFixed(0)}k`;
  }
  return `₹${value}`;
}

export function SpendingTrendChart({ data }: { data: MonthlyCashFlowPoint[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">
        Monthly spending trend will appear once transactions are logged.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="var(--border)"
          />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            axisLine={{ stroke: "var(--border)" }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={formatCompactRupee}
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--surface)",
              borderColor: "var(--border)",
              borderRadius: "10px",
              fontSize: "12px",
              color: "var(--foreground)",
            }}
            formatter={(value) =>
              formatINR(Math.round(Number(value ?? 0) * 100))
            }
          />
          <Line
            type="monotone"
            dataKey="expenseRupees"
            name="Spending"
            stroke="var(--expense)"
            strokeWidth={2}
            dot={{ r: 3, fill: "var(--expense)" }}
            activeDot={{ r: 5 }}
          />
          <Line
            type="monotone"
            dataKey="netRupees"
            name="Net Savings"
            stroke="var(--info)"
            strokeWidth={2}
            dot={{ r: 3, fill: "var(--info)" }}
            activeDot={{ r: 5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
