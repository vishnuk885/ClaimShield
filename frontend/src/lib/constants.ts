import type { ClaimFeatures } from "@/types";

export const PATIENT_GENDERS = ["Female", "Male", "Other"] as const;

export const CITIES = [
  "Austin",
  "Charlotte",
  "Chicago",
  "Columbus",
  "Dallas",
  "Denver",
  "Fort Worth",
  "Houston",
  "Indianapolis",
  "Jacksonville",
  "Los Angeles",
  "New York",
  "Philadelphia",
  "Phoenix",
  "San Antonio",
  "San Diego",
  "San Francisco",
  "San Jose",
  "Seattle",
  "Washington",
] as const;

export const STATES = [
  "AZ", "CA", "CO", "DC", "FL", "GA", "IL", "IN", "MA", "MD",
  "MI", "MN", "NC", "NY", "OH", "PA", "TX", "VA", "WA", "WI",
] as const;

export const PROVIDER_TYPES = [
  "Clinic",
  "Hospital",
  "Laboratory",
  "Pharmacy",
  "Specialist Office",
  "Urgent Care",
] as const;

export const PROVIDER_SPECIALTIES = [
  "Cardiology",
  "Dermatology",
  "General Practice",
  "Neurology",
  "Oncology",
  "Orthopedics",
  "Pediatrics",
  "Physical Therapy",
  "Psychiatry",
  "Radiology",
] as const;

export const DIAGNOSIS_CODES = [
  "A09", "C50.919", "D50.9", "E11.9", "E78.5", "F32.9", "G40.909",
  "H25.9", "I10", "I25.10", "J02.9", "J20.9", "J45.909", "K21.9",
  "L20.9", "M17.9", "M54.5", "N18.9", "R05", "Z00.00",
] as const;

export const PROCEDURE_CODES = [
  "71045", "71046", "80053", "93000", "93010", "93040", "93306",
  "93307", "93308", "93458", "93571", "93572", "93600", "93610",
  "99203", "99204", "99213", "99214", "99283", "99284",
] as const;

export const ADMISSION_TYPES = [
  "Elective",
  "Emergency",
  "Newborn",
  "Trauma",
  "Urgent",
] as const;

export const DISCHARGE_TYPES = [
  "Against Medical Advice",
  "Deceased",
  "Home",
  "Rehab/Skilled Nursing",
  "Transfer to another facility",
] as const;

export const SERVICE_TYPES = [
  "Ambulance",
  "Emergency Room",
  "Inpatient",
  "Laboratory",
  "Outpatient",
  "Pharmacy",
] as const;

export const CLAIM_STATUSES = [
  "Pending",
  "Under Review",
  "Flagged",
  "Cleared",
  "Confirmed Fraud",
  "Rejected",
] as const;

export const DEFAULT_CLAIM_FORM_VALUES: ClaimFeatures = {
  Claim_Date: "2025-03-15",
  Service_Date: "2025-03-10",
  Policy_Expiration_Date: "2027-06-30",
  Claim_Amount: 485000,
  Patient_Age: 46,
  Number_of_Procedures: 4,
  Length_of_Stay_Days: 0,
  Deductible_Amount: 1850,
  CoPay_Amount: 420,
  Number_of_Previous_Claims_Patient: 0,
  Number_of_Previous_Claims_Provider: 8,
  Provider_Patient_Distance_Miles: 615,
  Patient_Gender: "Female",
  Patient_City: "Houston",
  Patient_State: "TX",
  Provider_Type: "Specialist Office",
  Provider_Specialty: "Cardiology",
  Provider_City: "Dallas",
  Provider_State: "TX",
  Diagnosis_Code: "J02.9",
  Procedure_Code: "99203",
  Admission_Type: "Elective",
  Discharge_Type: "Home",
  Service_Type: "Outpatient",
  Claim_Submitted_Late: false,
};
