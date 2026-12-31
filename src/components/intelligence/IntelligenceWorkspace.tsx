"use client";

import * as React from "react";
import {
  AlertTriangle,
  BrainCircuit,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Tag,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAuth } from "@/components/providers/AuthProvider";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Label,
  Skeleton,
  StatCard,
  useToast,
} from "@/components/ui";
import type { CategorizeResult, IntelligenceReport } from "@/ml/types";
import { listTransactions } from "@/services/transactionService";
import type { Transaction } from "@/types/finance";
import { computeMonthlyCashFlow } from "@/utils/analytics";
import { formatINR, paiseToRupees } from "@/utils/currency";

export function IntelligenceWorkspace() {
  const { user } = useAuth();
  const { notify } = useToast();

  const [transactions, setTransactions] = React.useState<Transaction[]>([]);
  const [report, setReport] = React.useState<IntelligenceReport | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [analyzing, setAnalyzing] = React.useState(false);
  const [runError, setRunError] = React.useState<string | null>(null);

  const [catTitle, setCatTitle] = React.useState("");
  const [catDesc, setCatDesc] = React.useState("");
  const [catResult, setCatResult] = React.useState<CategorizeResult | null>(null);
  const [catBusy, setCatBusy] = React.useState(false);

  React.useEffect(() => {
    if (!user) return;
    let active = true;
    listTransactions(user.uid)
      .then((txList) => {
        if (active) setTransactions(txList);
      })
      .catch(() => {
        if (active) notify({ title: "Could not load transactions", variant: "error" });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, notify]);

  const handleAnalyze = async () => {
    setAnalyzing(true);
    setRunError(null);
    try {
      const { runBrowserIntelligence } = await import("@/ml/engine");
      const result = await runBrowserIntelligence(transactions, 3);
      setReport(result);
      notify({
        title: "On-device ML analysis complete",
        description: "All calculations ran locally via TensorFlow.js.",
        variant: "success",
      });
    } catch (err) {
      setRunError(
        err instanceof Error
          ? err.message
          : "TensorFlow.js analysis encountered an unexpected error.",
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCategorize = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!catTitle.trim()) return;
    setCatBusy(true);
    setRunError(null);
    try {
      const { categorizeWithTfjs } = await import("@/ml/engine");
      const res = await categorizeWithTfjs(catTitle, catDesc, transactions);
      setCatResult(res);
    } catch (err) {
      setRunError(
        err instanceof Error ? err.message : "Could not run neural categorizer.",
      );
    } finally {
      setCatBusy(false);
    }
  };

  const combinedChartData = React.useMemo(() => {
    const actuals = computeMonthlyCashFlow(transactions)
      .slice(-6)
      .map((m) => ({
        month: m.label,
        actualRupees: m.expenseRupees,
        predictedRupees: 0,
      }));
    const predicted =
      report?.forecast.status === "ok"
        ? report.forecast.forecasts.map((f) => ({
            month: `${f.monthKey} (Est.)`,
            actualRupees: 0,
            predictedRupees: paiseToRupees(f.predictedPaise),
          }))
        : [];
    return [...actuals, ...predicted];
  }, [transactions, report]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-foreground">
            <Sparkles className="h-5 w-5 text-gold" aria-hidden="true" />
            XpenserPro Intelligence
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            100% browser-side TensorFlow.js forecasting, anomaly detection, and neural categorization.
          </p>
        </div>
        <Button
          size="sm"
          variant="income"
          isLoading={analyzing}
          onClick={handleAnalyze}
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Run On-Device ML
        </Button>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-income/25 bg-income/5 px-4 py-2.5 text-xs text-muted-foreground">
        <ShieldCheck className="h-4 w-4 shrink-0 text-income" aria-hidden="true" />
        <span>
          <strong className="font-medium text-foreground">Private by design:</strong>{" "}
          Models train and infer directly in your browser using TensorFlow.js. No financial records are sent to any external AI API or ML server.
        </span>
      </div>

      {runError ? (
        <div
          role="alert"
          className="rounded-xl border border-expense/30 bg-expense/10 px-4 py-3 text-xs text-expense"
        >
          {runError}
        </div>
      ) : null}

      {!report ? (
        <EmptyState
          icon={<BrainCircuit className="h-5 w-5" aria-hidden="true" />}
          title="Ready for on-device ML analysis"
          description="Evaluates statistical baselines alongside TF.js Dense NN, LSTM (≥12 months), and Autoencoder anomaly detection (≥20 expenses) strictly on your chronological history."
          action={
            <Button size="sm" variant="income" isLoading={analyzing} onClick={handleAnalyze}>
              Run On-Device ML
            </Button>
          }
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-muted/40 px-4 py-2.5 text-xs text-muted-foreground">
            <span>{report.disclaimer}</span>
            <Badge variant="muted">{report.modelVersion}</Badge>
          </div>

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              label="Avg Recent Income"
              value={formatINR(report.savingsForecast.averageMonthlyIncomePaise)}
              tone="income"
              delta="Last 3 active months"
            />
            <StatCard
              label="Predicted Next Expense"
              value={formatINR(report.savingsForecast.predictedMonthlyExpensePaise)}
              tone="expense"
              delta={
                report.forecast.selectedModel
                  ? `Predicted · ${report.forecast.selectedModel}`
                  : "Insufficient data"
              }
            />
            <StatCard
              label="Projected Savings (Est.)"
              value={formatINR(report.savingsForecast.projectedMonthlySavingsPaise)}
              tone={
                report.savingsForecast.projectedMonthlySavingsPaise >= 0
                  ? "info"
                  : "expense"
              }
              delta="Estimate — not guaranteed"
            />
          </section>

          <Card>
            <CardHeader>
              <CardTitle>Actual vs Predicted Monthly Spending</CardTitle>
              <CardDescription>
                {report.forecast.message}
                {report.forecast.deepLearningNote
                  ? ` · ${report.forecast.deepLearningNote}`
                  : ""}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {report.forecast.status !== "ok" ? (
                <p className="py-8 text-center text-xs text-muted-foreground">
                  {report.forecast.message}
                </p>
              ) : (
                <div className="space-y-4">
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={combinedChartData} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                        <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                        <YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "var(--surface)",
                            borderColor: "var(--border)",
                            borderRadius: "10px",
                            fontSize: "12px",
                          }}
                          formatter={(value) => formatINR(Math.round(Number(value ?? 0) * 100))}
                        />
                        <Legend wrapperStyle={{ fontSize: "12px" }} />
                        <Bar dataKey="actualRupees" name="Actual Spending" fill="var(--expense)" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="predictedRupees" name="Predicted (Estimate)" fill="var(--info)" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {report.forecast.forecasts.map((f) => (
                      <div key={f.monthKey} className="rounded-lg border border-border bg-surface-muted/40 p-3 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-semibold text-foreground">{f.monthKey}</span>
                          <Badge variant="info">Predicted</Badge>
                        </div>
                        <p className="mt-1.5 font-mono text-sm font-semibold tabular-nums text-foreground">
                          {formatINR(f.predictedPaise, { showDecimals: false })}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                          Range: {formatINR(f.lowerPaise, { showDecimals: false })} –{" "}
                          {formatINR(f.upperPaise, { showDecimals: false })}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Chronological Model Evaluation</CardTitle>
                <CardDescription>Lower MAE wins on holdout months.</CardDescription>
              </CardHeader>
              <CardContent>
                {report.forecast.candidates.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No holdout metrics yet.</p>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-border">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-surface-muted/50 font-mono text-[11px] text-muted-foreground">
                        <tr>
                          <th className="px-3 py-2">Model</th>
                          <th className="px-3 py-2 text-right">MAE</th>
                          <th className="px-3 py-2 text-right">RMSE</th>
                          <th className="px-3 py-2 text-right">MAPE</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {report.forecast.candidates.map((c) => (
                          <tr key={c.modelName}>
                            <td className="px-3 py-2 font-medium text-foreground">
                              {c.modelName}
                              {c.modelName === report.forecast.selectedModel ? (
                                <Badge variant="income" className="ml-2">Best</Badge>
                              ) : null}
                            </td>
                            <td className="px-3 py-2 text-right font-mono tabular-nums">
                              {formatINR(c.maePaise, { showDecimals: false })}
                            </td>
                            <td className="px-3 py-2 text-right font-mono tabular-nums">
                              {formatINR(c.rmsePaise, { showDecimals: false })}
                            </td>
                            <td className="px-3 py-2 text-right font-mono tabular-nums">
                              {c.mapePercent !== null ? `${c.mapePercent}%` : "N/A"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-gold" aria-hidden="true" />
                  Unusual Spending Detection
                </CardTitle>
                <CardDescription>
                  {report.anomalies.message}
                  {report.anomalies.modelUsed ? ` (${report.anomalies.modelUsed})` : ""}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {report.anomalies.flags.length === 0 ? (
                  <p className="py-4 text-xs text-muted-foreground">
                    No unusual expenses flagged.
                  </p>
                ) : (
                  report.anomalies.flags.map((flag) => (
                    <div key={flag.transactionId} className="rounded-lg border border-gold/25 bg-gold/5 p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-foreground">{flag.title}</span>
                        <span className="font-mono font-medium tabular-nums text-expense">
                          {formatINR(flag.amountPaise)}
                        </span>
                      </div>
                      <p className="mt-1 text-muted-foreground">{flag.reason}</p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <Badge variant="gold">Manual review</Badge>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {flag.date} · {flag.categoryName}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Personalized Insights</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {report.insights.map((ins) => (
                  <div key={ins.id} className="rounded-lg border border-border bg-surface-muted/30 p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">{ins.title}</span>
                      {ins.isPrediction ? <Badge variant="muted">Estimate</Badge> : null}
                    </div>
                    <p className="mt-1 text-muted-foreground">{ins.detail}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Category-wise Forecasts</CardTitle>
                <CardDescription>Recent 3-month average per expense category.</CardDescription>
              </CardHeader>
              <CardContent className="divide-y divide-border text-xs">
                {report.forecast.categoryForecasts.map((cf) => (
                  <div key={cf.categoryId} className="flex items-center justify-between py-2">
                    <span className="font-medium text-foreground">{cf.categoryName}</span>
                    <span className="font-mono tabular-nums text-muted-foreground">
                      Est. {formatINR(cf.predictedNextMonthPaise, { showDecimals: false })}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-info" aria-hidden="true" />
            Neural Transaction Categorizer (TF.js)
          </CardTitle>
          <CardDescription>
            Trains a softmax neural network locally on your history (or curated seed corpus).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <form onSubmit={handleCategorize} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label htmlFor="nn-title">Transaction title</Label>
              <Input
                id="nn-title"
                placeholder="e.g. Swiggy Dinner"
                value={catTitle}
                onChange={(e) => setCatTitle(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="nn-desc">Description (optional)</Label>
              <Input
                id="nn-desc"
                placeholder="Food delivery"
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
              />
            </div>
            <div className="flex items-end">
              <Button type="submit" size="sm" isLoading={catBusy} className="w-full sm:w-auto">
                Predict Category
              </Button>
            </div>
          </form>

          {catResult ? (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface-muted/40 px-3 py-2 text-xs">
              <span className="text-muted-foreground">Predicted:</span>
              <Badge variant="income">{catResult.predictedCategory}</Badge>
              <span className="font-mono text-muted-foreground">
                Confidence: {Math.round(catResult.confidence * 100)}% · {catResult.modelUsed}
              </span>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
