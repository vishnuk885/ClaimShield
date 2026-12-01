import React, { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, FolderPlus, RefreshCw, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { ClaimFeaturesForm } from "@/components/claims/ClaimFeaturesForm";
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
import { CLAIM_STATUSES } from "@/lib/constants";
import { formatCurrency, formatDateTime, formatPercent, getRiskBadgeClass, getStatusBadgeClass } from "@/lib/utils";
import { claimFeaturesSchema } from "@/schemas/validation";
import { apiClient, extractErrorMessage } from "@/services/api";
import type { ClaimFeatures, ClaimRecord } from "@/types";

export function ClaimDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [editing, setEditing] = useState(false);
  const [newStatus, setNewStatus] = useState("");
  const [invOpen, setInvOpen] = useState(false);
  const [invPriority, setInvPriority] = useState("High");
  const [invSummary, setInvSummary] = useState("");

  const { data: claim, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["claim", id],
    queryFn: async () => (await apiClient.get<ClaimRecord>(`/api/claims/${id}`)).data,
    enabled: Boolean(id),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ClaimFeatures>({
    resolver: zodResolver(claimFeaturesSchema),
  });

  const startEditing = () => {
    if (!claim) return;
    reset(claim);
    setNewStatus(claim.status);
    setEditing(true);
  };

  const updateMutation = useMutation({
    mutationFn: async (values: ClaimFeatures) =>
      (await apiClient.put<ClaimRecord>(`/api/claims/${id}`, { ...values, status: newStatus || claim?.status, run_prediction: true })).data,
    onSuccess: () => {
      toast.success("Claim updated and re-scored by ML pipeline.");
      setEditing(false);
      queryClient.invalidateQueries({ queryKey: ["claim", id] });
      queryClient.invalidateQueries({ queryKey: ["claims"] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const rescoreMutation = useMutation({
    mutationFn: async () => {
      if (!claim) throw new Error("No claim loaded");
      const payload = {
        Claim_Date: claim.Claim_Date,
        Service_Date: claim.Service_Date,
        Policy_Expiration_Date: claim.Policy_Expiration_Date,
        Claim_Amount: claim.Claim_Amount,
        Patient_Age: claim.Patient_Age,
        Number_of_Procedures: claim.Number_of_Procedures,
        Length_of_Stay_Days: claim.Length_of_Stay_Days,
        Deductible_Amount: claim.Deductible_Amount,
        CoPay_Amount: claim.CoPay_Amount,
        Number_of_Previous_Claims_Patient: claim.Number_of_Previous_Claims_Patient,
        Number_of_Previous_Claims_Provider: claim.Number_of_Previous_Claims_Provider,
        Provider_Patient_Distance_Miles: claim.Provider_Patient_Distance_Miles,
        Patient_Gender: claim.Patient_Gender,
        Patient_City: claim.Patient_City,
        Patient_State: claim.Patient_State,
        Provider_Type: claim.Provider_Type,
        Provider_Specialty: claim.Provider_Specialty,
        Provider_City: claim.Provider_City,
        Provider_State: claim.Provider_State,
        Diagnosis_Code: claim.Diagnosis_Code,
        Procedure_Code: claim.Procedure_Code,
        Admission_Type: claim.Admission_Type,
        Discharge_Type: claim.Discharge_Type,
        Service_Type: claim.Service_Type,
        Claim_Submitted_Late: claim.Claim_Submitted_Late,
        claim_record_id: claim.id,
        claim_id: claim.claim_id,
      };
      return (await apiClient.post("/predict", payload)).data;
    },
    onSuccess: () => {
      toast.success("Live ML prediction refreshed.");
      queryClient.invalidateQueries({ queryKey: ["claim", id] });
      queryClient.invalidateQueries({ queryKey: ["analytics-overview"] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const createInvMutation = useMutation({
    mutationFn: async () =>
      (
        await apiClient.post("/api/investigations", {
          claim_record_id: id,
          priority: invPriority,
          summary: invSummary,
        })
      ).data,
    onSuccess: (inv) => {
      toast.success(`Investigation ${inv.investigation_code} opened.`);
      setInvOpen(false);
      navigate(`/investigations/${inv.id}`);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  if (isLoading) return <Skeleton className="h-96 w-full" />;
  if (isError || !claim) {
    return <ErrorBanner message={extractErrorMessage(error, "Unable to load claim details.")} onRetry={() => refetch()} />;
  }

  const pred = claim.latest_prediction;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to="/claims">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-extrabold font-mono">Claim #{claim.claim_id}</h1>
              <Badge className={getStatusBadgeClass(claim.status)}>{claim.status}</Badge>
              <Badge className={getRiskBadgeClass(claim.prediction_status)}>{claim.prediction_status}</Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Policy: {claim.policy_number} • Created {formatDateTime(claim.created_at)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => rescoreMutation.mutate()} loading={rescoreMutation.isPending}>
            <RefreshCw className="h-4 w-4" /> Re-run ML Prediction
          </Button>
          <Button variant="secondary" onClick={() => setInvOpen((v) => !v)}>
            <FolderPlus className="h-4 w-4" /> Open Investigation
          </Button>
          <Button onClick={startEditing}>Edit Claim</Button>
        </div>
      </div>

      {invOpen && (
        <Card className="border-[#D97706]/40">
          <CardHeader>
            <CardTitle>Open SIU Investigation Case</CardTitle>
            <CardDescription>Escalate this claim for human analyst/auditor review.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1">
                <Label>Priority</Label>
                <Select value={invPriority} onChange={(e) => setInvPriority(e.target.value)}>
                  {["Low", "Medium", "High", "Critical"].map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </Select>
              </div>
              <div className="sm:col-span-2 space-y-1">
                <Label>Investigation Summary</Label>
                <Textarea
                  placeholder="Describe anomalies or reason for SIU review..."
                  value={invSummary}
                  onChange={(e) => setInvSummary(e.target.value)}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setInvOpen(false)}>Cancel</Button>
              <Button
                variant="coral"
                disabled={invSummary.trim().length < 5}
                loading={createInvMutation.isPending}
                onClick={() => createInvMutation.mutate()}
              >
                Create Investigation Case
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {editing ? (
        <Card>
          <CardHeader>
            <CardTitle>Edit Claim #{claim.claim_id}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit((vals) => updateMutation.mutate(vals))} className="space-y-6">
              <div className="max-w-xs space-y-1">
                <Label>Operational Status</Label>
                <Select value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
                  {CLAIM_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </Select>
              </div>
              <ClaimFeaturesForm register={register} errors={errors} />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
                <Button type="submit" loading={updateMutation.isPending}>Save &amp; Re-score</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Prediction Card */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#E05A47]" /> Latest ML Risk Assessment
              </CardTitle>
              <CardDescription>Real-time score from {pred?.model_version || "saved pipeline"}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {pred ? (
                <>
                  <div className="rounded-2xl bg-muted/60 p-4 text-center">
                    <p className="text-xs font-bold uppercase text-muted-foreground">Fraud Probability</p>
                    <p className="mt-1 text-4xl font-extrabold font-mono">{formatPercent(pred.fraud_probability)}</p>
                    <div className="mt-2">
                      <Badge className={getRiskBadgeClass(pred.risk_category)}>{pred.risk_category} Risk</Badge>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">{pred.recommended_action}</p>
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase text-muted-foreground">Top Input Drivers</p>
                    {pred.explanation?.map((f) => (
                      <div key={f.feature} className="flex items-center justify-between rounded-lg border border-border px-2.5 py-1.5 text-xs">
                        <span className="font-medium truncate">{f.feature}: <strong>{f.value}</strong></span>
                        <span className="font-mono text-[11px] text-muted-foreground shrink-0 ml-2">{f.impact}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] italic text-muted-foreground">{pred.disclaimer}</p>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">Not scored yet. Click &ldquo;Re-run ML Prediction&rdquo; above.</p>
              )}
            </CardContent>
          </Card>

          {/* Claim Fields */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Claim Record Attributes</CardTitle>
              <CardDescription>Structured clinical, financial, and provider details</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 text-sm">
              {[
                ["Claim Amount", formatCurrency(claim.Claim_Amount)],
                ["Deductible / CoPay", `${formatCurrency(claim.Deductible_Amount)} / ${formatCurrency(claim.CoPay_Amount)}`],
                ["Service / Claim Date", `${claim.Service_Date} → ${claim.Claim_Date}`],
                ["Policy Expiration", claim.Policy_Expiration_Date],
                ["Patient", `${claim.Patient_Age}y ${claim.Patient_Gender} (${claim.Patient_City}, ${claim.Patient_State})`],
                ["Provider", `${claim.Provider_Type} • ${claim.Provider_Specialty}`],
                ["Provider Location", `${claim.Provider_City}, ${claim.Provider_State} (${claim.Provider_Patient_Distance_Miles} mi)`],
                ["Diagnosis / CPT", `${claim.Diagnosis_Code} / ${claim.Procedure_Code}`],
                ["Service / Admission", `${claim.Service_Type} / ${claim.Admission_Type}`],
                ["Discharge Type", claim.Discharge_Type],
                ["Procedures / LOS", `${claim.Number_of_Procedures} proc(s) / ${claim.Length_of_Stay_Days} day(s)`],
                ["Submitted Late", claim.Claim_Submitted_Late ? "Yes" : "No"],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl border border-border bg-muted/20 p-3">
                  <p className="text-[11px] font-bold uppercase text-muted-foreground">{k}</p>
                  <p className="mt-0.5 font-semibold">{v}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
