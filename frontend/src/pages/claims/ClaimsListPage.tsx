import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { Eye, PlusCircle, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  Badge,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  Input,
  Select,
  Skeleton,
} from "@/components/ui/primitives";
import { CLAIM_STATUSES, PROVIDER_TYPES } from "@/lib/constants";
import { formatCurrency, formatPercent, getRiskBadgeClass, getStatusBadgeClass } from "@/lib/utils";
import { apiClient, extractErrorMessage } from "@/services/api";
import type { ClaimRecord, PaginatedResponse } from "@/types";

const colHelper = createColumnHelper<ClaimRecord>();

export function ClaimsListPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [riskFilter, setRiskFilter] = useState("");
  const [providerFilter, setProviderFilter] = useState("");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [deleteTarget, setDeleteTarget] = useState<ClaimRecord | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["claims", page, search, statusFilter, riskFilter, providerFilter, sortBy, sortOrder],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        page_size: "12",
        sort_by: sortBy,
        sort_order: sortOrder,
      });
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter) params.set("status", statusFilter);
      if (riskFilter) params.set("risk_category", riskFilter);
      if (providerFilter) params.set("provider_type", providerFilter);
      return (await apiClient.get<PaginatedResponse<ClaimRecord>>(`/api/claims?${params}`)).data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => apiClient.delete(`/api/claims/${id}`),
    onSuccess: () => {
      toast.success("Claim deleted.");
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ["claims"] });
      queryClient.invalidateQueries({ queryKey: ["analytics-overview"] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const columns = useMemo(
    () => [
      colHelper.accessor("claim_id", {
        header: "Claim ID",
        cell: (info) => <span className="font-mono font-bold">#{info.getValue()}</span>,
      }),
      colHelper.accessor("Claim_Date", { header: "Claim Date" }),
      colHelper.accessor("Provider_Type", {
        header: "Provider",
        cell: (info) => (
          <div>
            <p className="font-medium">{info.getValue()}</p>
            <p className="text-xs text-muted-foreground">{info.row.original.Provider_Specialty}</p>
          </div>
        ),
      }),
      colHelper.accessor("Diagnosis_Code", {
        header: "ICD / CPT",
        cell: (info) => (
          <span className="font-mono text-xs">
            {info.getValue()} / {info.row.original.Procedure_Code}
          </span>
        ),
      }),
      colHelper.accessor("Claim_Amount", {
        header: "Amount",
        cell: (info) => <span className="font-semibold">{formatCurrency(info.getValue())}</span>,
      }),
      colHelper.accessor("status", {
        header: "Claim Status",
        cell: (info) => <Badge className={getStatusBadgeClass(info.getValue())}>{info.getValue()}</Badge>,
      }),
      colHelper.accessor("prediction_status", {
        header: "ML Risk Signal",
        cell: (info) => {
          const prob = info.row.original.latest_prediction?.fraud_probability;
          return (
            <div className="flex items-center gap-2">
              <Badge className={getRiskBadgeClass(info.getValue())}>{info.getValue()}</Badge>
              {prob !== undefined && <span className="font-mono text-xs text-muted-foreground">{formatPercent(prob)}</span>}
            </div>
          );
        },
      }),
      colHelper.display({
        id: "actions",
        header: "Actions",
        cell: (info) => (
          <div className="flex items-center gap-1.5">
            <Link to={`/claims/${info.row.original.id}`}>
              <Button variant="outline" size="sm">
                <Eye className="h-3.5 w-3.5" /> View
              </Button>
            </Link>
            <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(info.row.original)} aria-label="Delete claim">
              <Trash2 className="h-3.5 w-3.5 text-[#E05A47]" />
            </Button>
          </div>
        ),
      }),
    ],
    []
  );

  const table = useReactTable({
    data: data?.items ?? [],
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Claims Management</h1>
          <p className="text-sm text-muted-foreground">Search, filter, inspect, and manage healthcare claims stored in MongoDB Atlas.</p>
        </div>
        <Link to="/claims/new">
          <Button>
            <PlusCircle className="h-4 w-4" /> Submit New Claim
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search Claim ID, ICD, CPT, Policy..."
                className="pl-9"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Claim Statuses</option>
              {CLAIM_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
            <Select
              value={riskFilter}
              onChange={(e) => {
                setRiskFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All ML Risk Tiers</option>
              {["Low", "Medium", "High", "Critical", "Not Scored"].map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </Select>
            <Select
              value={providerFilter}
              onChange={(e) => {
                setProviderFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Provider Types</option>
              {PROVIDER_TYPES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </Select>
            <Select
              value={`${sortBy}:${sortOrder}`}
              onChange={(e) => {
                const [f, o] = e.target.value.split(":");
                setSortBy(f);
                setSortOrder(o as "asc" | "desc");
              }}
            >
              <option value="created_at:desc">Newest First</option>
              <option value="Claim_Amount:desc">Highest Amount</option>
              <option value="Claim_Amount:asc">Lowest Amount</option>
              <option value="fraud_probability:desc">Highest Fraud Risk</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <Skeleton className="h-96 w-full" />
      ) : isError ? (
        <ErrorBanner message={extractErrorMessage(error, "Failed to load claims.")} onRetry={() => refetch()} />
      ) : (data?.items?.length ?? 0) === 0 ? (
        <EmptyState
          title="No matching claims found"
          description="Adjust your search/filters or submit a new claim to run automated ML fraud risk scoring."
          action={
            <Link to="/claims/new">
              <Button>Create Claim</Button>
            </Link>
          }
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
                {table.getHeaderGroups().map((hg) => (
                  <tr key={hg.id}>
                    {hg.headers.map((h) => (
                      <th key={h.id} className="px-4 py-3 font-bold">
                        {flexRender(h.column.columnDef.header, h.getContext())}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody className="divide-y divide-border">
                {table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="hover:bg-muted/30 transition-colors">
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
            <span>
              Showing page {data?.page} of {data?.total_pages} ({data?.total} total claims)
            </span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= (data?.total_pages ?? 1)}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete Claim #${deleteTarget?.claim_id}?`}
        description="This permanently removes the claim document from MongoDB Atlas. Recorded audit logs remain preserved."
        confirmLabel="Delete Claim"
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  );
}
