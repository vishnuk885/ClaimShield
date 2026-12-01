import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Select,
  Skeleton,
} from "@/components/ui/primitives";
import { formatCurrency, formatDateTime, formatPercent, getRiskBadgeClass } from "@/lib/utils";
import { apiClient, extractErrorMessage } from "@/services/api";
import type { PaginatedResponse, PredictionRecord } from "@/types";

export function PredictionHistoryPage() {
  const [page, setPage] = useState(1);
  const [riskFilter, setRiskFilter] = useState("");

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["predictions-history", page, riskFilter],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), page_size: "15" });
      if (riskFilter) params.set("risk_category", riskFilter);
      return (await apiClient.get<PaginatedResponse<PredictionRecord>>(`/api/predictions?${params}`)).data;
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Prediction History</h1>
          <p className="text-sm text-muted-foreground">Auditable log of all ML predictions executed through FastAPI.</p>
        </div>
        <div className="w-52">
          <Select
            value={riskFilter}
            onChange={(e) => {
              setRiskFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Risk Categories</option>
            {["Low", "Medium", "High", "Critical"].map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </Select>
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-80 w-full" />
      ) : isError ? (
        <ErrorBanner message={extractErrorMessage(error, "Failed to load predictions.")} onRetry={() => refetch()} />
      ) : (data?.items?.length ?? 0) === 0 ? (
        <EmptyState
          title="No predictions recorded"
          description="Run a fraud prediction or submit a claim to populate the prediction ledger."
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-bold">Timestamp</th>
                  <th className="px-4 py-3 font-bold">Provider</th>
                  <th className="px-4 py-3 font-bold">Amount</th>
                  <th className="px-4 py-3 font-bold">Fraud Prob</th>
                  <th className="px-4 py-3 font-bold">Risk Tier</th>
                  <th className="px-4 py-3 font-bold">Model</th>
                  <th className="px-4 py-3 font-bold">Requested By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data?.items.map((p) => (
                  <tr key={p.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 text-xs">{formatDateTime(p.created_at)}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{p.input_features?.Provider_Type}</p>
                      <p className="text-xs text-muted-foreground">{p.input_features?.Provider_Specialty}</p>
                    </td>
                    <td className="px-4 py-3 font-semibold">{formatCurrency(p.input_features?.Claim_Amount)}</td>
                    <td className="px-4 py-3 font-mono font-bold">{formatPercent(p.fraud_probability, 2)}</td>
                    <td className="px-4 py-3">
                      <Badge className={getRiskBadgeClass(p.risk_category)}>{p.risk_category}</Badge>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{p.model_version}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{p.requested_by_email}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
            <span>Page {data?.page} of {data?.total_pages} ({data?.total} records)</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <Button variant="outline" size="sm" disabled={page >= (data?.total_pages ?? 1)} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
