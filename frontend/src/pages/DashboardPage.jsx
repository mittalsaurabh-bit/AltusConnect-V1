import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { AuthModal } from "@/components/auth/AuthModal";

const REPORT_TABS = [
  { id: "overview", label: "Market Overview" },
  { id: "trade_data", label: "Global Trade Data" },
  { id: "buyers", label: "Buyers & Competitors" },
  { id: "compliance", label: "Compliance & Risks" },
  { id: "strategy", label: "Strategy & Opportunity" },
  { id: "altus_plan", label: "Altus Action Plan" },
];

export default function DashboardPage() {
  const { user, loading, isAuthenticated, logout } = useAuth();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [productName, setProductName] = useState("");
  const [reportData, setReportData] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [savedReports, setSavedReports] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyLoadingId, setHistoryLoadingId] = useState("");
  const [submittingLead, setSubmittingLead] = useState(false);
  const [leadForm, setLeadForm] = useState({
    name: "",
    designation: "",
    email: "",
    phone: "",
    company_name: "",
    website: "",
    message: "",
  });

  const report = reportData?.report;

  const updateLeadField = (key, value) => {
    setLeadForm((previous) => ({ ...previous, [key]: value }));
  };

  const loadSavedReports = async () => {
    if (!isAuthenticated) {
      setSavedReports([]);
      return;
    }

    setHistoryLoading(true);
    try {
      const response = await api.get("/reports");
      setSavedReports(response.data);
    } catch {
      toast.error("Unable to load saved report history");
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    if (!loading) {
      loadSavedReports();
    }
  }, [isAuthenticated, loading]);

  const handleGenerateReport = async (event) => {
    event.preventDefault();
    setGenerating(true);

    try {
      const response = await api.post("/reports/generate", { product_name: productName });
      setReportData(response.data);
      setActiveTab("overview");

      if (response.data.saved_to_history) {
        toast.success("Detailed report generated and saved to your history.");
        await loadSavedReports();
      } else {
        toast.success("Detailed report generated. Login to save reports.");
      }
    } catch (error) {
      toast.error(error?.response?.data?.detail || "Unable to generate report");
    } finally {
      setGenerating(false);
    }
  };

  const openSavedReport = async (reportId) => {
    setHistoryLoadingId(reportId);
    try {
      const response = await api.get(`/reports/${reportId}`);
      setReportData(response.data);
      setActiveTab("overview");
    } catch {
      toast.error("Unable to open the selected report");
    } finally {
      setHistoryLoadingId("");
    }
  };

  const handleSubmitLead = async (event) => {
    event.preventDefault();
    const leadProduct = reportData?.product_name || productName;
    if (!leadProduct?.trim()) {
      toast.error("Please enter the product name before submitting your inquiry.");
      return;
    }

    setSubmittingLead(true);
    try {
      await api.post("/leads", {
        ...leadForm,
        product_name: leadProduct,
      });
      toast.success("Inquiry received. Altus team will contact you shortly.");
      setLeadForm({
        name: "",
        designation: "",
        email: "",
        phone: "",
        company_name: "",
        website: "",
        message: "",
      });
    } catch (error) {
      toast.error(error?.response?.data?.detail || "Unable to submit inquiry");
    } finally {
      setSubmittingLead(false);
    }
  };

  const overviewCards = useMemo(
    () => [
      { title: "Product Overview", content: report?.product_overview },
      { title: "HS Code Classification", content: report?.hs_code_classification },
      { title: "Global Market Overview", content: report?.global_market_overview },
    ],
    [report],
  );

  return (
    <div className="trade-root min-h-screen" data-testid="dashboard-page">
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-md" data-testid="dashboard-top-menu">
        <div className="mx-auto flex w-full max-w-[1600px] items-center justify-between gap-4 px-4 py-4 md:px-6" data-testid="dashboard-top-menu-inner">
          <div data-testid="dashboard-branding">
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground" data-testid="dashboard-brand-label">Altus Exports</p>
            <h1 className="font-['Outfit'] text-2xl font-semibold" data-testid="dashboard-main-heading">Global Export Opportunity Dashboard</h1>
          </div>

          <div className="flex flex-wrap items-center gap-2" data-testid="dashboard-auth-actions">
            {isAuthenticated ? (
              <>
                <p className="rounded-md border border-border/70 px-3 py-2 text-sm" data-testid="dashboard-auth-user-email">{user?.email}</p>
                <Button type="button" variant="outline" onClick={logout} data-testid="dashboard-logout-button">
                  Logout
                </Button>
              </>
            ) : (
              <Button type="button" onClick={() => setShowAuthModal(true)} data-testid="dashboard-login-save-button">
                Login to Save Reports
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1600px] space-y-6 px-4 py-6 md:px-6" data-testid="dashboard-content-wrap">
        <Card className="glass-panel border-border/80" data-testid="generate-report-card">
          <CardHeader>
            <CardTitle className="font-['Outfit'] text-2xl" data-testid="generate-report-title">
              Generate a Detailed Global Export Opportunity Report
            </CardTitle>
            <p className="text-sm text-muted-foreground" data-testid="generate-report-description">
              Guest users can generate full reports instantly. Login is optional and only needed to save report history.
            </p>
          </CardHeader>
          <CardContent>
            <form className="flex flex-col gap-3 md:flex-row" onSubmit={handleGenerateReport} data-testid="generate-report-form">
              <Input
                value={productName}
                onChange={(event) => setProductName(event.target.value)}
                placeholder="Enter product name (e.g., Basmati Rice, Organic Honey, Cotton Yarn)"
                required
                className="h-12"
                data-testid="product-name-input"
              />
              <Button type="submit" disabled={generating} className="h-12 px-7" data-testid="generate-report-button">
                {generating ? "Generating detailed report..." : "Generate Detailed Report"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {isAuthenticated && (
          <Card className="glass-panel border-border/80" data-testid="saved-history-card">
            <CardHeader>
              <CardTitle className="font-['Outfit'] text-xl" data-testid="saved-history-title">Saved Report History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2" data-testid="saved-history-list-wrap">
              {historyLoading ? (
                <p className="text-sm text-muted-foreground" data-testid="saved-history-loading">Loading history...</p>
              ) : savedReports.length === 0 ? (
                <p className="text-sm text-muted-foreground" data-testid="saved-history-empty">No saved reports yet.</p>
              ) : (
                <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3" data-testid="saved-history-grid">
                  {savedReports.map((item, index) => (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => openSavedReport(item.id)}
                      className="rounded-lg border border-border/70 p-3 text-left transition-colors duration-200 hover:border-primary/70"
                      data-testid={`saved-history-item-${index}`}
                    >
                      <p className="font-medium" data-testid={`saved-history-item-name-${index}`}>{item.product_name}</p>
                      <p className="text-xs text-muted-foreground" data-testid={`saved-history-item-date-${index}`}>
                        {new Date(item.created_at).toLocaleString()}
                      </p>
                      {historyLoadingId === item.id && (
                        <p className="mt-1 text-xs text-primary" data-testid={`saved-history-item-loading-${index}`}>Opening...</p>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {reportData ? (
          <section className="space-y-4" data-testid="report-display-section">
            <div className="flex flex-wrap items-center justify-between gap-2" data-testid="report-meta-wrap">
              <div data-testid="report-meta-product-wrap">
                <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground" data-testid="report-meta-label">Current Report</p>
                <h2 className="font-['Outfit'] text-3xl" data-testid="report-meta-product-name">{reportData.product_name}</h2>
                <p className="text-sm text-muted-foreground" data-testid="report-meta-created-at">
                  Generated: {new Date(reportData.created_at).toLocaleString()}
                </p>
              </div>
              <Button variant="outline" type="button" onClick={() => toast.info("PDF download will be enabled next.")} data-testid="download-pdf-button">
                Download PDF
              </Button>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} data-testid="report-tabs-root">
              <TabsList className="flex h-auto w-full flex-nowrap justify-start gap-2 overflow-x-auto rounded-lg border border-border/70 bg-muted/40 p-2" data-testid="report-tabs-list">
                {REPORT_TABS.map((tab) => (
                  <TabsTrigger key={tab.id} value={tab.id} className="px-4 py-2" data-testid={`report-tab-trigger-${tab.id}`}>
                    {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>

              <TabsContent value="overview" className="mt-4" data-testid="report-tab-content-overview">
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3" data-testid="overview-cards-grid">
                  {overviewCards.map((item, index) => (
                    <Card key={item.title} className="glass-panel border-border/80" data-testid={`overview-card-${index}`}>
                      <CardHeader>
                        <CardTitle className="font-['Outfit'] text-xl" data-testid={`overview-card-title-${index}`}>{item.title}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground" data-testid={`overview-card-content-${index}`}>{item.content}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="trade_data" className="mt-4" data-testid="report-tab-content-trade-data">
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2" data-testid="trade-data-grid">
                  <Card className="glass-panel border-border/80" data-testid="trade-data-summary-card">
                    <CardHeader>
                      <CardTitle className="font-['Outfit'] text-xl" data-testid="trade-data-summary-title">Global Trade Data & Trends</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground" data-testid="trade-data-summary-content">{report.global_trade_data_trends}</p>
                    </CardContent>
                  </Card>

                  <Card className="glass-panel border-border/80" data-testid="top-importing-countries-card">
                    <CardHeader>
                      <CardTitle className="font-['Outfit'] text-xl" data-testid="top-importing-countries-title">Top Importing Countries</CardTitle>
                    </CardHeader>
                    <CardContent data-testid="top-importing-countries-list">
                      <p className="text-sm whitespace-pre-line text-muted-foreground" data-testid="top-importing-countries-content">
                        {report.top_importing_countries}
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="buyers" className="mt-4" data-testid="report-tab-content-buyers">
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2" data-testid="buyers-grid">
                  <Card className="glass-panel border-border/80" data-testid="major-buyers-card">
                    <CardHeader>
                      <CardTitle className="font-['Outfit'] text-xl" data-testid="major-buyers-title">Major Importing Companies / Buyers</CardTitle>
                    </CardHeader>
                    <CardContent data-testid="major-buyers-list">
                      <p className="text-sm whitespace-pre-line text-muted-foreground" data-testid="major-buyers-content">
                        {report.major_importing_companies_buyers}
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="glass-panel border-border/80" data-testid="key-exporters-card">
                    <CardHeader>
                      <CardTitle className="font-['Outfit'] text-xl" data-testid="key-exporters-title">Key Exporting Countries</CardTitle>
                    </CardHeader>
                    <CardContent data-testid="key-exporters-list">
                      <p className="text-sm whitespace-pre-line text-muted-foreground" data-testid="key-exporters-content">
                        {report.key_exporting_countries}
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="glass-panel border-border/80 lg:col-span-2" data-testid="pricing-insights-card">
                    <CardHeader>
                      <CardTitle className="font-['Outfit'] text-xl" data-testid="pricing-insights-title">Pricing Insights</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground" data-testid="pricing-insights-content">{report.pricing_insights}</p>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="compliance" className="mt-4" data-testid="report-tab-content-compliance">
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2" data-testid="compliance-grid">
                  <Card className="glass-panel border-border/80" data-testid="compliance-requirements-card">
                    <CardHeader>
                      <CardTitle className="font-['Outfit'] text-xl" data-testid="compliance-requirements-title">Regulatory & Compliance Requirements</CardTitle>
                    </CardHeader>
                    <CardContent data-testid="compliance-requirements-list">
                      <p className="text-sm whitespace-pre-line text-muted-foreground" data-testid="compliance-requirements-content">
                        {report.regulatory_compliance_requirements}
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="glass-panel border-border/80" data-testid="risks-card">
                    <CardHeader>
                      <CardTitle className="font-['Outfit'] text-xl" data-testid="risks-title">Challenges & Risks</CardTitle>
                    </CardHeader>
                    <CardContent data-testid="risks-list">
                      <p className="text-sm whitespace-pre-line text-muted-foreground" data-testid="risks-content">{report.challenges_risks}</p>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="strategy" className="mt-4" data-testid="report-tab-content-strategy">
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2" data-testid="strategy-grid">
                  <Card className="glass-panel border-border/80" data-testid="industries-driving-demand-card">
                    <CardHeader>
                      <CardTitle className="font-['Outfit'] text-xl" data-testid="industries-driving-demand-title">Industries Driving Demand</CardTitle>
                    </CardHeader>
                    <CardContent data-testid="industries-driving-demand-list">
                      <p className="text-sm whitespace-pre-line text-muted-foreground" data-testid="industries-driving-demand-content">
                        {report.industries_driving_demand}
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="glass-panel border-border/80" data-testid="market-entry-strategy-card">
                    <CardHeader>
                      <CardTitle className="font-['Outfit'] text-xl" data-testid="market-entry-strategy-title">Market Entry Strategy for Exporters</CardTitle>
                    </CardHeader>
                    <CardContent data-testid="market-entry-strategy-list">
                      <p className="text-sm whitespace-pre-line text-muted-foreground" data-testid="market-entry-strategy-content">
                        {report.market_entry_strategy_for_exporters}
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="glass-panel border-border/80 lg:col-span-2" data-testid="strategic-opportunity-card">
                    <CardHeader>
                      <CardTitle className="font-['Outfit'] text-xl" data-testid="strategic-opportunity-title">Strategic Export Opportunity Analysis</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground" data-testid="strategic-opportunity-content">
                        {report.strategic_export_opportunity_analysis}
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="altus_plan" className="mt-4" data-testid="report-tab-content-altus-plan">
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2" data-testid="altus-plan-grid">
                  <Card className="glass-panel border-border/80" data-testid="recommendations-card">
                    <CardHeader>
                      <CardTitle className="font-['Outfit'] text-xl" data-testid="recommendations-title">Recommendations for Exporters</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm whitespace-pre-line text-muted-foreground" data-testid="recommendations-content">
                        {report.recommendations_for_exporters}
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="glass-panel border-border/80" data-testid="altus-help-card">
                    <CardHeader>
                      <CardTitle className="font-['Outfit'] text-xl" data-testid="altus-help-title">
                        How Altus Exports Can Help You Access These Markets
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4" data-testid="altus-help-content">
                      <div className="rounded-lg border border-sky-400/40 bg-sky-500/10 p-3" data-testid="altus-contact-block">
                        <p className="text-sm whitespace-pre-line" data-testid="altus-contact-message">
                          {report.how_altus_exports_can_help_you_access_these_markets}
                        </p>
                        <p className="mt-2 text-sm" data-testid="altus-contact-email">Email: info@altusconnect.com</p>
                        <p className="text-sm" data-testid="altus-contact-phone-us">Phone (US): +1 646 762 5015</p>
                        <p className="text-sm" data-testid="altus-contact-phone-in">Phone (India): +91 99583 77053</p>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="glass-panel border-border/80 lg:col-span-2" data-testid="lead-form-card">
                    <CardHeader>
                      <CardTitle className="font-['Outfit'] text-xl" data-testid="lead-form-title">Get in Touch with Altus Exports</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <form className="grid grid-cols-1 gap-3 md:grid-cols-2" onSubmit={handleSubmitLead} data-testid="lead-form">
                        <div className="space-y-1" data-testid="lead-name-wrap">
                          <Label htmlFor="lead-name" data-testid="lead-name-label">Name</Label>
                          <Input id="lead-name" value={leadForm.name} onChange={(event) => updateLeadField("name", event.target.value)} required data-testid="lead-name-input" />
                        </div>
                        <div className="space-y-1" data-testid="lead-designation-wrap">
                          <Label htmlFor="lead-designation" data-testid="lead-designation-label">Designation</Label>
                          <Input id="lead-designation" value={leadForm.designation} onChange={(event) => updateLeadField("designation", event.target.value)} required data-testid="lead-designation-input" />
                        </div>
                        <div className="space-y-1" data-testid="lead-email-wrap">
                          <Label htmlFor="lead-email" data-testid="lead-email-label">Email</Label>
                          <Input id="lead-email" type="email" value={leadForm.email} onChange={(event) => updateLeadField("email", event.target.value)} required data-testid="lead-email-input" />
                        </div>
                        <div className="space-y-1" data-testid="lead-phone-wrap">
                          <Label htmlFor="lead-phone" data-testid="lead-phone-label">Phone</Label>
                          <Input id="lead-phone" value={leadForm.phone} onChange={(event) => updateLeadField("phone", event.target.value)} required data-testid="lead-phone-input" />
                        </div>
                        <div className="space-y-1" data-testid="lead-company-wrap">
                          <Label htmlFor="lead-company" data-testid="lead-company-label">Company Name</Label>
                          <Input id="lead-company" value={leadForm.company_name} onChange={(event) => updateLeadField("company_name", event.target.value)} required data-testid="lead-company-input" />
                        </div>
                        <div className="space-y-1" data-testid="lead-website-wrap">
                          <Label htmlFor="lead-website" data-testid="lead-website-label">Website</Label>
                          <Input id="lead-website" value={leadForm.website} onChange={(event) => updateLeadField("website", event.target.value)} required data-testid="lead-website-input" />
                        </div>
                        <div className="space-y-1 md:col-span-2" data-testid="lead-message-wrap">
                          <Label htmlFor="lead-message" data-testid="lead-message-label">Message</Label>
                          <Textarea
                            id="lead-message"
                            rows={5}
                            value={leadForm.message}
                            onChange={(event) => updateLeadField("message", event.target.value)}
                            placeholder="Tell us your target markets, quantity, and timeline so our team can support your export launch."
                            required
                            data-testid="lead-message-input"
                          />
                        </div>
                        <div className="md:col-span-2" data-testid="lead-submit-wrap">
                          <Button type="submit" disabled={submittingLead} className="w-full" data-testid="lead-submit-button">
                            {submittingLead ? "Submitting inquiry..." : "Submit Inquiry to Altus Exports"}
                          </Button>
                        </div>
                      </form>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
          </section>
        ) : (
          <section className="space-y-4" data-testid="report-empty-state-wrap">
            <Card className="glass-panel border-border/80" data-testid="report-empty-state-card">
              <CardContent className="p-6 text-sm text-muted-foreground" data-testid="report-empty-state-message">
                Enter a product name and generate your detailed export opportunity report.
              </CardContent>
            </Card>

            <Card className="glass-panel border-border/80" data-testid="pre-report-contact-card">
              <CardHeader>
                <CardTitle className="font-['Outfit'] text-xl" data-testid="pre-report-contact-title">Contact Altus Exports</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4" data-testid="pre-report-contact-content">
                <div className="rounded-lg border border-sky-400/40 bg-sky-500/10 p-3" data-testid="pre-report-contact-details">
                  <p className="text-sm" data-testid="pre-report-contact-email">Email: info@altusconnect.com</p>
                  <p className="text-sm" data-testid="pre-report-contact-phone-us">Phone (US): +1 646 762 5015</p>
                  <p className="text-sm" data-testid="pre-report-contact-phone-in">Phone (India): +91 99583 77053</p>
                </div>

                <form className="grid grid-cols-1 gap-3 md:grid-cols-2" onSubmit={handleSubmitLead} data-testid="pre-report-lead-form">
                  <div className="space-y-1" data-testid="pre-lead-name-wrap">
                    <Label htmlFor="pre-lead-name" data-testid="pre-lead-name-label">Name</Label>
                    <Input id="pre-lead-name" value={leadForm.name} onChange={(event) => updateLeadField("name", event.target.value)} required data-testid="pre-lead-name-input" />
                  </div>
                  <div className="space-y-1" data-testid="pre-lead-designation-wrap">
                    <Label htmlFor="pre-lead-designation" data-testid="pre-lead-designation-label">Designation</Label>
                    <Input id="pre-lead-designation" value={leadForm.designation} onChange={(event) => updateLeadField("designation", event.target.value)} required data-testid="pre-lead-designation-input" />
                  </div>
                  <div className="space-y-1" data-testid="pre-lead-email-wrap">
                    <Label htmlFor="pre-lead-email" data-testid="pre-lead-email-label">Email</Label>
                    <Input id="pre-lead-email" type="email" value={leadForm.email} onChange={(event) => updateLeadField("email", event.target.value)} required data-testid="pre-lead-email-input" />
                  </div>
                  <div className="space-y-1" data-testid="pre-lead-phone-wrap">
                    <Label htmlFor="pre-lead-phone" data-testid="pre-lead-phone-label">Phone</Label>
                    <Input id="pre-lead-phone" value={leadForm.phone} onChange={(event) => updateLeadField("phone", event.target.value)} required data-testid="pre-lead-phone-input" />
                  </div>
                  <div className="space-y-1" data-testid="pre-lead-company-wrap">
                    <Label htmlFor="pre-lead-company" data-testid="pre-lead-company-label">Company Name</Label>
                    <Input id="pre-lead-company" value={leadForm.company_name} onChange={(event) => updateLeadField("company_name", event.target.value)} required data-testid="pre-lead-company-input" />
                  </div>
                  <div className="space-y-1" data-testid="pre-lead-website-wrap">
                    <Label htmlFor="pre-lead-website" data-testid="pre-lead-website-label">Website</Label>
                    <Input id="pre-lead-website" value={leadForm.website} onChange={(event) => updateLeadField("website", event.target.value)} required data-testid="pre-lead-website-input" />
                  </div>
                  <div className="space-y-1 md:col-span-2" data-testid="pre-lead-message-wrap">
                    <Label htmlFor="pre-lead-message" data-testid="pre-lead-message-label">Message</Label>
                    <Textarea
                      id="pre-lead-message"
                      rows={4}
                      value={leadForm.message}
                      onChange={(event) => updateLeadField("message", event.target.value)}
                      placeholder="Share your target markets and quantity plan."
                      required
                      data-testid="pre-lead-message-input"
                    />
                  </div>
                  <div className="md:col-span-2" data-testid="pre-lead-submit-wrap">
                    <Button type="submit" disabled={submittingLead} className="w-full" data-testid="pre-lead-submit-button">
                      {submittingLead ? "Submitting inquiry..." : "Submit Inquiry to Altus Exports"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </section>
        )}
      </main>

      <AuthModal
        open={showAuthModal}
        onOpenChange={setShowAuthModal}
        onSuccess={() => {
          loadSavedReports();
        }}
      />
    </div>
  );
}
