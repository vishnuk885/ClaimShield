import React from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { Badge, Button, Card, CardContent, EmptyState, ErrorBanner, Skeleton } from "@/components/ui/primitives";
import { formatDateTime } from "@/lib/utils";
import { apiClient, extractErrorMessage } from "@/services/api";
import type { NotificationItem } from "@/types";

export function NotificationsPage() {
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => (await apiClient.get<{ items: NotificationItem[]; unread_count: number }>("/api/notifications")).data,
  });

  const markReadMutation = useMutation({
    mutationFn: async (id: string) => apiClient.patch(`/api/notifications/${id}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["notifications-badge"] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const markAllMutation = useMutation({
    mutationFn: async () => apiClient.patch("/api/notifications/read-all"),
    onSuccess: () => {
      toast.success("All notifications marked as read.");
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["notifications-badge"] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  if (isLoading) return <Skeleton className="h-72 w-full" />;
  if (isError) return <ErrorBanner message={extractErrorMessage(error)} onRetry={() => refetch()} />;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Notification Center</h1>
          <p className="text-sm text-muted-foreground">High-risk ML alerts, investigation assignments, and account events.</p>
        </div>
        {(data?.unread_count ?? 0) > 0 && (
          <Button variant="outline" onClick={() => markAllMutation.mutate()} loading={markAllMutation.isPending}>
            <CheckCheck className="h-4 w-4" /> Mark All Read ({data?.unread_count})
          </Button>
        )}
      </div>

      {(data?.items?.length ?? 0) === 0 ? (
        <EmptyState title="No notifications" description="Alerts appear here when high-risk predictions or investigation assignments occur." />
      ) : (
        <div className="space-y-3">
          {data?.items.map((n) => (
            <Card key={n.id} className={n.is_read ? "opacity-75" : "border-primary/40"}>
              <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Bell className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold">{n.title}</p>
                      <Badge className="bg-secondary text-secondary-foreground">{n.category}</Badge>
                      {!n.is_read && <Badge className="bg-[#E05A47]/15 text-[#E05A47]">Unread</Badge>}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{n.message}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">{formatDateTime(n.created_at)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {n.link && (
                    <Link to={n.link}>
                      <Button variant="outline" size="sm">Open</Button>
                    </Link>
                  )}
                  {!n.is_read && (
                    <Button size="sm" onClick={() => markReadMutation.mutate(n.id)}>Mark Read</Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
