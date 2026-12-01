import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Lock, MessageSquarePlus } from "lucide-react";
import { toast } from "sonner";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorBanner,
  Label,
  Select,
  Skeleton,
  Textarea,
} from "@/components/ui/primitives";
import { useAuth } from "@/context/AuthContext";
import { formatDateTime, getRiskBadgeClass, getStatusBadgeClass } from "@/lib/utils";
import { apiClient, extractErrorMessage } from "@/services/api";
import type { InvestigationRecord } from "@/types";

export function InvestigationDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [noteText, setNoteText] = useState("");
  const [statusVal, setStatusVal] = useState("");
  const [priorityVal, setPriorityVal] = useState("");
  const [decisionVal, setDecisionVal] = useState<"Confirmed Fraud" | "Cleared / Legitimate" | "Inconclusive">("Cleared / Legitimate");
  const [rationale, setRationale] = useState("");

  const { data: inv, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["investigation", id],
    queryFn: async () => (await apiClient.get<InvestigationRecord>(`/api/investigations/${id}`)).data,
    enabled: Boolean(id),
  });

  const canRecordDecision = user && ["ADMIN", "FRAUD_ANALYST", "AUDITOR"].includes(user.role);
  const decisionLocked = Boolean(inv?.final_decision) && user?.role !== "ADMIN";

  const updateMutation = useMutation({
    mutationFn: async () =>
      (
        await apiClient.put(`/api/investigations/${id}`, {
          status: statusVal || inv?.status,
          priority: priorityVal || inv?.priority,
        })
      ).data,
    onSuccess: () => {
      toast.success("Investigation updated.");
      queryClient.invalidateQueries({ queryKey: ["investigation", id] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const noteMutation = useMutation({
    mutationFn: async () => (await apiClient.post(`/api/investigations/${id}/notes`, { note: noteText })).data,
    onSuccess: () => {
      toast.success("Investigation note added.");
      setNoteText("");
      queryClient.invalidateQueries({ queryKey: ["investigation", id] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const decisionMutation = useMutation({
    mutationFn: async () =>
      (
        await apiClient.post(`/api/investigations/${id}/decision`, {
          final_decision: decisionVal,
          decision_rationale: rationale,
        })
      ).data,
    onSuccess: () => {
      toast.success("Final investigation decision recorded.");
      queryClient.invalidateQueries({ queryKey: ["investigation", id] });
      queryClient.invalidateQueries({ queryKey: ["analytics-overview"] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  if (isLoading) return <Skeleton className="h-96 w-full" />;
  if (isError || !inv) {
    return <ErrorBanner message={extractErrorMessage(error, "Unable to load investigation.")} onRetry={() => refetch()} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to="/investigations">
            <Button variant="outline" size="sm"><ArrowLeft className="h-4 w-4" /> Back</Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-extrabold font-mono">{inv.investigation_code}</h1>
              <Badge className={getRiskBadgeClass(inv.priority)}>{inv.priority}</Badge>
              <Badge className={getStatusBadgeClass(inv.status)}>{inv.status}</Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Claim #{inv.claim_id} • Opened by {inv.created_by_name} on {formatDateTime(inv.created_at)}
            </p>
          </div>
        </div>
        {inv.claim_record_id && (
          <Link to={`/claims/${inv.claim_record_id}`}>
            <Button variant="outline">Inspect Claim Record</Button>
          </Link>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Case Summary &amp; Workflow Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="rounded-xl bg-muted/40 p-3 text-sm">{inv.summary}</p>
              <div className="grid gap-3 sm:grid-cols-3 items-end">
                <div className="space-y-1">
                  <Label>Case Status</Label>
                  <Select value={statusVal || inv.status} onChange={(e) => setStatusVal(e.target.value)} disabled={decisionLocked}>
                    {["Open", "In Progress", "Pending Documentation", "Closed"].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Priority</Label>
                  <Select value={priorityVal || inv.priority} onChange={(e) => setPriorityVal(e.target.value)} disabled={decisionLocked}>
                    {["Low", "Medium", "High", "Critical"].map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </Select>
                </div>
                <Button onClick={() => updateMutation.mutate()} loading={updateMutation.isPending} disabled={decisionLocked}>
                  Save Case State
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Investigator Notes</CardTitle>
              <CardDescription>Document clinical verification, provider calls, and evidence review.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Textarea
                  placeholder="Add an investigator review note..."
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                />
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    disabled={noteText.trim().length < 2}
                    loading={noteMutation.isPending}
                    onClick={() => noteMutation.mutate()}
                  >
                    <MessageSquarePlus className="h-4 w-4" /> Add Note
                  </Button>
                </div>
              </div>
              <div className="space-y-2.5">
                {inv.notes.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No investigator notes added yet.</p>
                ) : (
                  inv.notes.map((n) => (
                    <div key={n.id} className="rounded-xl border border-border p-3 text-sm">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="font-bold text-foreground">{n.author_name} ({n.author_role})</span>
                        <span>{formatDateTime(n.created_at)}</span>
                      </div>
                      <p className="mt-1">{n.note}</p>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Final Adjudication Decision</CardTitle>
              <CardDescription>Restricted to Fraud Analysts, Auditors, and Administrators.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {inv.final_decision && (
                <div className="rounded-2xl border border-border bg-muted/40 p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Badge className={getStatusBadgeClass(inv.final_decision)}>{inv.final_decision}</Badge>
                    <Lock className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">{inv.decision_rationale}</p>
                  <p className="text-[11px] text-muted-foreground">
                    Recorded by {inv.decided_by_name} • {formatDateTime(inv.decided_at)}
                  </p>
                </div>
              )}

              {canRecordDecision && !decisionLocked ? (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <Label>Decision</Label>
                    <Select
                      value={decisionVal}
                      onChange={(e) => setDecisionVal(e.target.value as typeof decisionVal)}
                    >
                      <option value="Confirmed Fraud">Confirmed Fraud</option>
                      <option value="Cleared / Legitimate">Cleared / Legitimate</option>
                      <option value="Inconclusive">Inconclusive</option>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Decision Rationale</Label>
                    <Textarea
                      placeholder="Document evidence supporting final adjudication..."
                      value={rationale}
                      onChange={(e) => setRationale(e.target.value)}
                    />
                  </div>
                  <Button
                    className="w-full"
                    variant="coral"
                    disabled={rationale.trim().length < 10}
                    loading={decisionMutation.isPending}
                    onClick={() => decisionMutation.mutate()}
                  >
                    <CheckCircle2 className="h-4 w-4" /> Record Final Decision
                  </Button>
                </div>
              ) : (
                !inv.final_decision && (
                  <p className="text-xs text-muted-foreground">
                    Your role ({user?.role}) can review and add notes, while final fraud decisions require Fraud Analyst, Auditor, or Admin privileges.
                  </p>
                )
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Audit Review History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 max-h-80 overflow-y-auto">
              {inv.review_history.map((h, i) => (
                <div key={i} className="rounded-xl border border-border p-2.5 text-xs">
                  <p className="font-bold">{h.action}</p>
                  <p className="text-muted-foreground">{h.details}</p>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    {h.actor_name} • {formatDateTime(h.timestamp)}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
