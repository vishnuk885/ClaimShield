import React from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@/context/ThemeContext";
import { SignInPage } from "@/pages/auth/SignInPage";
import { SignUpPage } from "@/pages/auth/SignUpPage";
import { FraudPredictionPage } from "@/pages/predictions/FraudPredictionPage";
import { apiClient } from "@/services/api";

const mockLogin = vi.fn();
const mockSignup = vi.fn();

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "u1", full_name: "Test User", email: "test@claimshield.org", role: "CLAIMS_OFFICER", is_active: true, created_at: "", updated_at: "" },
    isLoading: false,
    isAuthenticated: true,
    login: mockLogin,
    signup: mockSignup,
    logout: vi.fn(),
    refreshProfile: vi.fn(),
  }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

function renderWithProviders(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <ThemeProvider>
      <QueryClientProvider client={qc}>
        <MemoryRouter>{ui}</MemoryRouter>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

describe("ClaimShield Frontend Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders Sign In form and validates empty submission", async () => {
    renderWithProviders(<SignInPage />);
    expect(screen.getByText(/Sign in to ClaimShield/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Sign In/i }));
    await waitFor(() => {
      expect(screen.getByText(/Enter a valid work email address/i)).toBeInTheDocument();
    });
  });

  it("renders Sign Up form and checks password confirmation mismatch", async () => {
    renderWithProviders(<SignUpPage />);
    fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: "Dr. Test" } });
    fireEvent.change(screen.getByLabelText(/Email Address/i), { target: { value: "dr@test.org" } });
    fireEvent.change(screen.getByLabelText(/^Password$/i), { target: { value: "StrongPass1" } });
    fireEvent.change(screen.getByLabelText(/Confirm Password/i), { target: { value: "Mismatch1" } });
    fireEvent.click(screen.getByRole("button", { name: /Create Account/i }));
    await waitFor(() => {
      expect(screen.getByText(/Passwords do not match/i)).toBeInTheDocument();
    });
  });

  it("submits Fraud Prediction form to /predict and renders real API response", async () => {
    const spy = vi.spyOn(apiClient, "post").mockResolvedValueOnce({
      data: {
        prediction: 1,
        predicted_label: "Fraud Risk Flagged",
        fraud_probability: 0.7842,
        non_fraud_probability: 0.2158,
        risk_category: "High",
        model_version: "v1.0.0",
        selected_algorithm: "Stacking Ensemble",
        prediction_timestamp: "2026-12-01T12:00:00Z",
        explanation: [{ feature: "Provider_Type", value: "Specialist Office", impact: "+22.4% risk shift vs reference", direction: "increases_risk" }],
        recommended_action: "Queue for Fraud Analyst secondary review.",
        disclaimer: "Risk signal only, not proof of fraud.",
        dataset_notice: "Synthetic dataset",
      },
    });

    renderWithProviders(<FraudPredictionPage />);
    fireEvent.click(screen.getByRole("button", { name: /Run Fraud Risk Prediction/i }));

    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith("/predict", expect.any(Object));
      expect(screen.getByText(/78\.42%/i)).toBeInTheDocument();
      expect(screen.getByText(/High Risk/i)).toBeInTheDocument();
    });
  });
});
