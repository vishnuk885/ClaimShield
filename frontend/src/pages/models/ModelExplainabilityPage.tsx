import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, ErrorBanner, Skeleton } from "@/components/ui/primitives";
import { apiClient, extractErrorMessage } from "@/services/api";

export function ModelExplainabilityPage() {
  const fiQ = useQuery({
    queryKey: ["model-fi"],
    queryFn: async () => (await apiClient.get("/api/models/feature-importance")).data,
  });

  if (fiQ.isLoading) return <Skeleton className="h-96 w-full" />;
  if (fiQ.isError) return <ErrorBanner message={extractErrorMessage(fiQ.error)} />;
  if (!fiQ.data?.available) {
    return <EmptyState title="Explainability data not found" description="Run the ML notebook to compute permutation, built-in, and SHAP feature importances." />;
  }

  const perm = (fiQ.data.permutation_top_features || []).slice(0, 12);
  const shapTop = (fiQ.data.shap_top_features || []).slice(0, 12);
  const builtIn = (fiQ.data.built_in_top_features || []).slice(0, 12);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Model Explainability &amp; Feature Importance</h1>
        <p className="text-sm text-muted-foreground">
          Global permutation importance, SHAP mean absolute impact, and tree split importances. Statistical association does not imply causation.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Permutation Importance (Raw Features)</CardTitle>
            <CardDescription>Mean validation ROC-AUC drop when each raw feature is shuffled</CardDescription>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={perm} layout="vertical" margin={{ left: 110 }}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis type="number" />
                <YAxis type="category" dataKey="feature" width={160} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="importance_mean" name="ROC-AUC Drop" fill="#0F6B5E" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>SHAP Mean |Value| (Top Transformed Features)</CardTitle>
            <CardDescription>Average absolute contribution to fraud risk log-odds</CardDescription>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={shapTop} layout="vertical" margin={{ left: 130 }}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis type="number" />
                <YAxis type="category" dataKey="feature" width={180} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="mean_abs_shap" name="Mean |SHAP|" fill="#E05A47" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Built-in Gradient/XGBoost Feature Importances</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {builtIn.map((item: any) => (
            <div key={item.feature} className="flex items-center justify-between rounded-xl border border-border p-3 text-xs">
              <span className="font-mono truncate pr-2">{item.feature}</span>
              <span className="font-bold text-primary">{item.importance.toFixed(4)}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
