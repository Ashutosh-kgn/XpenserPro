"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { CategoryBreakdownItem } from "@/utils/analytics";
import { formatINR } from "@/utils/currency";

const PALETTE = [
  "#10b981",
  "#5d94d4",
  "#e05a5a",
  "#d4af59",
  "#8c7ae6",
  "#7f8c9a",
];

export function CategoryDonutChart({
  data,
}: {
  data: CategoryBreakdownItem[];
}) {
  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">
        No expenses recorded in this period.
      </div>
    );
  }

  const slices = data.slice(0, 6);

  return (
    <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices}
              dataKey="amountRupees"
              nameKey="categoryName"
              innerRadius={52}
              outerRadius={82}
              paddingAngle={2}
              stroke="var(--surface)"
              strokeWidth={2}
            >
              {slices.map((item, idx) => (
                <Cell
                  key={item.categoryId}
                  fill={PALETTE[idx % PALETTE.length]}
                />
              ))}
            </Pie>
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
          </PieChart>
        </ResponsiveContainer>
      </div>

      <ul className="space-y-2.5 text-xs">
        {slices.map((item, idx) => (
          <li
            key={item.categoryId}
            className="flex items-center justify-between gap-3"
          >
            <span className="flex items-center gap-2 min-w-0">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-sm"
                style={{ backgroundColor: PALETTE[idx % PALETTE.length] }}
                aria-hidden="true"
              />
              <span className="truncate text-foreground font-medium">
                {item.categoryName}
              </span>
            </span>
            <span className="shrink-0 font-mono tabular-nums text-muted-foreground">
              {formatINR(item.amountPaise, { showDecimals: false })} ({item.percentage}%)
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
