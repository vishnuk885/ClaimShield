import React from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Cpu, Database, ScrollText, ShieldCheck, Users } from "lucide-react";
import { toast } from "sonner";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, ErrorBanner, Skeleton } from "@/components/ui/primitives";
import { formatDateTime } from "@/lib/utils";
import { apiClient, extractErrorMessage } from "@/services/api";

export function AdminDashboardPage() {
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["admin-system-status"],
    queryFn: async () => (await apiClient.get("/api/admin/system-status")).data,
  });

  const importMutation = useMutation({
    mutationFn: async () => (await apiClient.post("/api/admin/import-synthetic-sample?count=30")).data,
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["admin-system-status"] });
      queryClient.invalidateQueries({ queryKey: ["analytics-overview"] });
      queryClient.invalidateQueries({ queryKey: ["claims"] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  if (isLoading) return <Skeleton className="h-80 w-full" />;
  if (isError) return <ErrorBanner message={extractErrorMessage(error)} onRetry={() => refetch()} />;

  const collections = data?.collections || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">System Administration</h1>
          <p className="text-sm text-muted-foreground">MongoDB Atlas telemetry, loaded ML artifact status, and governance links.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/users">
            <Button variant="outline"><Users className="h-4 w-4" /> Manage Users</Button>
          </Link>
          <Link to="/admin/audit-logs">
            <Button variant="outline"><ScrollText className="h-4 w-4" /> Audit Logs</Button>
          </Link>
          <Button onClick={() => importMutation.mutate()} loading={importMutation.isPending}>
            <Database className="h-4 w-4" /> Import 30 Scored Synthetic Claims
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Database className="h-4 w-4 text-primary" /> MongoDB Atlas Status</CardTitle>
            <CardDescription>Primary application persistence (database: claimshield)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Badge className={data?.database_connected ? "bg-[#0F6B5E]/15 text-[#0F6B5E]" : "bg-[#E05A47]/15 text-[#E05A47]"}>
              {data?.database_connected ? "Connected & Healthy" : "Unavailable"}
            </Badge>
            <div className="grid grid-cols-3 gap-2 pt-2">
              {Object.entries(collections).map(([col, cnt]: [string, any]) => (
                <div key={col} className="rounded-xl border border-border p-3">
                  <p className="text-[11px] font-bold uppercase text-muted-foreground">{col}</p>
                  <p className="text-xl font-extrabold font-mono">{cnt}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Cpu className="h-4 w-4 text-[#E05A47]" /> ML Pipeline Runtime</CardTitle>
            <CardDescription>Loaded once during FastAPI lifespan startup</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Badge className={data?.model_loaded ? "bg-[#0F6B5E]/15 text-[#0F6B5E]" : "bg-[#E05A47]/15 text-[#E05A47]"}>
              {data?.model_loaded ? "Pipeline Loaded" : "Not Loaded"}
            </Badge>
            <div className="space-y-1.5 text-xs pt-2">
              <p><strong>Model Version:</strong> <span className="font-mono">{data?.model_version}</span></p>
              <p><strong>Selected Algorithm:</strong> {data?.model_algorithm}</p>
              <p><strong>Loaded At:</strong> {formatDateTime(data?.model_loaded_at)}</p>
            </div>
            <div className="rounded-xl bg-muted/40 p-3 text-xs flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
              <span>RBAC enforced server-side for ADMIN, CLAIMS_OFFICER, FRAUD_ANALYST, and AUDITOR roles.</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
