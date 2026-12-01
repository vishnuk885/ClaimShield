import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FilePlus2, FileText } from "lucide-react";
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
  Input,
  Label,
  Select,
  Skeleton,
  Textarea,
} from "@/components/ui/primitives";
import { formatDateTime } from "@/lib/utils";
import { apiClient, extractErrorMessage } from "@/services/api";
import type { ReportRecord } from "@/types";

export function ReportsPage() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("Monthly Fraud & SIU Audit Summary");
  const [reportType, setReportType] = useState("FRAUD_SUMMARY");
  const [notes, setNotes] = useState("");

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["reports"],
    queryFn: async () => (await apiClient.get<{ items: ReportRecord[] }>("/api/reports")).data,
  });

  const generateMutation = useMutation({
    mutationFn: async () =>
      (await apiClient.post<ReportRecord>("/api/reports/generate", { title, report_type: reportType, notes })).data,
    onSuccess: () => {
      toast.success("Operational report generated and saved to MongoDB Atlas.");
      setNotes("");
      queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Operational &amp; Compliance Reports</h1>
        <p className="text-sm text-muted-foreground">Generate point-in-time snapshots combining MongoDB operational KPIs and saved ML metrics.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Generate New Snapshot Report</CardTitle>
          <CardDescription>Captures live claims, predictions, investigation outcomes, and active model metrics.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3 items-end">
          <div className="space-y-1">
            <Label>Report Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label>Report Type</Label>
            <Select value={reportType} onChange={(e) => setReportType(e.target.value)}>
              <option value="FRAUD_SUMMARY">Fraud Triage Summary</option>
              <option value="INVESTIGATION_AUDIT">Investigation Audit</option>
              <option value="MODEL_EVALUATION">Model Evaluation Snapshot</option>
            </Select>
          </div>
          <Button onClick={() => generateMutation.mutate()} loading={generateMutation.isPending} disabled={title.trim().length < 3}>
            <FilePlus2 className="h-4 w-4" /> Generate Report
          </Button>
          <div className="sm:col-span-3 space-y-1">
            <Label>Executive Notes (Optional)</Label>
            <Textarea placeholder="Audit remarks or period context..." value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : isError ? (
        <ErrorBanner message={extractErrorMessage(error)} onRetry={() => refetch()} />
      ) : (data?.items?.length ?? 0) === 0 ? (
        <EmptyState title="No reports generated yet" description="Use the form above to generate an auditable snapshot report." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data?.items.map((rep) => (
            <Card key={rep.id}>
              <CardHeader className="flex-row items-start justify-between space-y-0">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-primary" /> {rep.title}
                  </CardTitle>
                  <CardDescription>
                    {rep.generated_by_name} • {formatDateTime(rep.created_at)}
                  </CardDescription>
                </div>
                <Badge className="bg-secondary text-secondary-foreground">{rep.report_type}</Badge>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                {rep.notes && <p className="text-muted-foreground">{rep.notes}</p>}
                <div className="grid grid-cols-3 gap-2 rounded-xl bg-muted/40 p-3">
                  <div>
                    <span className="text-muted-foreground block">Claims</span>
                    <strong className="text-sm">{rep.snapshot.total_claims}</strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">High-Risk</span>
                    <strong className="text-sm text-[#E05A47]">{rep.snapshot.high_risk_predictions}</strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Confirmed Fraud</span>
                    <strong className="text-sm">{rep.snapshot.confirmed_fraud_cases}</strong>
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground italic">{rep.snapshot.dataset_notice}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
