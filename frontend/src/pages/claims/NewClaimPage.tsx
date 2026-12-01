import React from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ClaimFeaturesForm } from "@/components/claims/ClaimFeaturesForm";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/primitives";
import { DEFAULT_CLAIM_FORM_VALUES } from "@/lib/constants";
import { claimFeaturesSchema } from "@/schemas/validation";
import { apiClient, extractErrorMessage } from "@/services/api";
import type { ClaimFeatures, ClaimRecord } from "@/types";

export function NewClaimPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ClaimFeatures>({
    resolver: zodResolver(claimFeaturesSchema),
    defaultValues: DEFAULT_CLAIM_FORM_VALUES,
  });

  const mutation = useMutation({
    mutationFn: async (values: ClaimFeatures) => {
      const res = await apiClient.post<ClaimRecord>("/api/claims", {
        ...values,
        run_prediction: true,
      });
      return res.data;
    },
    onSuccess: (created) => {
      toast.success(`Claim #${created.claim_id} created and scored (${created.prediction_status}).`);
      queryClient.invalidateQueries({ queryKey: ["claims"] });
      queryClient.invalidateQueries({ queryKey: ["analytics-overview"] });
      navigate(`/claims/${created.id}`);
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Submit New Claim</h1>
        <p className="text-sm text-muted-foreground">
          Enter the claim attributes matching the trained dataset schema. Upon submission, ClaimShield persists the record in MongoDB Atlas and runs live ML scoring.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Claim Intake Form</CardTitle>
          <CardDescription>All 25 model-required fields are validated prior to persistence and ML scoring.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit((vals) => mutation.mutate(vals))} className="space-y-6">
            <ClaimFeaturesForm register={register} errors={errors} />
            <div className="flex justify-end gap-3 border-t border-border pt-4">
              <Button type="button" variant="outline" onClick={() => navigate("/claims")}>
                Cancel
              </Button>
              <Button type="submit" loading={mutation.isPending}>
                Create Claim &amp; Run Fraud Scoring
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
