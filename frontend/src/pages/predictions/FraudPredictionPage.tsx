import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, Sparkles, TrendingDown, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { ClaimFeaturesForm } from "@/components/claims/ClaimFeaturesForm";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/primitives";
import { DEFAULT_CLAIM_FORM_VALUES } from "@/lib/constants";
import { formatPercent, getRiskBadgeClass } from "@/lib/utils";
import { claimFeaturesSchema } from "@/schemas/validation";
import { apiClient, extractErrorMessage } from "@/services/api";
import type { ClaimFeatures, PredictionResult } from "@/types";

const LOW_RISK_PRESET: ClaimFeatures = {
  ...DEFAULT_CLAIM_FORM_VALUES,
  Provider_Type: "Hospital",
  Provider_Specialty: "General Practice",
  Service_Type: "Inpatient",
  Admission_Type: "Emergency",
  Length_of_Stay_Days: 9,
  Number_of_Procedures: 1,
  Provider_Patient_Distance_Miles: 18,
  Diagnosis_Code: "I10",
  Procedure_Code: "93010",
  Claim_Amount: 195000,
  Claim_Submitted_Late: false,
};

export function FraudPredictionPage() {
  const queryClient = useQueryClient();
  const reducedMotion = useReducedMotion();
  const [result, setResult] = useState<PredictionResult | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ClaimFeatures>({
    resolver: zodResolver(claimFeaturesSchema),
    defaultValues: DEFAULT_CLAIM_FORM_VALUES,
  });

  const mutation = useMutation({
    mutationFn: async (values: ClaimFeatures) => {
      const res = await apiClient.post<PredictionResult>("/predict", values);
      return res.data;
    },
    onSuccess: (data) => {
      setResult(data);
      toast.success(`ML Prediction completed: ${data.risk_category} Risk (${formatPercent(data.fraud_probability)})`);
      queryClient.invalidateQueries({ queryKey: ["predictions-history"] });
      queryClient.invalidateQueries({ queryKey: ["analytics-overview"] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Real-Time Fraud Risk Scoring</h1>
          <p className="text-sm text-muted-foreground">
            Inputs flow directly through the saved <code className="font-mono">model_pipeline.joblib</code> on FastAPI.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => reset(DEFAULT_CLAIM_FORM_VALUES)}>
            Load Elevated-Risk Example
          </Button>
          <Button variant="outline" size="sm" onClick={() => reset(LOW_RISK_PRESET)}>
            Load Standard Inpatient Example
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle>Claim Feature Inputs</CardTitle>
            <CardDescription>Matches the exact 25 training features expected by ClaimFeatureEngineer.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit((vals) => mutation.mutate(vals))} className="space-y-6">
              <ClaimFeaturesForm register={register} errors={errors} />
              <div className="flex justify-end border-t border-border pt-4">
                <Button type="submit" size="lg" variant="coral" loading={mutation.isPending}>
                  <Sparkles className="h-4 w-4" /> Run Fraud Risk Prediction
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="lg:col-span-4 space-y-4">
          <Card className="sticky top-24">
            <CardHeader>
              <CardTitle>Model Inference Output</CardTitle>
              <CardDescription>Live response from FastAPI + scikit-learn/XGBoost pipeline</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!result ? (
                <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                  <ShieldAlert className="mx-auto mb-2 h-8 w-8 text-muted-foreground/60" />
                  Submit claim attributes on the left to inspect fraud probability, risk category, and feature drivers.
                </div>
              ) : (
                <motion.div
                  initial={reducedMotion ? false : { opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="space-y-4"
                >
                  <div className="rounded-2xl border border-border bg-muted/40 p-5 text-center">
                    <Badge className={getRiskBadgeClass(result.risk_category)}>{result.risk_category} Risk</Badge>
                    <p className="mt-2 text-4xl font-extrabold font-mono">{formatPercent(result.fraud_probability, 2)}</p>
                    <p className="text-xs font-semibold text-muted-foreground mt-1">
                      {result.predicted_label} • Non-Fraud {formatPercent(result.non_fraud_probability, 2)}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl bg-muted/40 p-2.5">
                      <span className="text-muted-foreground block">Model Version</span>
                      <span className="font-mono font-bold">{result.model_version}</span>
                    </div>
                    <div className="rounded-xl bg-muted/40 p-2.5">
                      <span className="text-muted-foreground block">Algorithm</span>
                      <span className="font-bold truncate block">{result.selected_algorithm}</span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-border p-3 text-xs space-y-1">
                    <p className="font-bold flex items-center gap-1.5">
                      {result.risk_category === "Low" ? (
                        <CheckCircle2 className="h-4 w-4 text-[#0F6B5E]" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 text-[#E05A47]" />
                      )}
                      Recommended Review Action
                    </p>
                    <p className="text-muted-foreground leading-relaxed">{result.recommended_action}</p>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                      Local Sensitivity Explanation
                    </p>
                    {result.explanation.map((item) => (
                      <div key={item.feature} className="flex items-center justify-between rounded-xl border border-border px-3 py-2 text-xs">
                        <div className="min-w-0">
                          <p className="font-semibold truncate">{item.feature}</p>
                          <p className="text-[11px] text-muted-foreground font-mono">{item.value}</p>
                        </div>
                        <div className="flex items-center gap-1 font-mono text-[11px] shrink-0 ml-2">
                          {item.direction === "increases_risk" && <TrendingUp className="h-3.5 w-3.5 text-[#E05A47]" />}
                          {item.direction === "decreases_risk" && <TrendingDown className="h-3.5 w-3.5 text-[#0F6B5E]" />}
                          <span>{item.impact}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl bg-[#D97706]/10 border border-[#D97706]/30 p-3 text-[11px] leading-relaxed flex gap-2">
                    <Info className="h-4 w-4 shrink-0 text-[#D97706] mt-0.5" />
                    <span>{result.disclaimer}</span>
                  </div>
                </motion.div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
