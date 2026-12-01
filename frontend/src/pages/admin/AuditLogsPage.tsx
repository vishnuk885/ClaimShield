import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Badge, Card, EmptyState, ErrorBanner, Skeleton } from "@/components/ui/primitives";
import { formatDateTime } from "@/lib/utils";
import { apiClient, extractErrorMessage } from "@/services/api";
import type { AuditLogItem } from "@/types";

export function AuditLogsPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["audit-logs"],
    queryFn: async () => (await apiClient.get<{ items: AuditLogItem[] }>("/api/admin/audit-logs?limit=150")).data,
  });

  if (isLoading) return <Skeleton className="h-80 w-full" />;
  if (isError) return <ErrorBanner message={extractErrorMessage(error)} onRetry={() => refetch()} />;
  if ((data?.items?.length ?? 0) === 0) {
    return <EmptyState title="No audit logs recorded" description="System actions will appear here as users interact with ClaimShield." />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Security &amp; Compliance Audit Logs</h1>
        <p className="text-sm text-muted-foreground">Immutable record of authentication, claim mutations, predictions, and SIU decisions.</p>
      </div>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-muted/50 uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-bold">Timestamp</th>
                <th className="px-4 py-3 font-bold">Action</th>
                <th className="px-4 py-3 font-bold">Actor</th>
                <th className="px-4 py-3 font-bold">Role</th>
                <th className="px-4 py-3 font-bold">Resource</th>
                <th className="px-4 py-3 font-bold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data?.items.map((log) => (
                <tr key={log.id} className="hover:bg-muted/30">
                  <td className="px-4 py-2.5 whitespace-nowrap">{formatDateTime(log.created_at)}</td>
                  <td className="px-4 py-2.5 font-mono font-bold">{log.action}</td>
                  <td className="px-4 py-2.5">{log.actor_email || "System"}</td>
                  <td className="px-4 py-2.5"><Badge className="bg-secondary text-secondary-foreground">{log.actor_role || "—"}</Badge></td>
                  <td className="px-4 py-2.5 font-mono">{log.resource_type} {log.resource_id ? `(${log.resource_id.slice(0, 8)})` : ""}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-muted-foreground max-w-xs truncate">
                    {JSON.stringify(log.details)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
