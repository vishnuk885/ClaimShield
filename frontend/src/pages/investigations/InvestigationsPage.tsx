import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Eye } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Select,
  Skeleton,
} from "@/components/ui/primitives";
import { formatCurrency, formatDateTime, getRiskBadgeClass, getStatusBadgeClass } from "@/lib/utils";
import { apiClient, extractErrorMessage } from "@/services/api";
import type { InvestigationRecord, PaginatedResponse } from "@/types";

export function InvestigationsPage() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["investigations", page, statusFilter, priorityFilter],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), page_size: "12" });
      if (statusFilter) params.set("status", statusFilter);
      if (priorityFilter) params.set("priority", priorityFilter);
      return (await apiClient.get<PaginatedResponse<InvestigationRecord>>(`/api/investigations?${params}`)).data;
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">SIU Investigations</h1>
          <p className="text-sm text-muted-foreground">
            Human-in-the-loop review cases escalated from claims and fraud risk signals.
          </p>
        </div>
        <div className="flex gap-2">
          <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">All Statuses</option>
            {["Open", "In Progress", "Pending Documentation", "Closed"].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
          <Select value={priorityFilter} onChange={(e) => { setPriorityFilter(e.target.value); setPage(1); }}>
            <option value="">All Priorities</option>
            {["Low", "Medium", "High", "Critical"].map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </Select>
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-80 w-full" />
      ) : isError ? (
        <ErrorBanner message={extractErrorMessage(error, "Failed to load investigations.")} onRetry={() => refetch()} />
      ) : (data?.items?.length ?? 0) === 0 ? (
        <EmptyState
          title="No investigations found"
          description="Open a claim from Claims Management and click 'Open Investigation' to initiate an SIU review."
          action={<Link to="/claims"><Button>Browse Claims</Button></Link>}
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-bold">Case Code</th>
                  <th className="px-4 py-3 font-bold">Claim</th>
                  <th className="px-4 py-3 font-bold">Priority</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 font-bold">Assignee</th>
                  <th className="px-4 py-3 font-bold">Final Decision</th>
                  <th className="px-4 py-3 font-bold">Updated</th>
                  <th className="px-4 py-3 font-bold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data?.items.map((inv) => (
                  <tr key={inv.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-mono font-bold">{inv.investigation_code}</td>
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-bold">#{inv.claim_id}</p>
                      <p className="text-xs text-muted-foreground">{formatCurrency(inv.claim_amount)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge className={getRiskBadgeClass(inv.priority)}>{inv.priority}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge className={getStatusBadgeClass(inv.status)}>{inv.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-xs">{inv.assigned_to_name || "Unassigned"}</td>
                    <td className="px-4 py-3">
                      {inv.final_decision ? (
                        <Badge className={getStatusBadgeClass(inv.final_decision)}>{inv.final_decision}</Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">Pending Review</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{formatDateTime(inv.updated_at)}</td>
                    <td className="px-4 py-3">
                      <Link to={`/investigations/${inv.id}`}>
                        <Button variant="outline" size="sm">
                          <Eye className="h-3.5 w-3.5" /> Open Case
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
