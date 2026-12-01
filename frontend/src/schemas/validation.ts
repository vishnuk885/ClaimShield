import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Enter a valid work email address"),
  password: z.string().min(1, "Password is required"),
  remember_me: z.boolean().default(false),
});

export const signupSchema = z
  .object({
    full_name: z.string().min(2, "Full name must be at least 2 characters"),
    email: z.string().email("Enter a valid email address"),
    password: z
      .string()
      .min(8, "Minimum 8 characters")
      .regex(/[A-Z]/, "Must contain at least one uppercase letter")
      .regex(/[a-z]/, "Must contain at least one lowercase letter")
      .regex(/\d/, "Must contain at least one number"),
    confirm_password: z.string(),
    accept_terms: z.boolean().refine((val) => val === true, {
      message: "You must accept the terms and conditions",
    }),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

export const claimFeaturesSchema = z.object({
  Claim_Date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format"),
  Service_Date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format"),
  Policy_Expiration_Date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format"),
  Claim_Amount: z.coerce.number().positive("Claim amount must be positive").max(50000000),
  Patient_Age: z.coerce.number().int().min(0, "Age >= 0").max(120, "Age <= 120"),
  Number_of_Procedures: z.coerce.number().int().min(1, "At least 1 procedure").max(100),
  Length_of_Stay_Days: z.coerce.number().int().min(0, "LOS >= 0").max(365),
  Deductible_Amount: z.coerce.number().min(0).max(1000000),
  CoPay_Amount: z.coerce.number().min(0).max(500000),
  Number_of_Previous_Claims_Patient: z.coerce.number().int().min(0).max(500),
  Number_of_Previous_Claims_Provider: z.coerce.number().int().min(0).max(5000),
  Provider_Patient_Distance_Miles: z.coerce.number().min(0).max(25000),
  Patient_Gender: z.string().min(1),
  Patient_City: z.string().min(1),
  Patient_State: z.string().min(2),
  Provider_Type: z.string().min(1),
  Provider_Specialty: z.string().min(1),
  Provider_City: z.string().min(1),
  Provider_State: z.string().min(2),
  Diagnosis_Code: z.string().min(1),
  Procedure_Code: z.string().min(1),
  Admission_Type: z.string().min(1),
  Discharge_Type: z.string().min(1),
  Service_Type: z.string().min(1),
  Claim_Submitted_Late: z.boolean().default(false),
});

export const investigationCreateSchema = z.object({
  claim_record_id: z.string().min(1, "Select a claim"),
  priority: z.enum(["Low", "Medium", "High", "Critical"]),
  assigned_to_user_id: z.string().optional(),
  summary: z.string().min(5, "Provide at least 5 characters summarizing the review reason"),
});

export const decisionSchema = z.object({
  final_decision: z.enum(["Confirmed Fraud", "Cleared / Legitimate", "Inconclusive"]),
  decision_rationale: z.string().min(10, "Provide a clear rationale (min 10 characters)"),
});
