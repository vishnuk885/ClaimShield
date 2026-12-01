import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, ErrorBanner, Skeleton } from "@/components/ui/primitives";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { apiClient, extractErrorMessage } from "@/services/api";

interface ProviderTypeStat {
  provider_type: string;
  total_claims: number;
  avg_claim_amount: number;
  high_risk_count: number;
  avg_fraud_probability: number;
}

interface SpecialtyStat {
  provider_specialty: string;
  total_claims: number;
  avg_claim_amount: number;
  high_risk_count: number;
  avg_fraud_probability: number;
}

export function ProviderAnalyticsPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["analytics-providers"],
    queryFn: async () =>
      (await apiClient.get<{ by_provider_type: ProviderTypeStat[]; by_specialty: SpecialtyStat[] }>("/api/analytics/providers")).data,
  });

  if (isLoading) return <Skeleton className="h-96 w-full" />;
  if (isError) return <ErrorBanner message={extractErrorMessage(error)} onRetry={() => refetch()} />;

  if ((data?.by_provider_type?.length ?? 0) === 0) {
    return (
      <EmptyState
        title="No provider analytics available yet"
        description="Submit claims or import synthetic sample claims to inspect provider type and specialty risk distributions."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Provider Risk Analytics</h1>
        <p className="text-sm text-muted-foreground">Aggregated claim volumes and ML fraud risk scores by provider type and clinical specialty.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>High-Risk Signals by Provider Type</CardTitle>
            <CardDescription>Total claims vs High/Critical ML flags</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.by_provider_type ?? []}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="provider_type" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="total_claims" name="Total Claims" fill="#0F6B5E" radius={[6, 6, 0, 0]} />
                <Bar dataKey="high_risk_count" name="High/Critical" fill="#E05A47" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Provider Specialty Breakdown</CardTitle>
            <CardDescription>Average claim amount and ML fraud probability</CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border text-muted-foreground uppercase">
                <tr>
                  <th className="py-2 pr-3">Specialty</th>
                  <th className="py-2 pr-3">Claims</th>
                  <th className="py-2 pr-3">High-Risk</th>
                  <th className="py-2 pr-3">Avg Risk Prob</th>
                  <th className="py-2">Avg Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data?.by_specialty.map((s) => (
                  <tr key={s.provider_specialty}>
                    <td className="py-2.5 pr-3 font-bold">{s.provider_specialty}</td>
                    <td className="py-2.5 pr-3">{s.total_claims}</td>
                    <td className="py-2.5 pr-3 font-bold text-[#E05A47]">{s.high_risk_count}</td>
                    <td className="py-2.5 pr-3 font-mono">{formatPercent(s.avg_fraud_probability)}</td>
                    <td className="py-2.5">{formatCurrency(s.avg_claim_amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
