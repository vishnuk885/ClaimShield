export type UserRole = "ADMIN" | "CLAIMS_OFFICER" | "FRAUD_ANALYST" | "AUDITOR";

export interface User {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  expires_at: string;
  user: User;
}

export interface ClaimFeatures {
  Claim_Date: string;
  Service_Date: string;
  Policy_Expiration_Date: string;
  Claim_Amount: number;
  Patient_Age: number;
  Number_of_Procedures: number;
  Length_of_Stay_Days: number;
  Deductible_Amount: number;
  CoPay_Amount: number;
  Number_of_Previous_Claims_Patient: number;
  Number_of_Previous_Claims_Provider: number;
  Provider_Patient_Distance_Miles: number;
  Patient_Gender: string;
  Patient_City: string;
  Patient_State: string;
  Provider_Type: string;
  Provider_Specialty: string;
  Provider_City: string;
  Provider_State: string;
  Diagnosis_Code: string;
  Procedure_Code: string;
  Admission_Type: string;
  Discharge_Type: string;
  Service_Type: string;
  Claim_Submitted_Late: boolean;
}

export interface ExplanationFactor {
  feature: string;
  value: string;
  impact: string;
  direction: "increases_risk" | "decreases_risk" | "neutral" | string;
}

export interface PredictionResult {
  prediction_id?: string | null;
  prediction: number;
  predicted_label: string;
  fraud_probability: number;
  non_fraud_probability: number;
  risk_category: "Low" | "Medium" | "High" | "Critical" | string;
  model_version: string;
  selected_algorithm: string;
  prediction_timestamp: string;
  explanation: ExplanationFactor[];
  recommended_action: string;
  disclaimer: string;
  dataset_notice: string;
}

export interface ClaimRecord extends ClaimFeatures {
  id: string;
  claim_id: number;
  patient_id: number;
  policy_number: string;
  hospital_id: number;
  status: string;
  notes?: string | null;
  prediction_status: string;
  latest_prediction?: PredictionResult | null;
  source?: string;
  created_by_email?: string;
  created_at: string;
  updated_at: string;
  prediction_history?: PredictionRecord[];
  investigations?: InvestigationRecord[];
}

export interface PredictionRecord extends PredictionResult {
  id: string;
  claim_record_id?: string | null;
  claim_id?: number | null;
  input_features: ClaimFeatures;
  requested_by_email?: string;
  created_at: string;
}

export interface InvestigationNote {
  id: string;
  note: string;
  author_id: string;
  author_name: string;
  author_role: string;
  created_at: string;
}

export interface ReviewHistoryEntry {
  action: string;
  actor_id: string;
  actor_name: string;
  actor_role: string;
  timestamp: string;
  details: string;
}

export interface InvestigationRecord {
  id: string;
  investigation_code: string;
  claim_record_id: string;
  claim_id?: number;
  claim_amount?: number;
  provider_type?: string;
  provider_specialty?: string;
  model_risk_snapshot?: PredictionResult | null;
  status: string;
  priority: string;
  summary: string;
  assigned_to_user_id?: string | null;
  assigned_to_name?: string | null;
  notes: InvestigationNote[];
  review_history: ReviewHistoryEntry[];
  final_decision?: string | null;
  decision_rationale?: string | null;
  decided_by_name?: string | null;
  decided_at?: string | null;
  created_by_name?: string;
  created_at: string;
  updated_at: string;
  claim?: ClaimRecord | null;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: string;
  severity: string;
  link?: string | null;
  is_read: boolean;
  created_at: string;
}

export interface ReportRecord {
  id: string;
  title: string;
  report_type: string;
  notes?: string | null;
  generated_by_name: string;
  generated_by_email: string;
  created_at: string;
  snapshot: {
    total_claims: number;
    total_predictions: number;
    high_risk_predictions: number;
    total_investigations: number;
    confirmed_fraud_cases: number;
    cleared_cases: number;
    model_version?: string | null;
    selected_algorithm?: string | null;
    model_test_metrics?: Record<string, number | string> | null;
    dataset_notice: string;
  };
}

export interface AuditLogItem {
  id: string;
  action: string;
  actor_id?: string | null;
  actor_email?: string | null;
  actor_role?: string | null;
  resource_type: string;
  resource_id?: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface HealthStatus {
  status: string;
  api: string;
  database: string;
  database_error?: string | null;
  model_loaded: boolean;
  model_version?: string | null;
  model_algorithm?: string | null;
  model_error?: string | null;
  timestamp: string;
}
