import React from "react";
import type { FieldErrors, UseFormRegister } from "react-hook-form";
import { Input, Label, Select } from "@/components/ui/primitives";
import {
  ADMISSION_TYPES,
  CITIES,
  DIAGNOSIS_CODES,
  DISCHARGE_TYPES,
  PATIENT_GENDERS,
  PROCEDURE_CODES,
  PROVIDER_SPECIALTIES,
  PROVIDER_TYPES,
  SERVICE_TYPES,
  STATES,
} from "@/lib/constants";
import type { ClaimFeatures } from "@/types";

interface Props {
  register: UseFormRegister<ClaimFeatures>;
  errors: FieldErrors<ClaimFeatures>;
}

export function ClaimFeaturesForm({ register, errors }: Props) {
  return (
    <div className="space-y-6">
      {/* Section 1: Dates & Financials */}
      <div className="space-y-3">
        <h4 className="text-xs font-extrabold uppercase tracking-widest text-primary">
          1. Claim Dates &amp; Financial Profile
        </h4>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1">
            <Label htmlFor="Service_Date">Service Date</Label>
            <Input id="Service_Date" type="date" {...register("Service_Date")} />
            {errors.Service_Date && <p className="text-xs text-[#E05A47]">{errors.Service_Date.message}</p>}
          </div>
          <div className="space-y-1">
            <Label htmlFor="Claim_Date">Claim Submission Date</Label>
            <Input id="Claim_Date" type="date" {...register("Claim_Date")} />
            {errors.Claim_Date && <p className="text-xs text-[#E05A47]">{errors.Claim_Date.message}</p>}
          </div>
          <div className="space-y-1">
            <Label htmlFor="Policy_Expiration_Date">Policy Expiration Date</Label>
            <Input id="Policy_Expiration_Date" type="date" {...register("Policy_Expiration_Date")} />
            {errors.Policy_Expiration_Date && (
              <p className="text-xs text-[#E05A47]">{errors.Policy_Expiration_Date.message}</p>
            )}
          </div>
          <div className="space-y-1">
            <Label htmlFor="Claim_Amount">Claim Amount (USD)</Label>
            <Input id="Claim_Amount" type="number" step="0.01" {...register("Claim_Amount")} />
            {errors.Claim_Amount && <p className="text-xs text-[#E05A47]">{errors.Claim_Amount.message}</p>}
          </div>
          <div className="space-y-1">
            <Label htmlFor="Deductible_Amount">Deductible Amount (USD)</Label>
            <Input id="Deductible_Amount" type="number" step="0.01" {...register("Deductible_Amount")} />
            {errors.Deductible_Amount && <p className="text-xs text-[#E05A47]">{errors.Deductible_Amount.message}</p>}
          </div>
          <div className="space-y-1">
            <Label htmlFor="CoPay_Amount">Co-Pay Amount (USD)</Label>
            <Input id="CoPay_Amount" type="number" step="0.01" {...register("CoPay_Amount")} />
            {errors.CoPay_Amount && <p className="text-xs text-[#E05A47]">{errors.CoPay_Amount.message}</p>}
          </div>
        </div>
      </div>

      {/* Section 2: Patient & Geography */}
      <div className="space-y-3 border-t border-border pt-5">
        <h4 className="text-xs font-extrabold uppercase tracking-widest text-primary">
          2. Patient Demographics &amp; Location
        </h4>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1">
            <Label htmlFor="Patient_Age">Patient Age</Label>
            <Input id="Patient_Age" type="number" {...register("Patient_Age")} />
            {errors.Patient_Age && <p className="text-xs text-[#E05A47]">{errors.Patient_Age.message}</p>}
          </div>
          <div className="space-y-1">
            <Label htmlFor="Patient_Gender">Patient Gender</Label>
            <Select id="Patient_Gender" {...register("Patient_Gender")}>
              {PATIENT_GENDERS.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="Patient_City">Patient City</Label>
            <Select id="Patient_City" {...register("Patient_City")}>
              {CITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="Patient_State">Patient State</Label>
            <Select id="Patient_State" {...register("Patient_State")}>
              {STATES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
          </div>
        </div>
      </div>

      {/* Section 3: Provider & Utilization */}
      <div className="space-y-3 border-t border-border pt-5">
        <h4 className="text-xs font-extrabold uppercase tracking-widest text-primary">
          3. Provider Profile &amp; Utilization History
        </h4>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1">
            <Label htmlFor="Provider_Type">Provider Type</Label>
            <Select id="Provider_Type" {...register("Provider_Type")}>
              {PROVIDER_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="Provider_Specialty">Provider Specialty</Label>
            <Select id="Provider_Specialty" {...register("Provider_Specialty")}>
              {PROVIDER_SPECIALTIES.map((sp) => (
                <option key={sp} value={sp}>{sp}</option>
              ))}
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="Provider_City">Provider City</Label>
            <Select id="Provider_City" {...register("Provider_City")}>
              {CITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="Provider_State">Provider State</Label>
            <Select id="Provider_State" {...register("Provider_State")}>
              {STATES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="Provider_Patient_Distance_Miles">Distance (Miles)</Label>
            <Input id="Provider_Patient_Distance_Miles" type="number" step="0.1" {...register("Provider_Patient_Distance_Miles")} />
            {errors.Provider_Patient_Distance_Miles && (
              <p className="text-xs text-[#E05A47]">{errors.Provider_Patient_Distance_Miles.message}</p>
            )}
          </div>
          <div className="space-y-1">
            <Label htmlFor="Number_of_Previous_Claims_Provider">Provider Prior Claims</Label>
            <Input id="Number_of_Previous_Claims_Provider" type="number" {...register("Number_of_Previous_Claims_Provider")} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="Number_of_Previous_Claims_Patient">Patient Prior Claims</Label>
            <Input id="Number_of_Previous_Claims_Patient" type="number" {...register("Number_of_Previous_Claims_Patient")} />
          </div>
          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-input accent-primary"
                {...register("Claim_Submitted_Late")}
              />
              Claim Submitted Late
            </label>
          </div>
        </div>
      </div>

      {/* Section 4: Clinical Codes & Encounter */}
      <div className="space-y-3 border-t border-border pt-5">
        <h4 className="text-xs font-extrabold uppercase tracking-widest text-primary">
          4. Clinical Coding &amp; Encounter Details
        </h4>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1">
            <Label htmlFor="Diagnosis_Code">Diagnosis Code (ICD-10)</Label>
            <Select id="Diagnosis_Code" {...register("Diagnosis_Code")}>
              {DIAGNOSIS_CODES.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="Procedure_Code">Procedure Code (CPT)</Label>
            <Select id="Procedure_Code" {...register("Procedure_Code")}>
              {PROCEDURE_CODES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="Service_Type">Service Type</Label>
            <Select id="Service_Type" {...register("Service_Type")}>
              {SERVICE_TYPES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="Admission_Type">Admission Type</Label>
            <Select id="Admission_Type" {...register("Admission_Type")}>
              {ADMISSION_TYPES.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="Discharge_Type">Discharge Type</Label>
            <Select id="Discharge_Type" {...register("Discharge_Type")}>
              {DISCHARGE_TYPES.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="Number_of_Procedures">Procedures</Label>
              <Input id="Number_of_Procedures" type="number" {...register("Number_of_Procedures")} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="Length_of_Stay_Days">Stay (Days)</Label>
              <Input id="Length_of_Stay_Days" type="number" {...register("Length_of_Stay_Days")} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
