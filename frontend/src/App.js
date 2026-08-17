import "@/App.css";
import { ThemeProvider } from "next-themes";
import { BrowserRouter, HashRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/context/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import LandingPage from "@/pages/LandingPage";
import AuthPage from "@/pages/AuthPage";
import OnboardingPage from "@/pages/OnboardingPage";
import DashboardPage from "@/pages/DashboardPage";
import ExportStrategyDashboard from "@/pages/ExportStrategyDashboard";

const useHashRouter = process.env.REACT_APP_HASH_ROUTER === "true";
const proposalOnly = process.env.REACT_APP_PROPOSAL_ONLY === "true";
const routerBasename = (process.env.PUBLIC_URL || "").replace(/\/$/, "");
const AppRouter = useHashRouter ? HashRouter : BrowserRouter;

function isExportProposalPath(pathname = "") {
  return pathname === "/export-proposal" || pathname.startsWith("/export-proposal/");
}

function UnknownRoute() {
  const location = useLocation();
  if (proposalOnly || isExportProposalPath(location.pathname)) {
    return <ExportStrategyDashboard standalone />;
  }
  return <Navigate to="/" replace />;
}

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <AuthProvider>
        <AppRouter basename={useHashRouter ? undefined : routerBasename || undefined}>
          <Routes>
            {proposalOnly ? (
              <>
                <Route path="/" element={<ExportStrategyDashboard standalone />} />
                <Route path="/export-strategy" element={<ExportStrategyDashboard standalone />} />
                <Route path="/export-proposal" element={<ExportStrategyDashboard standalone />} />
                <Route path="/export-proposal/*" element={<ExportStrategyDashboard standalone />} />
                <Route path="*" element={<UnknownRoute />} />
              </>
            ) : (
              <>
                <Route path="/" element={<LandingPage />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/export-strategy" element={<ExportStrategyDashboard />} />
                <Route path="/export-proposal/carpets" element={<ExportStrategyDashboard standalone />} />
                <Route path="/export-proposal/carpets/*" element={<ExportStrategyDashboard standalone />} />
                <Route path="/export-proposal" element={<Navigate to="/export-proposal/carpets" replace />} />
                <Route path="/export-proposal/*" element={<Navigate to="/export-proposal/carpets" replace />} />
                <Route
                  path="/onboarding"
                  element={
                    <ProtectedRoute>
                      <OnboardingPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<UnknownRoute />} />
              </>
            )}
          </Routes>
          <Toaster position="top-right" />
        </AppRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
