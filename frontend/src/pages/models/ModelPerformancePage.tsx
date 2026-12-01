import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorBanner,
  Select,
  Skeleton,
} from "@/components/ui/primitives";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { apiClient, extractErrorMessage } from "@/services/api";

export function ModelPerformancePage() {
  const [splitFilter, setSplitFilter] = useState<"test" | "validation">("test");

  const metricsQ = useQuery({
    queryKey: ["model-metrics"],
    queryFn: async () => (await apiClient.get("/api/models/metrics")).data,
  });
  const cmQ = useQuery({
    queryKey: ["model-cm"],
    queryFn: async () => (await apiClient.get("/api/models/confusion-matrix")).data,
  });
  const rocQ = useQuery({
    queryKey: ["model-roc"],
    queryFn: async () => (await apiClient.get("/api/models/roc-curve")).data,
  });
  const prQ = useQuery({
    queryKey: ["model-pr"],
    queryFn: async () => (await apiClient.get("/api/models/precision-recall-curve")).data,
  });
  const cvQ = useQuery({
    queryKey: ["model-cv"],
    queryFn: async () => (await apiClient.get("/api/models/cross-validation")).data,
  });
  const errQ = useQuery({
    queryKey: ["model-error-analysis"],
    queryFn: async () => (await apiClient.get("/api/models/error-analysis")).data,
  });

  if (metricsQ.isLoading || cmQ.isLoading || rocQ.isLoading || prQ.isLoading) {
    return <Skeleton className="h-96 w-full" />;
  }
  if (metricsQ.isError) {
    return <ErrorBanner message={extractErrorMessage(metricsQ.error)} />;
  }
  if (!metricsQ.data?.available) {
    return (
      <EmptyState
        title="Model evaluation artifacts not found"
        description="Run the ML training notebook (notebooks/final_ml_project.ipynb) to generate models/model_evaluation.json."
      />
    );
  }

  const activeMetrics =
    splitFilter === "test" ? metricsQ.data.test_metrics : metricsQ.data.validation_metrics || metricsQ.data.test_metrics;

  const cvObj = cvQ.data?.cross_validation || {};
  const cvChartData = Object.entries(cvObj).map(([modelName, info]: [string, any]) => ({
    model: modelName,
    mean_roc_auc: info.mean_roc_auc,
    std_roc_auc: info.std_roc_auc,
  }));

  const cm = cmQ.data;
  const rocPoints = rocQ.data?.points ?? [];
  const prPoints = prQ.data?.points ?? [];
  const outcomeStats = errQ.data?.error_analysis?.outcome_stats ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-extrabold tracking-tight">Model Performance Dashboard</h1>
            <Badge className="bg-primary/15 text-primary font-mono">{metricsQ.data.model_version}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Algorithm: <strong>{metricsQ.data.selected_algorithm}</strong> • Real metrics loaded from{" "}
            <code className="font-mono">models/model_evaluation.json</code> (synthetic_health_claims.csv).
          </p>
        </div>
        <div className="w-48">
          <Select value={splitFilter} onChange={(e) => setSplitFilter(e.target.value as "test" | "validation")}>
            <option value="test">Untouched Test Split</option>
            <option value="validation">Validation Split</option>
          </Select>
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        {[
          { label: "Accuracy", val: activeMetrics?.accuracy },
          { label: "Precision", val: activeMetrics?.precision },
          { label: "Recall", val: activeMetrics?.recall },
          { label: "F1-Score", val: activeMetrics?.f1 },
          { label: "ROC-AUC", val: activeMetrics?.roc_auc },
          { label: "PR-AUC", val: activeMetrics?.pr_auc },
        ].map((m) => (
          <Card key={m.label}>
            <CardContent className="p-4">
              <p className="text-xs font-bold uppercase text-muted-foreground">{m.label}</p>
              <p className="mt-1.5 text-2xl font-extrabold font-mono text-primary">{formatPercent(m.val, 2)}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* ROC & PR Curves */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>ROC Curve (Test AUC = {rocQ.data?.auc?.toFixed(4)})</CardTitle>
            <CardDescription>True Positive Rate vs False Positive Rate</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rocPoints}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="fpr" type="number" domain={[0, 1]} tickFormatter={(v) => v.toFixed(1)} />
                <YAxis dataKey="tpr" type="number" domain={[0, 1]} tickFormatter={(v) => v.toFixed(1)} />
                <Tooltip />
                <Line type="monotone" dataKey="tpr" name="TPR" stroke="#0F6B5E" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Precision-Recall Curve (AP = {prQ.data?.average_precision?.toFixed(4)})</CardTitle>
            <CardDescription>Precision vs Recall across probability thresholds</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={prPoints}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="recall" type="number" domain={[0, 1]} tickFormatter={(v) => v.toFixed(1)} />
                <YAxis type="number" domain={[0, 1]} tickFormatter={(v) => v.toFixed(1)} />
                <Tooltip />
                <Area type="monotone" dataKey="precision" name="Precision" stroke="#E05A47" fill="#E05A47" fillOpacity={0.2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Confusion Matrix & Cross-Validation */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Test Confusion Matrix</CardTitle>
            <CardDescription>Actual vs Predicted class counts on untouched 20% test split</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-[#0F6B5E]/30 bg-[#0F6B5E]/10 p-5 text-center">
                <p className="text-xs font-bold uppercase text-muted-foreground">True Negative (TN)</p>
                <p className="mt-1 text-3xl font-extrabold font-mono">{cm?.tn ?? 0}</p>
                <p className="text-[11px] text-muted-foreground">Actual Legit • Pred Legit</p>
              </div>
              <div className="rounded-2xl border border-[#D97706]/30 bg-[#D97706]/10 p-5 text-center">
                <p className="text-xs font-bold uppercase text-muted-foreground">False Positive (FP)</p>
                <p className="mt-1 text-3xl font-extrabold font-mono">{cm?.fp ?? 0}</p>
                <p className="text-[11px] text-muted-foreground">Actual Legit • Pred Fraud Risk</p>
              </div>
              <div className="rounded-2xl border border-[#E05A47]/35 bg-[#E05A47]/10 p-5 text-center">
                <p className="text-xs font-bold uppercase text-muted-foreground">False Negative (FN)</p>
                <p className="mt-1 text-3xl font-extrabold font-mono">{cm?.fn ?? 0}</p>
                <p className="text-[11px] text-muted-foreground">Missed Fraud</p>
              </div>
              <div className="rounded-2xl border border-primary/40 bg-primary/15 p-5 text-center">
                <p className="text-xs font-bold uppercase text-muted-foreground">True Positive (TP)</p>
                <p className="mt-1 text-3xl font-extrabold font-mono">{cm?.tp ?? 0}</p>
                <p className="text-[11px] text-muted-foreground">Actual Fraud • Caught</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>5-Fold Stratified Cross-Validation ROC-AUC</CardTitle>
            <CardDescription>Mean ROC-AUC across training folds</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cvChartData}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="model" tick={{ fontSize: 10 }} />
                <YAxis domain={[0.5, 1]} />
                <Tooltip />
                <Bar dataKey="mean_roc_auc" name="Mean CV ROC-AUC" fill="#0F6B5E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Error Analysis Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Test Error Analysis Breakdown</CardTitle>
          <CardDescription>Aggregated prediction outcomes without patient identifiers</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-xs uppercase text-muted-foreground">
              <tr>
                <th className="py-2 pr-4">Outcome</th>
                <th className="py-2 pr-4">Count</th>
                <th className="py-2 pr-4">Avg Fraud Probability</th>
                <th className="py-2 pr-4">Avg Claim Amount</th>
                <th className="py-2">Avg Procedures</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {outcomeStats.map((row: any) => (
                <tr key={row.outcome}>
                  <td className="py-2.5 pr-4 font-mono font-bold">{row.outcome}</td>
                  <td className="py-2.5 pr-4">{row.count}</td>
                  <td className="py-2.5 pr-4 font-mono">{formatPercent(row.avg_probability, 2)}</td>
                  <td className="py-2.5 pr-4">{formatCurrency(row.avg_claim_amount)}</td>
                  <td className="py-2.5">{row.avg_procedures}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
