import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { InsightCards } from "@/components/dashboard/InsightCards";

export default function DashboardPage() {
  const [productName, setProductName] = useState("");
  const [reports, setReports] = useState([]);
  const [selectedReport, setSelectedReport] = useState(null);
  const [loadingReports, setLoadingReports] = useState(true);
  const [generating, setGenerating] = useState(false);

  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const loadReports = async () => {
    setLoadingReports(true);
    try {
      const listResponse = await api.get("/reports");
      setReports(listResponse.data);
      if (listResponse.data.length > 0) {
        const detailResponse = await api.get(`/reports/${listResponse.data[0].id}`);
        setSelectedReport(detailResponse.data);
      }
    } catch {
      toast.error("Unable to load saved reports");
    } finally {
      setLoadingReports(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const openReport = async (reportId) => {
    try {
      const detailResponse = await api.get(`/reports/${reportId}`);
      setSelectedReport(detailResponse.data);
    } catch {
      toast.error("Unable to open selected report");
    }
  };

  const generateReport = async (event) => {
    event.preventDefault();
    setGenerating(true);

    try {
      const response = await api.post("/reports/generate", { product_name: productName });
      setSelectedReport(response.data);
      setReports((previous) => [
        {
          id: response.data.id,
          product_name: response.data.product_name,
          created_at: response.data.created_at,
        },
        ...previous,
      ]);
      setProductName("");
      toast.success("New export report generated");
    } catch (error) {
      toast.error(error?.response?.data?.detail || "Report generation failed");
    } finally {
      setGenerating(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/auth");
  };

  return (
    <div className="trade-root p-4" data-testid="dashboard-page">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 md:flex-row" data-testid="dashboard-layout">
        <AppSidebar user={user} onLogout={handleLogout} />

        <main className="w-full space-y-4" data-testid="dashboard-main-content">
          <Card className="glass-panel border-border/80" data-testid="generate-report-card">
            <CardHeader>
              <CardTitle className="font-['Outfit'] text-2xl" data-testid="dashboard-title">AI Export Dashboard</CardTitle>
              <p className="text-sm text-muted-foreground" data-testid="dashboard-subtitle">
                Enter one product name to generate market demand, countries, compliance docs, pricing range, and risks.
              </p>
            </CardHeader>
            <CardContent>
              <form className="flex flex-col gap-3 md:flex-row" onSubmit={generateReport} data-testid="generate-report-form">
                <Input
                  value={productName}
                  onChange={(event) => setProductName(event.target.value)}
                  required
                  placeholder="Example: Organic Honey"
                  className="h-11"
                  data-testid="product-name-input"
                />
                <Button type="submit" disabled={generating} className="h-11 px-6" data-testid="generate-report-button">
                  {generating ? "Generating report..." : "Generate Report"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3" data-testid="dashboard-content-grid">
            <section className="lg:col-span-2" data-testid="insights-panel">
              {selectedReport ? (
                <div className="space-y-4" data-testid="selected-report-panel">
                  <div className="glass-panel rounded-xl border border-border/70 p-4" data-testid="selected-report-meta">
                    <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground" data-testid="selected-report-label">Active Report</p>
                    <h2 className="mt-1 font-['Outfit'] text-3xl" data-testid="selected-report-product-name">{selectedReport.product_name}</h2>
                    <p className="text-sm text-muted-foreground" data-testid="selected-report-created-at">
                      Created: {new Date(selectedReport.created_at).toLocaleString()}
                    </p>
                    <Link to={`/reports/${selectedReport.id}`} className="text-sm text-primary underline" data-testid="selected-report-detail-link">
                      Open full report page
                    </Link>
                  </div>
                  <InsightCards report={selectedReport} />
                </div>
              ) : (
                <Card className="glass-panel border-border/80" data-testid="empty-report-state">
                  <CardContent className="p-6 text-sm text-muted-foreground" data-testid="empty-report-message">
                    Generate your first report to populate the dashboard widgets.
                  </CardContent>
                </Card>
              )}
            </section>

            <section data-testid="saved-reports-panel">
              <Card className="glass-panel border-border/80" data-testid="saved-reports-card">
                <CardHeader>
                  <CardTitle className="font-['Outfit'] text-xl" data-testid="saved-reports-title">Saved Reports</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2" data-testid="saved-reports-list">
                  {loadingReports ? (
                    <p className="text-sm text-muted-foreground" data-testid="saved-reports-loading">Loading reports...</p>
                  ) : reports.length === 0 ? (
                    <p className="text-sm text-muted-foreground" data-testid="saved-reports-empty">No reports saved yet.</p>
                  ) : (
                    reports.map((item, index) => (
                      <button
                        type="button"
                        key={item.id}
                        className="w-full rounded-md border border-border/70 px-3 py-2 text-left transition-colors duration-200 hover:border-primary/60"
                        onClick={() => openReport(item.id)}
                        data-testid={`saved-report-item-${index}`}
                      >
                        <p className="font-medium" data-testid={`saved-report-name-${index}`}>{item.product_name}</p>
                        <p className="text-xs text-muted-foreground" data-testid={`saved-report-date-${index}`}>
                          {new Date(item.created_at).toLocaleString()}
                        </p>
                      </button>
                    ))
                  )}
                </CardContent>
              </Card>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
