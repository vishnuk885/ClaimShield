import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, ErrorBanner, Skeleton } from "@/components/ui/primitives";
import { apiClient, extractErrorMessage } from "@/services/api";

export function AnalyticsPage() {
  const claimsQuery = useQuery({
    queryKey: ["analytics-claims"],
    queryFn: async () => (await apiClient.get("/api/analytics/claims")).data,
  });
  const fraudQuery = useQuery({
    queryKey: ["analytics-fraud"],
    queryFn: async () => (await apiClient.get("/api/analytics/fraud")).data,
  });

  if (claimsQuery.isLoading || fraudQuery.isLoading) {
    return <Skeleton className="h-96 w-full" />;
  }
  if (claimsQuery.isError || fraudQuery.isError) {
    return <ErrorBanner message={extractErrorMessage(claimsQuery.error || fraudQuery.error)} />;
  }

  const byService = claimsQuery.data?.by_service_type ?? [];
  const byDiagnosis = fraudQuery.data?.by_diagnosis ?? [];
  const byProcedure = fraudQuery.data?.by_procedure ?? [];

  if (byService.length === 0) {
    return (
      <EmptyState
        title="No claim analytics available yet"
        description="Analytics are computed live from MongoDB claims and predictions. Submit claims or import synthetic sample claims as Admin."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Claims &amp; Fraud Analytics</h1>
        <p className="text-sm text-muted-foreground">Live MongoDB aggregations across service settings, ICD-10 diagnosis codes, and CPT procedures.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Claims by Service Type</CardTitle>
            <CardDescription>Volume across Inpatient, Outpatient, ER, Pharmacy, Lab, Ambulance</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byService}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="service_type" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" name="Claims" fill="#0F6B5E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>High-Risk Predictions by ICD-10 Diagnosis</CardTitle>
            <CardDescription>Top diagnosis codes flagged High/Critical by the ML pipeline</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byDiagnosis}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="diagnosis_code" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="high_risk" name="High/Critical Flags" fill="#E05A47" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Top CPT Procedure Codes by ML Risk Signal</CardTitle>
        </CardHeader>
        <CardContent className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byProcedure}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
              <XAxis dataKey="procedure_code" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="total" name="Total Claims" fill="#4D8B7A" radius={[6, 6, 0, 0]} />
              <Bar dataKey="high_risk" name="High/Critical Flags" fill="#D97706" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
