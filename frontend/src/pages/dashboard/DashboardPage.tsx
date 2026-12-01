import React from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Database,
  FileSpreadsheet,
  FolderSearch,
  PlusCircle,
  ShieldAlert,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorBanner,
  Skeleton,
} from "@/components/ui/primitives";
import { useAuth } from "@/context/AuthContext";
import { formatCurrency, formatDateTime, formatPercent, getRiskBadgeClass, getStatusBadgeClass } from "@/lib/utils";
import { apiClient, extractErrorMessage } from "@/services/api";
import type { AuditLogItem, ClaimRecord, PredictionRecord } from "@/types";

interface OverviewResponse {
  kpis: {
    total_claims: number;
    pending_claims: number;
    total_predictions: number;
    high_risk_predictions: number;
    total_investigations: number;
    open_investigations: number;
    confirmed_fraud_cases: number;
    cleared_cases: number;
  };
  risk_distribution: { risk_category: string; count: number }[];
  claim_trends: { month: string; total_claims: number; high_risk_claims: number; total_amount: number }[];
  recent_claims: ClaimRecord[];
  recent_predictions: PredictionRecord[];
  recent_activity: AuditLogItem[];
}

const RISK_COLORS: Record<string, string> = {
  Low: "#0F6B5E",
  Medium: "#D97706",
  High: "#E05A47",
  Critical: "#7C2D3B",
};

export function DashboardPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["analytics-overview"],
    queryFn: async () => (await apiClient.get<OverviewResponse>("/api/analytics/overview")).data,
  });

  const seedMutation = useMutation({
    mutationFn: async () => (await apiClient.post("/api/admin/import-synthetic-sample?count=30")).data,
    onSuccess: (res) => {
      toast.success(res.message || "Imported scored synthetic claims.");
      queryClient.invalidateQueries({ queryKey: ["analytics-overview"] });
      queryClient.invalidateQueries({ queryKey: ["claims"] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      </div>
    );
  }

  if (isError) {
    return <ErrorBanner message={extractErrorMessage(error, "Failed to load dashboard overview.")} onRetry={() => refetch()} />;
  }

  const kpis = data?.kpis;
  const isEmpty = (kpis?.total_claims ?? 0) === 0 && (kpis?.total_predictions ?? 0) === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Operations Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Live MongoDB Atlas metrics. Model predictions are fraud risk signals; confirmed fraud reflects human SIU decisions.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/predict">
            <Button variant="coral">
              <ShieldAlert className="h-4 w-4" /> Score Claim
            </Button>
          </Link>
          <Link to="/claims/new">
            <Button>
              <PlusCircle className="h-4 w-4" /> New Claim
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: "Total Claims", value: kpis?.total_claims ?? 0, sub: `${kpis?.pending_claims ?? 0} pending / review`, icon: FileSpreadsheet, accent: "text-primary" },
          { label: "High-Risk Signals", value: kpis?.high_risk_predictions ?? 0, sub: `of ${kpis?.total_predictions ?? 0} ML predictions`, icon: AlertTriangle, accent: "text-[#E05A47]" },
          { label: "Investigations", value: kpis?.total_investigations ?? 0, sub: `${kpis?.open_investigations ?? 0} active cases`, icon: FolderSearch, accent: "text-[#D97706]" },
          { label: "Confirmed Fraud", value: kpis?.confirmed_fraud_cases ?? 0, sub: "Human-adjudicated", icon: ShieldAlert, accent: "text-[#7C2D3B] dark:text-[#FCA5A5]" },
          { label: "Cleared Cases", value: kpis?.cleared_cases ?? 0, sub: "Verified legitimate", icon: CheckCircle2, accent: "text-[#0F6B5E] dark:text-[#2DD4BF]" },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{kpi.label}</span>
                  <Icon className={`h-4 w-4 ${kpi.accent}`} />
                </div>
                <p className="mt-2 text-3xl font-extrabold">{kpi.value}</p>
                <p className="mt-1 text-xs text-muted-foreground">{kpi.sub}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {isEmpty && (
        <EmptyState
          title="No claims or predictions recorded yet"
          description="Submit a new claim, run a live fraud prediction, or (as Admin) import 30 sample records from synthetic_health_claims.csv scored by the trained pipeline."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/predict">
                <Button>Run First Prediction</Button>
              </Link>
              {user?.role === "ADMIN" && (
                <Button variant="outline" onClick={() => seedMutation.mutate()} loading={seedMutation.isPending}>
                  <Database className="h-4 w-4" /> Import 30 Scored Synthetic Claims
                </Button>
              )}
            </div>
          }
        />
      )}

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>ML Fraud Risk Distribution</CardTitle>
            <CardDescription>Count of stored predictions by calibrated risk tier</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.risk_distribution ?? []}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="risk_category" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                  {(data?.risk_distribution ?? []).map((entry) => (
                    <Cell key={entry.risk_category} fill={RISK_COLORS[entry.risk_category] || "#0F6B5E"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Claim Volume &amp; High-Risk Trend</CardTitle>
            <CardDescription>Monthly claims stored in MongoDB vs High/Critical ML flags</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {(data?.claim_trends?.length ?? 0) === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No claim trend history available yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.claim_trends ?? []}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="month" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Area type="monotone" dataKey="total_claims" name="Total Claims" stroke="#0F6B5E" fill="#0F6B5E" fillOpacity={0.2} />
                  <Area type="monotone" dataKey="high_risk_claims" name="High/Critical Risk" stroke="#E05A47" fill="#E05A47" fillOpacity={0.25} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Tables */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Recent Claims</CardTitle>
              <CardDescription>Latest submitted or imported claims</CardDescription>
            </div>
            <Link to="/claims" className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1">
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {(data?.recent_claims?.length ?? 0) === 0 ? (
              <p className="text-xs text-muted-foreground">No claims stored yet.</p>
            ) : (
              data?.recent_claims.map((c) => (
                <Link
                  key={c.id}
                  to={`/claims/${c.id}`}
                  className="flex items-center justify-between rounded-xl border border-border p-3 hover:bg-muted/60 transition-colors"
                >
                  <div>
                    <p className="text-sm font-bold font-mono">#{c.claim_id}</p>
                    <p className="text-xs text-muted-foreground">{c.Provider_Type} • {c.Provider_Specialty}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold">{formatCurrency(c.Claim_Amount)}</p>
                    <Badge className={getRiskBadgeClass(c.prediction_status)}>{c.prediction_status}</Badge>
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Recent ML Predictions</CardTitle>
              <CardDescription>Live joblib inference outputs</CardDescription>
            </div>
            <Link to="/predictions/history" className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1">
              History <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {(data?.recent_predictions?.length ?? 0) === 0 ? (
              <p className="text-xs text-muted-foreground">No predictions executed yet.</p>
            ) : (
              data?.recent_predictions.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-xl border border-border p-3">
                  <div>
                    <p className="text-xs font-bold">{p.predicted_label}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {p.input_features?.Provider_Type} • {formatDateTime(p.created_at)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-mono font-bold">{formatPercent(p.fraud_probability)}</p>
                    <Badge className={getRiskBadgeClass(p.risk_category)}>{p.risk_category}</Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Audit Activity</CardTitle>
            <CardDescription>Verified system actions</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {(data?.recent_activity?.length ?? 0) === 0 ? (
              <p className="text-xs text-muted-foreground">No activity logged yet.</p>
            ) : (
              data?.recent_activity.map((a) => (
                <div key={a.id} className="flex items-start gap-2.5 rounded-xl border border-border p-2.5 text-xs">
                  <Clock className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-bold truncate">{a.action}</p>
                    <p className="text-muted-foreground truncate">
                      {a.actor_email || "System"} • {formatDateTime(a.created_at)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
