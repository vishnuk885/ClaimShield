import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, ErrorBanner, Skeleton } from "@/components/ui/primitives";
import { formatPercent } from "@/lib/utils";
import { apiClient, extractErrorMessage } from "@/services/api";

export function ModelComparisonPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["model-comparison"],
    queryFn: async () => (await apiClient.get("/api/models/comparison")).data,
  });

  if (isLoading) return <Skeleton className="h-96 w-full" />;
  if (isError) return <ErrorBanner message={extractErrorMessage(error)} onRetry={() => refetch()} />;
  if (!data?.available) {
    return <EmptyState title="No model comparison data found" description="Run the ML notebook to generate models/model_comparison.json." />;
  }

  const models = data.models || [];
  const winner = data.test_finalist?.model;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Algorithm &amp; Ensemble Comparison</h1>
        <p className="text-sm text-muted-foreground">
          Validation split benchmark across baseline, linear, tree, boosting, and stacking/voting ensembles.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>ROC-AUC, PR-AUC &amp; F1 Comparison</CardTitle>
          <CardDescription>Actual validation scores recorded during training</CardDescription>
        </CardHeader>
        <CardContent className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={models}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
              <XAxis dataKey="model" tick={{ fontSize: 10 }} interval={0} angle={-15} textAnchor="end" height={70} />
              <YAxis domain={[0, 1]} />
              <Tooltip />
              <Legend />
              <Bar dataKey="roc_auc" name="ROC-AUC" fill="#0F6B5E" radius={[4, 4, 0, 0]} />
              <Bar dataKey="pr_auc" name="PR-AUC" fill="#E05A47" radius={[4, 4, 0, 0]} />
              <Bar dataKey="f1" name="F1-Score" fill="#D97706" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Full Benchmark Table</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-xs uppercase text-muted-foreground">
              <tr>
                <th className="py-2 pr-4">Model</th>
                <th className="py-2 pr-4">Accuracy</th>
                <th className="py-2 pr-4">Precision</th>
                <th className="py-2 pr-4">Recall</th>
                <th className="py-2 pr-4">F1-Score</th>
                <th className="py-2 pr-4">ROC-AUC</th>
                <th className="py-2">PR-AUC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {models.map((m: any) => (
                <tr key={m.model} className="hover:bg-muted/30">
                  <td className="py-2.5 pr-4 font-bold flex items-center gap-2">
                    {m.model}
                    {winner && m.model.includes(winner.split(" ")[0]) && m.model === winner && (
                      <Badge className="bg-primary/15 text-primary">Selected</Badge>
                    )}
                  </td>
                  <td className="py-2.5 pr-4 font-mono">{formatPercent(m.accuracy, 2)}</td>
                  <td className="py-2.5 pr-4 font-mono">{formatPercent(m.precision, 2)}</td>
                  <td className="py-2.5 pr-4 font-mono">{formatPercent(m.recall, 2)}</td>
                  <td className="py-2.5 pr-4 font-mono">{formatPercent(m.f1, 2)}</td>
                  <td className="py-2.5 pr-4 font-mono font-bold">{formatPercent(m.roc_auc, 2)}</td>
                  <td className="py-2.5 font-mono font-bold">{formatPercent(m.pr_auc, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
