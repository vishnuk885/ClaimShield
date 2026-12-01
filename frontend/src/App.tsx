import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { AppLayout } from "@/layouts/AppLayout";
import { ProtectedRoute } from "@/routes/ProtectedRoute";
import { LandingPage } from "@/pages/public/LandingPage";
import { SignInPage } from "@/pages/auth/SignInPage";
import { SignUpPage } from "@/pages/auth/SignUpPage";
import { DashboardPage } from "@/pages/dashboard/DashboardPage";
import { ClaimsListPage } from "@/pages/claims/ClaimsListPage";
import { NewClaimPage } from "@/pages/claims/NewClaimPage";
import { ClaimDetailsPage } from "@/pages/claims/ClaimDetailsPage";
import { FraudPredictionPage } from "@/pages/predictions/FraudPredictionPage";
import { PredictionHistoryPage } from "@/pages/predictions/PredictionHistoryPage";
import { InvestigationsPage } from "@/pages/investigations/InvestigationsPage";
import { InvestigationDetailsPage } from "@/pages/investigations/InvestigationDetailsPage";
import { AnalyticsPage } from "@/pages/analytics/AnalyticsPage";
import { ProviderAnalyticsPage } from "@/pages/analytics/ProviderAnalyticsPage";
import { ModelPerformancePage } from "@/pages/models/ModelPerformancePage";
import { ModelComparisonPage } from "@/pages/models/ModelComparisonPage";
import { ModelExplainabilityPage } from "@/pages/models/ModelExplainabilityPage";
import { ReportsPage } from "@/pages/reports/ReportsPage";
import { NotificationsPage } from "@/pages/notifications/NotificationsPage";
import { ProfilePage } from "@/pages/profile/ProfilePage";
import { AdminDashboardPage } from "@/pages/admin/AdminDashboardPage";
import { UserManagementPage } from "@/pages/admin/UserManagementPage";
import { AuditLogsPage } from "@/pages/admin/AuditLogsPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/signin" element={<SignInPage />} />
              <Route path="/signup" element={<SignUpPage />} />

              {/* Authenticated Routes */}
              <Route element={<ProtectedRoute />}>
                <Route element={<AppLayout />}>
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/claims" element={<ClaimsListPage />} />
                  <Route path="/claims/new" element={<NewClaimPage />} />
                  <Route path="/claims/:id" element={<ClaimDetailsPage />} />
                  <Route path="/predict" element={<FraudPredictionPage />} />
                  <Route path="/predictions/history" element={<PredictionHistoryPage />} />
                  <Route path="/investigations" element={<InvestigationsPage />} />
                  <Route path="/investigations/:id" element={<InvestigationDetailsPage />} />
                  <Route path="/analytics" element={<AnalyticsPage />} />
                  <Route path="/analytics/providers" element={<ProviderAnalyticsPage />} />
                  <Route path="/models/performance" element={<ModelPerformancePage />} />
                  <Route path="/models/comparison" element={<ModelComparisonPage />} />
                  <Route path="/models/explainability" element={<ModelExplainabilityPage />} />
                  <Route path="/reports" element={<ReportsPage />} />
                  <Route path="/notifications" element={<NotificationsPage />} />
                  <Route path="/profile" element={<ProfilePage />} />

                  <Route element={<ProtectedRoute allowedRoles={["ADMIN", "AUDITOR"]} />}>
                    <Route path="/admin/audit-logs" element={<AuditLogsPage />} />
                  </Route>
                  <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
                    <Route path="/admin" element={<AdminDashboardPage />} />
                    <Route path="/admin/users" element={<UserManagementPage />} />
                  </Route>
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
          <Toaster richColors position="top-right" />
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
