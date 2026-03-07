import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Bar,
  BarChart,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download, Loader2, Check, X, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { AuthModal } from "@/components/auth/AuthModal";
import { generateExportReportPDF } from "@/utils/generatePDF";

// Restructured sidebar sections - Simplified
const SIDEBAR_SECTIONS = [
  { id: "executive_summary", label: "Executive Summary", category: null },
  { id: "product_overview", label: "Product Overview", category: null },
  { id: "global_demand_intelligence", label: "Global Demand Intelligence", category: null },
  { id: "competitive_landscape", label: "Competitive Landscape", category: null },
  { id: "export_readiness", label: "Export Readiness", category: "header" },
  { id: "certifications_required", label: "Certifications Required", category: "export_readiness" },
  { id: "compliance_requirements", label: "Compliance Requirements", category: "export_readiness" },
  { id: "export_documentation", label: "Export Documentation", category: "export_readiness" },
  { id: "packaging_labelling", label: "Packaging & Labelling", category: "export_readiness" },
  { id: "testing_quality", label: "Testing & Quality", category: "export_readiness" },
  { id: "barriers_for_exporters", label: "Barriers for Exporters", category: "export_readiness" },
  { id: "readiness_checklist", label: "Readiness Checklist", category: "export_readiness" },
  { id: "trade_development", label: "Trade Development Resources", category: "header" },
  { id: "major_trade_shows", label: "Major Trade Shows", category: "trade_development" },
  { id: "industry_associations", label: "Industry Associations", category: "trade_development" },
  { id: "government_export_schemes", label: "Government Export Schemes", category: "trade_development" },
  { id: "export_promotion_councils", label: "Export Promotion Councils", category: "trade_development" },
  { id: "embassy_trade_offices", label: "Embassy Trade Offices", category: "trade_development" },
  { id: "market_entry_strategy", label: "Market Entry Strategy", category: "header" },
  { id: "best_entry_markets", label: "Best Entry Markets", category: "market_entry" },
  { id: "recommended_target_countries", label: "Target Countries", category: "market_entry" },
  { id: "distribution_channels", label: "Distribution Channels", category: "market_entry" },
  { id: "local_partner_opportunities", label: "Local Partners", category: "market_entry" },
  { id: "trade_routes_logistics", label: "Trade Routes & Logistics", category: "market_entry" },
  { id: "altus_connect_help", label: "How Altus Connect Helps", category: "header" },
  { id: "market_opportunity_identification", label: "Market Opportunity", category: "altus_help" },
  { id: "buyer_identification", label: "Buyer Identification", category: "altus_help" },
  { id: "targeted_buyer_outreach", label: "Targeted Outreach", category: "altus_help" },
  { id: "inquiry_lead_generation", label: "Inquiry & Leads", category: "altus_help" },
  { id: "buyer_introductions", label: "Buyer Introductions", category: "altus_help" },
  { id: "export_growth_support", label: "Export Growth Support", category: "altus_help" },
];

const PIE_COLORS = ["#2563eb", "#38bdf8", "#14b8a6", "#f59e0b", "#f97316"];
const SEASONAL_COLORS = { "Low": "#e2e8f0", "Medium": "#93c5fd", "High": "#3b82f6", "Peak": "#1d4ed8" };
const OPPORTUNITY_COLORS = { "High Opportunity": "#22c55e", "Medium Opportunity": "#f59e0b", "Low Opportunity": "#94a3b8", "Saturated": "#ef4444" };
const PRICE_TIER_COLORS = { "Premium": "#8b5cf6", "Competitive": "#3b82f6", "Budget": "#22c55e" };

const formatBillions = (value) => `$${value.toFixed(1)}B`;

const SectionCard = ({ id, title, children, activeSection }) => {
  if (activeSection !== id) {
    return null;
  }

  return (
    <Card id={id} className="bg-white shadow-sm border border-slate-200" data-testid={`section-card-${id}`}>
      <CardHeader>
        <CardTitle className="text-2xl font-semibold text-slate-900" data-testid={`section-title-${id}`}>{title}</CardTitle>
      </CardHeader>
      <CardContent data-testid={`section-content-${id}`}>{children}</CardContent>
    </Card>
  );
};

export default function DashboardPage() {
  const { user, loading, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryProduct = searchParams.get("product")?.trim() || "";
  const lastAutoGeneratedRef = useRef("");

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [reportData, setReportData] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [savedReports, setSavedReports] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [activeSection, setActiveSection] = useState("executive_summary");
  const [sidebarProductInput, setSidebarProductInput] = useState("");

  // Progressive generation state
  const [sessionId, setSessionId] = useState(null);
  const [sectionStatuses, setSectionStatuses] = useState({});
  const [progressiveData, setProgressiveData] = useState({});
  const [currentGeneratingSection, setCurrentGeneratingSection] = useState(null);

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
  const productLabel = generating ? queryProduct : (reportData?.product_name || queryProduct || "the product");

  // Section order for progressive generation
  const SECTION_ORDER = [
    { id: "product_basics", name: "Product Overview", displayId: "product_overview" },
    { id: "trade_data", name: "Trade Intelligence", displayId: "trade_data" },
    { id: "market_analysis", name: "Market Analysis", displayId: "market_analysis" },
    { id: "demand_intelligence", name: "Global Demand Intelligence", displayId: "global_demand_intelligence" },
    { id: "competitive_landscape", name: "Competitive Landscape", displayId: "competitive_landscape" },
    { id: "export_opportunities", name: "Export Opportunities", displayId: "export_opportunities" },
    { id: "certifications", name: "Certifications & Compliance", displayId: "certifications_required" },
    { id: "trade_shows", name: "Key Trade Shows", displayId: "key_trade_shows" },
  ];

  const executivePoints = [
    `Prioritize the top two destination markets by overall opportunity score for ${productLabel}.`,
    "Qualify one anchor importer in each target market before scaling shipment volumes.",
    "Lead with compliance-ready documentation and traceability to reduce buyer onboarding friction.",
    "Use pilot shipment strategy to validate quality fit and conversion speed.",
    "Segment buyers by channel: distributor, private label, and industrial processor.",
    "Price using market-band strategy: entry, benchmark, and premium tiers.",
    "Align packaging and labeling to market-specific retail and customs standards.",
    "Use trade shows and digital outreach in parallel for faster pipeline build.",
    "Negotiate frequency-based contracts to improve reorder predictability and cash flow.",
    "Track demand/competition/logistics score monthly and rebalance country priorities.",
  ];

  const topProducingNations = [
    "India",
    "China",
    "United States",
    "Brazil",
    "Indonesia",
    "Vietnam",
    "Thailand",
    "Turkey",
    "Mexico",
    "Germany",
  ];

  const marketValueEstimate = report
    ? (report.top_importing_countries.reduce((sum, row) => sum + row.import_value_usd_billion, 0) * 2.2).toFixed(1)
    : "0.0";

  const total_import = report ? report.top_importing_countries.reduce((sum, row) => sum + row.import_value_usd_billion, 0).toFixed(2) : "0.00";
  const total_export = report ? report.top_exporting_countries.reduce((sum, row) => sum + row.export_value_usd_billion, 0).toFixed(2) : "0.00";
  const avg_price = report?.pricing_analysis_estimated_export_prices?.avg_price_usd_per_ton || 0;

  const executiveIntro = report?.executive_summary
    ? report.executive_summary.split(". ").slice(0, 2).join(". ")
    : "";

  const productOverviewIntro = report?.product_overview
    ? report.product_overview.split(". ").slice(0, 1).join(". ")
    : "";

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

  const generateReportForProduct = async (targetProduct) => {
    if (!targetProduct) return;
    setGenerating(true);
    setProgressiveData({});
    setSectionStatuses({});
    setSessionId(null);
    
    // Local storage for section data (since state updates are async)
    const collectedData = {};
    
    try {
      // Step 1: Start a new session
      const sessionResponse = await api.post("/reports/start-session", { product_name: targetProduct });
      const newSessionId = sessionResponse.data.session_id;
      setSessionId(newSessionId);
      
      // Initialize section statuses
      const initialStatuses = {};
      SECTION_ORDER.forEach(sec => {
        initialStatuses[sec.id] = { status: "pending", name: sec.name };
      });
      setSectionStatuses(initialStatuses);
      
      // Step 2: Generate sections one by one
      for (const section of SECTION_ORDER) {
        setCurrentGeneratingSection(section.id);
        setSectionStatuses(prev => ({
          ...prev,
          [section.id]: { ...prev[section.id], status: "generating" }
        }));
        
        try {
          const sectionResponse = await api.post("/reports/generate-section", {
            session_id: newSessionId,
            section_id: section.id
          });
          
          // Update status to completed with green checkmark
          setSectionStatuses(prev => ({
            ...prev,
            [section.id]: { ...prev[section.id], status: "completed" }
          }));
          
          // Store the section data locally AND in state
          collectedData[section.id] = sectionResponse.data.data;
          setProgressiveData(prev => ({
            ...prev,
            [section.id]: sectionResponse.data.data
          }));
          
          toast.success(`✓ ${section.name} completed`);
          
        } catch (sectionError) {
          console.error(`Section ${section.id} failed:`, sectionError);
          setSectionStatuses(prev => ({
            ...prev,
            [section.id]: { 
              ...prev[section.id], 
              status: "failed",
              error: sectionError?.response?.data?.error || "Failed to generate"
            }
          }));
          // Continue with next section even if one fails
        }
      }
      
      // Step 3: Build full report from collected data (not state)
      const fullReportData = buildFullReportFromSections(targetProduct, collectedData);
      setReportData({
        id: newSessionId,
        product_name: targetProduct,
        report: fullReportData,
        created_at: new Date().toISOString(),
        saved_to_history: false
      });
      
      setActiveSection("executive_summary");
      toast.success("Report generation complete!");
      
    } catch (error) {
      toast.error(error?.response?.data?.detail || "Unable to start report generation");
    } finally {
      setGenerating(false);
      setCurrentGeneratingSection(null);
    }
  };

  // Build full report structure from progressive section data
  const buildFullReportFromSections = (productName, data = {}) => {
    const basics = data.product_basics || {};
    const trade = data.trade_data || {};
    const market = data.market_analysis || {};
    const demand = data.demand_intelligence || {};
    const competitive = data.competitive_landscape || {};
    const opportunities = data.export_opportunities || {};
    const certs = data.certifications || {};
    const shows = data.trade_shows || {};
    
    return {
      executive_summary: basics.executive_summary || `${productName} presents significant global export potential.`,
      product_overview: basics.product_description || `${productName} is a globally traded commodity.`,
      product_overview_data: {
        hs_code_primary: basics.hs_code_primary || "000000",
        hs_code_alternate: [],
        hs_code_hierarchy: basics.hs_code_hierarchy || [],
        product_description: basics.product_description || "",
        chemical_formula: basics.chemical_formula,
        physical_form: basics.physical_form || "Solid",
        color: basics.color || "Natural",
        source: basics.source || "Agricultural",
        variants: basics.variants || [],
        global_market_size: {
          market_value_billion: trade.global_market_value_billion || 10,
          cagr_percent: trade.market_cagr_percent || 5,
          forecast_2030_billion: (trade.global_market_value_billion || 10) * 1.3,
          market_trend: demand.import_trend_10_years?.slice(0, 5) || [],
        },
        global_trade_volume: {
          global_export_value_billion: trade.total_export_value || 10,
          global_import_value_billion: trade.total_import_value || 10,
          average_price_per_ton: trade.avg_price_per_ton || 1500,
          trade_growth_rate: trade.market_cagr_percent || 5,
        },
        top_producing_countries: trade.top_exporting_countries?.map(c => ({
          country: c.country,
          production_share: c.share_percent
        })) || [],
        export_standards: [
          { market: "USA", standard: "FDA Compliance", authority: "US FDA" },
          { market: "EU", standard: "CE / REACH", authority: "European Commission" },
          { market: "Global", standard: "ISO 9001", authority: "ISO" },
        ],
        export_opportunity_score: Math.round(demand.demand_score || 8),
        demand_level: "High",
        market_growth: "Growing",
        competition_level: competitive.competition_level || "Medium",
        entry_barriers: "Low-Medium",
      },
      global_demand_intelligence: {
        global_import_value_billion: demand.global_import_value_billion || trade.total_import_value || 10,
        global_import_volume_million_tons: demand.global_import_volume_million_tons || 50,
        average_import_price_per_ton: demand.average_import_price_per_ton || trade.avg_price_per_ton || 1500,
        importing_countries_count: demand.importing_countries_count || 150,
        import_growth_5_year_percent: demand.import_growth_5_year_percent || 25,
        import_cagr_percent: demand.import_cagr_percent || trade.market_cagr_percent || 5,
        import_trend_10_years: demand.import_trend_10_years || [],
        fastest_growing_markets: demand.fastest_growing_markets || [],
        seasonal_demand: demand.seasonal_demand || [],
        import_dependency: demand.import_dependency || [],
        demand_score_global: 4,
        demand_score_growth: 3,
        demand_score_dependency: 4,
        demand_score_stability: 3,
        overall_demand_score: demand.demand_score || 8,
      },
      competitive_landscape: {
        global_export_value_billion: competitive.global_export_value_billion || trade.total_export_value || 10,
        exporting_countries_count: competitive.exporting_countries_count || 100,
        top_exporter: competitive.top_exporter || trade.top_exporting_countries?.[0]?.country || "Unknown",
        top_5_exporters_share: competitive.supply_concentration_top3 ? competitive.supply_concentration_top3 + 15 : 75,
        export_trend_10_years: competitive.export_trend_10_years || [],
        market_share_distribution: competitive.market_share_distribution || [],
        buyer_supplier_gaps: competitive.supply_gaps?.map(g => ({
          country: g.country,
          import_demand_million: g.demand_million,
          domestic_supply: "Low",
          supply_gap: g.gap,
          opportunity_score: g.score
        })) || [],
        price_competitiveness: competitive.price_competitiveness?.map(p => ({
          country: p.country,
          avg_export_price_per_ton: p.avg_price,
          price_tier: p.tier
        })) || [],
        competitive_positioning: [],
        supply_concentration_top3: competitive.supply_concentration_top3 || 60,
        supply_concentration_top5: (competitive.supply_concentration_top3 || 60) + 15,
        supply_concentration_top10: (competitive.supply_concentration_top3 || 60) + 25,
        competition_score_exporters: "High",
        competition_score_concentration: competitive.competition_level || "Medium",
        competition_score_price: "Medium",
        overall_competition_score: competitive.competition_score || 7,
        competition_level: competitive.competition_level || "Medium",
      },
      major_applications: shows.applications?.map(a => ({
        application_end_use_industry: a.industry,
        how_the_product_is_used: a.use,
        required_properties: "Quality, Consistency",
        typical_buyer_type: a.buyers,
        key_markets: "USA, EU, UAE"
      })) || [],
      global_market_size: `The global ${productName} market is valued at $${trade.global_market_value_billion || 10}B.`,
      import_trends_last_5_years: demand.import_trend_10_years?.slice(-5) || [],
      top_importing_countries: trade.top_importing_countries || [],
      buyer_industries: trade.buyer_industries || [],
      top_exporting_countries: trade.top_exporting_countries || [],
      pricing_analysis_estimated_export_prices: {
        min_price_usd_per_ton: trade.min_price_per_ton || 1000,
        max_price_usd_per_ton: trade.max_price_per_ton || 2000,
        avg_price_usd_per_ton: trade.avg_price_per_ton || 1500,
        notes: `${productName} pricing varies by grade and destination.`
      },
      export_opportunities: opportunities.opportunities?.map(o => ({
        target_country: o.country,
        opportunity: "Strong import demand with growth potential.",
        buyer_segments: o.buyer_segments,
        import_dependency: "High",
        typical_order_size: o.order_size,
        frequency: "Monthly",
        demand_score: o.demand_score,
        competition_score: o.competition_score,
        logistics_score: o.logistics_score,
        overall_score: o.overall_score,
        market_entry_tip: o.tip
      })) || [],
      country_ranking: opportunities.country_ranking?.map(r => ({
        rank: r.rank,
        country: r.country,
        score: r.score,
        key_industries: r.industries,
        why_attractive: "Strong demand and buyer ecosystem."
      })) || [],
      scoring_methodology_explanation: opportunities.methodology || "Demand (50%) + Competition (30%) + Logistics (20%)",
      barriers_for_manufacturers: certs.barriers || `${productName} exporters face compliance challenges.`,
      certifications_required: certs.certifications?.map(c => ({
        certification: c.name,
        required_in: c.markets,
        industry: `${productName} Industry`,
        why_required: c.reason,
        how_to_obtain: "Third-party certification"
      })) || [],
      key_trade_shows: shows.trade_shows?.map(s => ({
        trade_show: s.name,
        industry: `${productName} Trade`,
        location: s.location,
        month: s.month,
        organizer: "Industry Association",
        website: "https://example.com",
        importance: `Key event for ${productName} buyers.`
      })) || [],
      indian_government_and_institutional_support: certs.govt_support || "Export schemes and ECGC available.",
      export_readiness_requirements: certs.export_readiness || "Production, certifications, packaging.",
      role_of_altus_exports: shows.altus_role || `Altus Connect helps ${productName} exporters.`,
      buyer_conversion_strategy: shows.conversion_strategy || "Quality certifications and pilot shipments.",
    };
  };

  useEffect(() => {
    if (!queryProduct || lastAutoGeneratedRef.current === queryProduct) return;
    lastAutoGeneratedRef.current = queryProduct;
    generateReportForProduct(queryProduct);
  }, [queryProduct]);

  const openSavedReport = async (reportId) => {
    try {
      const response = await api.get(`/reports/${reportId}`);
      setReportData(response.data);
      setActiveSection("executive_summary");
    } catch {
      toast.error("Unable to open selected report");
    }
  };

  const handleSectionSelect = (sectionId) => {
    setActiveSection(sectionId);
  };

  const handleSubmitLead = async (event) => {
    event.preventDefault();
    const leadProduct = reportData?.product_name || queryProduct;
    if (!leadProduct) {
      toast.error("Please generate a report first from Home page.");
      return;
    }
    setSubmittingLead(true);
    try {
      await api.post("/leads", {
        ...leadForm,
        designation: leadForm.designation || "Not specified",
        company_name: leadForm.company_name || "Not provided",
        website: leadForm.website || "https://not-provided.example",
        message: leadForm.message || `Interested in exporting ${leadProduct}`,
        product_name: leadProduct,
      });
      toast.success("Inquiry submitted. Our team will contact you soon.");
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

  const handleSidebarSearch = (event) => {
    event.preventDefault();
    const target = sidebarProductInput.trim();
    if (!target) {
      return;
    }
    setSidebarProductInput("");
    navigate(`/dashboard?product=${encodeURIComponent(target)}`);
  };

  return (
    <div className="trade-root min-h-screen bg-slate-50" data-testid="dashboard-page">
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/90 backdrop-blur" data-testid="dashboard-top-bar">
        <div className="mx-auto flex max-w-[1700px] items-center justify-between px-4 py-3 md:px-6" data-testid="dashboard-top-inner">
          <Link to="/" data-testid="dashboard-logo-home-link">
            <img src="/altus-connect-logo.png" alt="Altus Connect logo" className="h-10 w-auto" data-testid="dashboard-logo-image" />
          </Link>
          <div className="flex items-center gap-2" data-testid="dashboard-auth-actions">
            {isAuthenticated ? (
              <>
                <span className="text-sm text-slate-600" data-testid="dashboard-user-email">{user?.email}</span>
                <Button type="button" variant="outline" onClick={logout} data-testid="dashboard-logout-button">Logout</Button>
              </>
            ) : (
              <Button type="button" onClick={() => setShowAuthModal(true)} data-testid="dashboard-login-save-button">
                Login to Save Reports
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1700px] p-4 md:p-6" data-testid="dashboard-main-layout">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]" data-testid="dashboard-grid">
          <aside className="space-y-4" data-testid="dashboard-left-menu">
            <Card className="bg-white border border-slate-200 lg:sticky lg:top-20 flex flex-col max-h-[85vh]" data-testid="left-menu-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg" data-testid="left-menu-title">{productLabel}</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 overflow-y-auto space-y-1 pb-2" data-testid="left-menu-items">
                {SIDEBAR_SECTIONS.map((item) => {
                  // Skip header items in iteration - they're rendered separately
                  if (item.category === "header") {
                    return (
                      <div key={item.id} className="pt-3 pb-1">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 px-3">{item.label}</p>
                      </div>
                    );
                  }
                  
                  const isSubItem = item.category && item.category !== "header";
                  
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSectionSelect(item.id)}
                      className={`w-full rounded-md py-2 text-left text-sm transition-colors ${
                        isSubItem ? "pl-6 pr-3" : "px-3"
                      } ${
                        activeSection === item.id
                          ? "bg-blue-100 text-blue-700"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                      data-testid={`left-menu-item-${item.id}`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </CardContent>
              <div className="border-t border-slate-200 p-4 space-y-2 bg-white" data-testid="left-menu-search-section">
                <form className="space-y-2" onSubmit={handleSidebarSearch} data-testid="left-menu-search-form">
                  <Label className="text-xs text-slate-600" data-testid="left-menu-search-label">Search Another Product</Label>
                  <Input
                    value={sidebarProductInput}
                    onChange={(event) => setSidebarProductInput(event.target.value)}
                    placeholder="Enter product name"
                    data-testid="left-menu-search-input"
                  />
                  <Button type="submit" variant="outline" className="w-full" data-testid="left-menu-search-button">
                    Search Another Product
                  </Button>
                </form>
                <Button asChild variant="ghost" className="w-full text-slate-600" data-testid="left-menu-go-home-button">
                  <Link to="/">Go to Home</Link>
                </Button>
              </div>
            </Card>
          </aside>

          <section className="space-y-4" data-testid="dashboard-report-content">
            {isAuthenticated && (
              <Card className="bg-white border border-slate-200" data-testid="saved-history-card">
                <CardHeader>
                  <CardTitle data-testid="saved-history-title">Saved Reports</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2" data-testid="saved-history-list-wrap">
                  {historyLoading ? (
                    <p className="text-sm text-slate-500" data-testid="saved-history-loading">Loading...</p>
                  ) : savedReports.length === 0 ? (
                    <p className="text-sm text-slate-500" data-testid="saved-history-empty">No saved reports yet.</p>
                  ) : (
                    <div className="grid grid-cols-1 gap-2 md:grid-cols-2" data-testid="saved-history-grid">
                      {savedReports.map((item, index) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => openSavedReport(item.id)}
                          className="rounded-md border border-slate-200 p-3 text-left hover:border-blue-300"
                          data-testid={`saved-history-item-${index}`}
                        >
                          <p className="font-medium" data-testid={`saved-history-name-${index}`}>{item.product_name}</p>
                          <p className="text-xs text-slate-500" data-testid={`saved-history-date-${index}`}>{new Date(item.created_at).toLocaleString()}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {generating && (
              <Card className="bg-white border border-slate-200" data-testid="dashboard-generating-status-card">
                <CardContent className="p-8" data-testid="dashboard-generating-status-text">
                  <div className="text-center mb-6">
                    <p className="text-lg font-semibold text-slate-800">Generating report for {queryProduct || "selected product"}</p>
                    <p className="text-sm text-slate-500 mt-1">Building your personalized export intelligence report...</p>
                  </div>
                  
                  {/* Progressive Section Status */}
                  <div className="space-y-3 max-w-md mx-auto">
                    {SECTION_ORDER.map((section) => {
                      const status = sectionStatuses[section.id]?.status || "pending";
                      const isCompleted = status === "completed";
                      const isGenerating = status === "generating";
                      const isFailed = status === "failed";
                      const isRetrying = status === "retrying";
                      
                      return (
                        <div 
                          key={section.id}
                          className={`flex items-center gap-3 p-3 rounded-lg transition-all ${
                            isCompleted ? "bg-green-50 border border-green-200" :
                            isGenerating ? "bg-blue-50 border border-blue-200" :
                            isFailed ? "bg-red-50 border border-red-200" :
                            isRetrying ? "bg-yellow-50 border border-yellow-200" :
                            "bg-slate-50 border border-slate-200"
                          }`}
                          data-testid={`section-progress-${section.id}`}
                        >
                          {/* Status Icon */}
                          <div className="flex-shrink-0 w-6 h-6 flex items-center justify-center">
                            {isCompleted && (
                              <svg className="w-6 h-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                            )}
                            {isGenerating && (
                              <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                            )}
                            {isFailed && (
                              <svg className="w-6 h-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            )}
                            {isRetrying && (
                              <Loader2 className="w-5 h-5 text-yellow-600 animate-spin" />
                            )}
                            {status === "pending" && (
                              <div className="w-4 h-4 rounded-full border-2 border-slate-300"></div>
                            )}
                          </div>
                          
                          {/* Section Name */}
                          <span className={`flex-1 text-sm font-medium ${
                            isCompleted ? "text-green-700" :
                            isGenerating ? "text-blue-700" :
                            isFailed ? "text-red-700" :
                            isRetrying ? "text-yellow-700" :
                            "text-slate-500"
                          }`}>
                            {section.name}
                          </span>
                          
                          {/* Status Text */}
                          <span className={`text-xs ${
                            isCompleted ? "text-green-600" :
                            isGenerating ? "text-blue-600" :
                            isFailed ? "text-red-600" :
                            isRetrying ? "text-yellow-600" :
                            "text-slate-400"
                          }`}>
                            {isCompleted && "✓ Done"}
                            {isGenerating && "Generating..."}
                            {isFailed && "Failed"}
                            {isRetrying && "Retrying..."}
                            {status === "pending" && "Pending"}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  
                  {/* Overall Progress */}
                  <div className="mt-6 text-center">
                    <p className="text-sm text-slate-600">
                      {Object.values(sectionStatuses).filter(s => s.status === "completed").length} of {SECTION_ORDER.length} sections completed
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            {report ? (
              <div className="space-y-4" data-testid="report-sections-wrap">
                {/* Hero Header Section */}
                <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-blue-600 to-blue-800 p-6 text-white" data-testid="report-hero-header">
                  <div className="absolute inset-0 opacity-10">
                    <svg className="h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                      <defs>
                        <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
                          <path d="M 10 0 L 0 0 0 10" fill="none" stroke="white" strokeWidth="0.5"/>
                        </pattern>
                      </defs>
                      <rect width="100" height="100" fill="url(#grid)" />
                    </svg>
                  </div>
                  <div className="relative">
                    <p className="text-blue-200 text-sm font-medium tracking-wide uppercase">Export Intelligence Report</p>
                    <h1 className="mt-2 text-3xl font-bold md:text-4xl" data-testid="report-hero-product-name">
                      {productLabel}
                    </h1>
                    <p className="mt-2 text-blue-100 text-lg">Global Export Opportunity Dashboard</p>
                    <div className="mt-4 flex flex-wrap gap-4 text-sm">
                      <span className="inline-flex items-center gap-1 bg-white/20 rounded-full px-3 py-1">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        {report.top_importing_countries?.length || 5} Target Markets
                      </span>
                      <span className="inline-flex items-center gap-1 bg-white/20 rounded-full px-3 py-1">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                        {report.buyer_industries?.length || 5} Buyer Industries
                      </span>
                    </div>
                  </div>
                </div>

                <SectionCard activeSection={activeSection} id="executive_summary" title="Executive Summary">
                  <p className="text-slate-700" data-testid="executive-summary-text">
                    {executiveIntro}
                  </p>
                  <ol className="mt-4 list-decimal space-y-2 pl-6 text-sm text-slate-700" data-testid="executive-summary-points-list">
                    {executivePoints.map((point, index) => (
                      <li key={`exec-point-${index}`} data-testid={`executive-summary-point-${index}`}>{point}</li>
                    ))}
                  </ol>
                </SectionCard>

                <SectionCard activeSection={activeSection} id="product_overview" title="Product Overview">
                  {/* Header with Product Name, HS Code, and Export Opportunity Score */}
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6 p-4 bg-gradient-to-r from-blue-50 to-slate-50 rounded-lg border border-slate-200" data-testid="product-overview-header">
                    <div>
                      <h2 className="text-2xl font-bold text-slate-900">{productLabel}</h2>
                      <p className="text-sm text-slate-600">HS Code: <span className="font-mono font-semibold text-blue-700">{report.product_overview_data?.hs_code_primary || "N/A"}</span></p>
                    </div>
                    <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-lg border border-green-200">
                      <span className="text-sm text-slate-600">Export Opportunity Score</span>
                      <span className="text-2xl font-bold text-green-600">{report.product_overview_data?.export_opportunity_score || 7}</span>
                      <span className="text-slate-400">/ 10</span>
                    </div>
                  </div>

                  {/* Product Summary and Global Market Snapshot - 2 columns */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                    {/* Left: Product Summary */}
                    <div className="space-y-4" data-testid="product-summary">
                      <h3 className="text-lg font-semibold text-slate-800 border-b pb-2">Product Summary</h3>
                      <p className="text-slate-700">{report.product_overview_data?.product_description || report.product_overview}</p>
                      
                      {/* Product Properties with Icons */}
                      <div className="grid grid-cols-2 gap-3 mt-4">
                        <div className="flex items-center gap-2 text-sm">
                          <span className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-lg">⚪</span>
                          <div><span className="text-slate-500">Form:</span> <span className="font-medium">{report.product_overview_data?.physical_form || "Various"}</span></div>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <span className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-lg">🎨</span>
                          <div><span className="text-slate-500">Color:</span> <span className="font-medium">{report.product_overview_data?.color || "Natural"}</span></div>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <span className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-lg">🏭</span>
                          <div><span className="text-slate-500">Source:</span> <span className="font-medium">{report.product_overview_data?.source || "Industrial"}</span></div>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <span className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-lg">💰</span>
                          <div><span className="text-slate-500">Avg Price:</span> <span className="font-medium">${report.product_overview_data?.global_trade_volume?.average_price_per_ton || avg_price}/ton</span></div>
                        </div>
                      </div>

                      {/* Product Variants */}
                      <div className="mt-4">
                        <h4 className="text-sm font-semibold text-slate-700 mb-2">Product Variants</h4>
                        <div className="flex flex-wrap gap-2">
                          {(report.product_overview_data?.variants || []).map((v, idx) => (
                            <span key={idx} className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-medium">{v.variant}</span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Right: Global Market Snapshot Chart */}
                    <div data-testid="market-snapshot">
                      <h3 className="text-lg font-semibold text-slate-800 border-b pb-2 mb-4">Global Market Snapshot</h3>
                      <div className="grid grid-cols-2 gap-3 mb-4">
                        <div className="bg-blue-50 p-3 rounded-lg text-center">
                          <p className="text-xs text-slate-600">Market Value</p>
                          <p className="text-xl font-bold text-blue-700">${report.product_overview_data?.global_market_size?.market_value_billion || marketValueEstimate}B</p>
                        </div>
                        <div className="bg-green-50 p-3 rounded-lg text-center">
                          <p className="text-xs text-slate-600">CAGR</p>
                          <p className="text-xl font-bold text-green-700">{report.product_overview_data?.global_market_size?.cagr_percent || 5.5}%</p>
                        </div>
                        <div className="bg-orange-50 p-3 rounded-lg text-center">
                          <p className="text-xs text-slate-600">2030 Forecast</p>
                          <p className="text-xl font-bold text-orange-700">${report.product_overview_data?.global_market_size?.forecast_2030_billion || (marketValueEstimate * 1.5).toFixed(1)}B</p>
                        </div>
                        <div className="bg-purple-50 p-3 rounded-lg text-center">
                          <p className="text-xs text-slate-600">Trade Growth</p>
                          <p className="text-xl font-bold text-purple-700">{report.product_overview_data?.global_trade_volume?.trade_growth_rate || 6.2}%</p>
                        </div>
                      </div>
                      <div className="h-48">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={report.import_trends_last_5_years}>
                            <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                            <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}B`} />
                            <Tooltip formatter={(value) => [`$${value}B`, "Import Value"]} />
                            <Bar dataKey="import_value_usd_billion" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>

                  {/* HS Code Hierarchy */}
                  <div className="mb-6 p-4 bg-slate-50 rounded-lg border border-slate-200" data-testid="hs-code-section">
                    <h3 className="text-lg font-semibold text-slate-800 mb-3">HS Code Classification</h3>
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      {(report.product_overview_data?.hs_code_hierarchy || []).map((h, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <div className="bg-white px-3 py-2 rounded border border-slate-200">
                            <p className="text-xs text-slate-500">{h.level}</p>
                            <p className="font-mono font-semibold text-blue-700">{h.code}</p>
                          </div>
                          {idx < (report.product_overview_data?.hs_code_hierarchy?.length || 0) - 1 && (
                            <span className="text-slate-400">→</span>
                          )}
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-slate-500 mt-2">Primary HS Code determines import duties, documentation requirements, and trade statistics.</p>
                  </div>

                  {/* Applications | Producing Countries | Standards - 3 columns */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                    {/* Applications Pie Chart */}
                    <div data-testid="applications-chart">
                      <h3 className="text-lg font-semibold text-slate-800 border-b pb-2 mb-3">Industry Demand</h3>
                      <div className="h-56">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie data={report.buyer_industries} dataKey="share_percent" nameKey="industry" cx="50%" cy="50%" outerRadius={70} label={false}>
                              {report.buyer_industries.map((entry, index) => (
                                <Cell key={`pie-app-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip formatter={(value) => `${value}%`} />
                            <Legend wrapperStyle={{ fontSize: '11px' }} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Top Producing Countries */}
                    <div data-testid="producing-countries">
                      <h3 className="text-lg font-semibold text-slate-800 border-b pb-2 mb-3">Top Producers</h3>
                      <div className="space-y-2">
                        {(report.product_overview_data?.top_producing_countries || report.top_exporting_countries.slice(0, 5)).map((c, idx) => (
                          <div key={idx} className="flex items-center justify-between text-sm">
                            <span className="text-slate-700">{c.country}</span>
                            <div className="flex items-center gap-2">
                              <div className="w-24 bg-slate-100 rounded-full h-2">
                                <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${Math.min((c.production_share || c.share_percent), 100)}%` }}></div>
                              </div>
                              <span className="font-medium text-slate-800 w-12 text-right">{(c.production_share || c.share_percent)}%</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Export Standards */}
                    <div data-testid="export-standards">
                      <h3 className="text-lg font-semibold text-slate-800 border-b pb-2 mb-3">Key Standards</h3>
                      <div className="flex flex-wrap gap-2">
                        {(report.product_overview_data?.export_standards || []).map((s, idx) => (
                          <div key={idx} className="flex items-center gap-1 px-2 py-1 bg-green-50 border border-green-200 rounded text-xs">
                            <span className="text-green-600">✔</span>
                            <span className="font-medium text-green-800">{s.standard}</span>
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-slate-500 mt-3">Standards vary by destination market. Verify specific requirements before export.</p>
                    </div>
                  </div>

                  {/* Global Trade Volume */}
                  <div className="mb-6 p-4 bg-slate-50 rounded-lg border border-slate-200" data-testid="trade-volume-section">
                    <h3 className="text-lg font-semibold text-slate-800 mb-3">Global Trade Volume</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="text-center">
                        <p className="text-xs text-slate-500">Global Exports</p>
                        <p className="text-lg font-bold text-blue-700">${report.product_overview_data?.global_trade_volume?.global_export_value_billion || total_export}B</p>
                      </div>
                      <div className="text-center">
                        <p className="text-xs text-slate-500">Global Imports</p>
                        <p className="text-lg font-bold text-green-700">${report.product_overview_data?.global_trade_volume?.global_import_value_billion || total_import}B</p>
                      </div>
                      <div className="text-center">
                        <p className="text-xs text-slate-500">Avg Import Price</p>
                        <p className="text-lg font-bold text-orange-700">${report.product_overview_data?.global_trade_volume?.average_price_per_ton || avg_price}/ton</p>
                      </div>
                      <div className="text-center">
                        <p className="text-xs text-slate-500">Trade Growth</p>
                        <p className="text-lg font-bold text-purple-700">{report.product_overview_data?.global_trade_volume?.trade_growth_rate || 6.2}%</p>
                      </div>
                    </div>
                  </div>

                  {/* Quick Export Snapshot */}
                  <div className="p-4 bg-gradient-to-r from-green-50 to-blue-50 rounded-lg border border-green-200" data-testid="export-snapshot">
                    <h3 className="text-lg font-semibold text-slate-800 mb-3">Quick Export Snapshot</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full bg-green-500"></span>
                        <span className="text-sm text-slate-600">Demand:</span>
                        <span className="font-semibold text-slate-800">{report.product_overview_data?.demand_level || "High"}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full bg-blue-500"></span>
                        <span className="text-sm text-slate-600">Growth:</span>
                        <span className="font-semibold text-slate-800">{report.product_overview_data?.market_growth || "Stable"}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full bg-orange-500"></span>
                        <span className="text-sm text-slate-600">Competition:</span>
                        <span className="font-semibold text-slate-800">{report.product_overview_data?.competition_level || "Medium"}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full bg-purple-500"></span>
                        <span className="text-sm text-slate-600">Barriers:</span>
                        <span className="font-semibold text-slate-800">{report.product_overview_data?.entry_barriers || "Low"}</span>
                      </div>
                    </div>
                  </div>

                  {/* Major Applications Table */}
                  <div className="mt-6" data-testid="major-applications-section">
                    <h3 className="text-lg font-semibold text-slate-800 border-b pb-2 mb-3">Major Applications</h3>
                    <div className="overflow-x-auto" data-testid="major-applications-table-wrap">
                      <table className="w-full text-left text-sm" data-testid="major-applications-table">
                        <thead className="border-b border-slate-200 text-slate-600 bg-slate-50">
                          <tr>
                            <th className="py-2 px-3">Industry</th>
                            <th className="py-2 px-3">Use Case</th>
                            <th className="py-2 px-3">Buyer Type</th>
                            <th className="py-2 px-3">Markets</th>
                          </tr>
                        </thead>
                        <tbody>
                          {report.major_applications.map((item, index) => (
                            <tr key={`${item.application_end_use_industry}-${index}`} className="border-b border-slate-100" data-testid={`major-application-row-${index}`}>
                              <td className="py-2 px-3 font-medium">{item.application_end_use_industry}</td>
                              <td className="py-2 px-3 text-slate-600">{item.how_the_product_is_used}</td>
                              <td className="py-2 px-3 text-slate-600">{item.typical_buyer_type}</td>
                              <td className="py-2 px-3 text-slate-600">{item.key_markets}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </SectionCard>

                {/* GLOBAL DEMAND INTELLIGENCE SECTION */}
                <SectionCard activeSection={activeSection} id="global_demand_intelligence" title="Global Demand Intelligence">
                  {/* Global Import Snapshot */}
                  <div className="p-4 bg-gradient-to-r from-blue-50 to-slate-50 rounded-lg border border-slate-200 mb-6" data-testid="import-snapshot">
                    <h3 className="text-lg font-semibold text-slate-800 mb-4">Global Import Snapshot</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-white p-3 rounded-lg border border-slate-100 text-center">
                        <p className="text-xs text-slate-500">Import Value</p>
                        <p className="text-xl font-bold text-blue-700">${report.global_demand_intelligence?.global_import_value_billion || total_import}B</p>
                      </div>
                      <div className="bg-white p-3 rounded-lg border border-slate-100 text-center">
                        <p className="text-xs text-slate-500">Volume</p>
                        <p className="text-xl font-bold text-green-700">{report.global_demand_intelligence?.global_import_volume_million_tons || "N/A"}M Tons</p>
                      </div>
                      <div className="bg-white p-3 rounded-lg border border-slate-100 text-center">
                        <p className="text-xs text-slate-500">Avg Price</p>
                        <p className="text-xl font-bold text-orange-700">${report.global_demand_intelligence?.average_import_price_per_ton || avg_price}/ton</p>
                      </div>
                      <div className="bg-white p-3 rounded-lg border border-slate-100 text-center">
                        <p className="text-xs text-slate-500">Countries</p>
                        <p className="text-xl font-bold text-purple-700">{report.global_demand_intelligence?.importing_countries_count || 162}</p>
                      </div>
                    </div>
                  </div>

                  {/* Import Value & Growth Charts */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                    {/* 10-Year Import Trend */}
                    <div data-testid="import-trend-chart">
                      <h3 className="text-lg font-semibold text-slate-800 border-b pb-2 mb-3">Import Value Trend (10 Years)</h3>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={report.global_demand_intelligence?.import_trend_10_years || []}>
                            <XAxis dataKey="year" tick={{ fontSize: 10 }} />
                            <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `$${v}B`} />
                            <Tooltip formatter={(value) => [`$${value}B`, "Import Value"]} />
                            <Bar dataKey="import_value_usd_billion" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Growth Indicators */}
                    <div data-testid="growth-indicators">
                      <h3 className="text-lg font-semibold text-slate-800 border-b pb-2 mb-3">Import Growth</h3>
                      <div className="space-y-4">
                        <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-600">5-Year Growth</span>
                            <span className="text-2xl font-bold text-green-600">
                              ▲ {report.global_demand_intelligence?.import_growth_5_year_percent || 22}%
                            </span>
                          </div>
                        </div>
                        <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-600">CAGR</span>
                            <span className="text-2xl font-bold text-blue-600">
                              {report.global_demand_intelligence?.import_cagr_percent || 4.1}%
                            </span>
                          </div>
                        </div>
                        <p className="text-xs text-slate-500 mt-2">Compound Annual Growth Rate indicates sustainable market expansion for {productLabel}.</p>
                      </div>
                    </div>
                  </div>

                  {/* Top Importing Countries & Fastest Growing */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                    {/* Top Importing Countries Bar Chart */}
                    <div data-testid="top-importers-chart">
                      <h3 className="text-lg font-semibold text-slate-800 border-b pb-2 mb-3">Top Importing Countries</h3>
                      <div className="space-y-3">
                        {report.top_importing_countries.slice(0, 6).map((country, idx) => (
                          <div key={idx} className="flex items-center gap-3">
                            <span className="w-20 text-sm text-slate-700 truncate">{country.country}</span>
                            <div className="flex-1 bg-slate-100 rounded-full h-6 overflow-hidden">
                              <div 
                                className="bg-gradient-to-r from-blue-500 to-blue-600 h-full rounded-full flex items-center justify-end pr-2"
                                style={{ width: `${Math.min(country.share_percent * 3.5, 100)}%` }}
                              >
                                <span className="text-xs text-white font-medium">${country.import_value_usd_billion}B</span>
                              </div>
                            </div>
                            <span className="w-12 text-sm font-medium text-slate-700 text-right">{country.share_percent}%</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Fastest Growing Markets */}
                    <div data-testid="fastest-growing">
                      <h3 className="text-lg font-semibold text-slate-800 border-b pb-2 mb-3">Fastest Growing Markets</h3>
                      <div className="space-y-3">
                        {(report.global_demand_intelligence?.fastest_growing_markets || []).map((market, idx) => (
                          <div key={idx} className="flex items-center gap-3">
                            <span className="w-20 text-sm text-slate-700 truncate">{market.country}</span>
                            <div className="flex-1 bg-slate-100 rounded-full h-6 overflow-hidden">
                              <div 
                                className="bg-gradient-to-r from-green-500 to-green-600 h-full rounded-full flex items-center justify-end pr-2"
                                style={{ width: `${Math.min(market.growth_percent * 2, 100)}%` }}
                              >
                                <span className="text-xs text-white font-medium">{market.growth_percent}%</span>
                              </div>
                            </div>
                            <span className="w-16 text-xs text-slate-500 text-right">${market.import_value_million}M</span>
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-slate-500 mt-3">High-growth markets represent emerging opportunities for early market entry.</p>
                    </div>
                  </div>

                  {/* Seasonal Demand & Import Dependency */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                    {/* Seasonal Demand Pattern */}
                    <div data-testid="seasonal-demand">
                      <h3 className="text-lg font-semibold text-slate-800 border-b pb-2 mb-3">Seasonal Demand Pattern</h3>
                      <div className="grid grid-cols-6 gap-1">
                        {(report.global_demand_intelligence?.seasonal_demand || []).map((month, idx) => (
                          <div key={idx} className="text-center">
                            <div 
                              className="h-20 rounded-t flex items-end justify-center"
                              style={{ backgroundColor: SEASONAL_COLORS[month.demand_intensity] || "#e2e8f0" }}
                            >
                              <span className="text-xs text-white font-medium pb-1" style={{ textShadow: '0 1px 2px rgba(0,0,0,0.3)' }}>
                                {month.import_volume_million_tons}
                              </span>
                            </div>
                            <span className="text-xs text-slate-600">{month.month}</span>
                          </div>
                        ))}
                      </div>
                      <div className="flex items-center gap-4 mt-3 text-xs">
                        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded" style={{ backgroundColor: SEASONAL_COLORS.Low }}></span> Low</span>
                        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded" style={{ backgroundColor: SEASONAL_COLORS.Medium }}></span> Medium</span>
                        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded" style={{ backgroundColor: SEASONAL_COLORS.High }}></span> High</span>
                        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded" style={{ backgroundColor: SEASONAL_COLORS.Peak }}></span> Peak</span>
                      </div>
                    </div>

                    {/* Import Dependency Analysis */}
                    <div data-testid="import-dependency">
                      <h3 className="text-lg font-semibold text-slate-800 border-b pb-2 mb-3">Import Dependency Ratio</h3>
                      <p className="text-xs text-slate-500 mb-3">Markets highly dependent on imports offer better entry opportunities.</p>
                      <div className="space-y-2">
                        {(report.global_demand_intelligence?.import_dependency || []).map((item, idx) => (
                          <div key={idx} className="flex items-center gap-3">
                            <span className="w-24 text-sm text-slate-700 truncate">{item.country}</span>
                            <div className="flex-1 bg-slate-100 rounded-full h-4 overflow-hidden">
                              <div 
                                className={`h-full rounded-full ${item.dependency_percent > 80 ? 'bg-green-500' : item.dependency_percent > 50 ? 'bg-blue-500' : 'bg-slate-400'}`}
                                style={{ width: `${item.dependency_percent}%` }}
                              />
                            </div>
                            <span className="w-12 text-sm font-medium text-slate-700 text-right">{item.dependency_percent}%</span>
                            <span className="w-16 text-xs text-slate-400">{item.domestic_production}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Demand Opportunity Score */}
                  <div className="p-5 bg-gradient-to-r from-green-50 to-blue-50 rounded-lg border border-green-200" data-testid="demand-opportunity-score">
                    <h3 className="text-lg font-semibold text-slate-800 mb-4">Demand Opportunity Score</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                      <div className="text-center">
                        <p className="text-xs text-slate-500 mb-1">Global Demand</p>
                        <div className="flex justify-center gap-1">
                          {[1, 2, 3, 4].map(i => (
                            <span key={i} className={`text-lg ${i <= (report.global_demand_intelligence?.demand_score_global || 3) ? 'text-yellow-500' : 'text-slate-300'}`}>★</span>
                          ))}
                        </div>
                      </div>
                      <div className="text-center">
                        <p className="text-xs text-slate-500 mb-1">Market Growth</p>
                        <div className="flex justify-center gap-1">
                          {[1, 2, 3, 4].map(i => (
                            <span key={i} className={`text-lg ${i <= (report.global_demand_intelligence?.demand_score_growth || 3) ? 'text-yellow-500' : 'text-slate-300'}`}>★</span>
                          ))}
                        </div>
                      </div>
                      <div className="text-center">
                        <p className="text-xs text-slate-500 mb-1">Import Dependency</p>
                        <div className="flex justify-center gap-1">
                          {[1, 2, 3, 4].map(i => (
                            <span key={i} className={`text-lg ${i <= (report.global_demand_intelligence?.demand_score_dependency || 3) ? 'text-yellow-500' : 'text-slate-300'}`}>★</span>
                          ))}
                        </div>
                      </div>
                      <div className="text-center">
                        <p className="text-xs text-slate-500 mb-1">Market Stability</p>
                        <div className="flex justify-center gap-1">
                          {[1, 2, 3, 4].map(i => (
                            <span key={i} className={`text-lg ${i <= (report.global_demand_intelligence?.demand_score_stability || 3) ? 'text-yellow-500' : 'text-slate-300'}`}>★</span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="text-center p-4 bg-white rounded-lg border border-green-200">
                      <p className="text-sm text-slate-600 mb-1">Overall Demand Opportunity Score</p>
                      <p className="text-4xl font-bold text-green-600">{report.global_demand_intelligence?.overall_demand_score || 8.3} <span className="text-xl text-slate-400">/ 10</span></p>
                    </div>
                  </div>
                </SectionCard>

                {/* COMPETITIVE LANDSCAPE SECTION */}
                <SectionCard activeSection={activeSection} id="competitive_landscape" title="Competitive Landscape">
                  <p className="text-slate-700 mb-4">
                    Understanding the competitive landscape for {productLabel} helps exporters identify where competition is weak and where supply gaps create opportunities. This section analyzes global supply dynamics, market concentration, and competitive positioning.
                  </p>

                  {/* Global Supply Overview */}
                  <div className="p-4 bg-gradient-to-r from-orange-50 to-slate-50 rounded-lg border border-slate-200 mb-6" data-testid="supply-overview">
                    <h3 className="text-lg font-semibold text-slate-800 mb-4">Global Supply Overview</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-white p-3 rounded-lg border border-slate-100 text-center">
                        <p className="text-xs text-slate-500">Export Value</p>
                        <p className="text-xl font-bold text-orange-700">${report.competitive_landscape?.global_export_value_billion || total_export}B</p>
                      </div>
                      <div className="bg-white p-3 rounded-lg border border-slate-100 text-center">
                        <p className="text-xs text-slate-500">Exporting Countries</p>
                        <p className="text-xl font-bold text-blue-700">{report.competitive_landscape?.exporting_countries_count || 95}</p>
                      </div>
                      <div className="bg-white p-3 rounded-lg border border-slate-100 text-center">
                        <p className="text-xs text-slate-500">Top Exporter</p>
                        <p className="text-xl font-bold text-green-700">{report.competitive_landscape?.top_exporter || "China"}</p>
                      </div>
                      <div className="bg-white p-3 rounded-lg border border-slate-100 text-center">
                        <p className="text-xs text-slate-500">Top 5 Share</p>
                        <p className="text-xl font-bold text-purple-700">{report.competitive_landscape?.top_5_exporters_share || 74}%</p>
                      </div>
                    </div>
                  </div>

                  {/* Export Trend & Market Share */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                    {/* 10-Year Export Trend */}
                    <div data-testid="export-trend-chart">
                      <h3 className="text-lg font-semibold text-slate-800 border-b pb-2 mb-3">Global Supply Trend (10 Years)</h3>
                      <p className="text-xs text-slate-500 mb-2">Shows whether {productLabel} supply is increasing or tightening globally.</p>
                      <div className="h-56">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={report.competitive_landscape?.export_trend_10_years || []}>
                            <XAxis dataKey="year" tick={{ fontSize: 10 }} />
                            <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `$${v}B`} />
                            <Tooltip formatter={(value) => [`$${value}B`, "Export Value"]} />
                            <Bar dataKey="export_value_usd_billion" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Market Share Distribution (Donut) */}
                    <div data-testid="market-share-donut">
                      <h3 className="text-lg font-semibold text-slate-800 border-b pb-2 mb-3">Market Share Distribution</h3>
                      <p className="text-xs text-slate-500 mb-2">Shows whether the {productLabel} market is fragmented, moderately concentrated, or dominated by few suppliers.</p>
                      <div className="h-56">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie 
                              data={report.competitive_landscape?.market_share_distribution || []} 
                              dataKey="share" 
                              nameKey="segment" 
                              cx="50%" 
                              cy="50%" 
                              innerRadius={50}
                              outerRadius={80}
                            >
                              {(report.competitive_landscape?.market_share_distribution || []).map((entry, index) => (
                                <Cell key={`donut-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip formatter={(value) => `${value}%`} />
                            <Legend wrapperStyle={{ fontSize: '11px' }} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>

                  {/* Top Exporters & Price Competitiveness */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                    {/* Top Exporting Countries */}
                    <div data-testid="top-exporters-bars">
                      <h3 className="text-lg font-semibold text-slate-800 border-b pb-2 mb-3">Top Exporting Countries</h3>
                      <p className="text-xs text-slate-500 mb-3">Shows where {productLabel} supply originates globally.</p>
                      <div className="space-y-2">
                        {report.top_exporting_countries.slice(0, 6).map((country, idx) => (
                          <div key={idx} className="flex items-center gap-3">
                            <span className="w-16 text-sm text-slate-700 truncate">{country.country}</span>
                            <div className="flex-1 bg-slate-100 rounded-full h-5 overflow-hidden">
                              <div 
                                className="bg-gradient-to-r from-orange-500 to-orange-600 h-full rounded-full flex items-center justify-end pr-2"
                                style={{ width: `${Math.min(country.share_percent * 3, 100)}%` }}
                              >
                                <span className="text-xs text-white font-medium">${country.export_value_usd_billion}B</span>
                              </div>
                            </div>
                            <span className="w-12 text-sm font-medium text-slate-700 text-right">{country.share_percent}%</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Price Competitiveness */}
                    <div data-testid="price-competitiveness">
                      <h3 className="text-lg font-semibold text-slate-800 border-b pb-2 mb-3">Price Competitiveness by Country</h3>
                      <p className="text-xs text-slate-500 mb-3">Reveals premium vs budget exporters in the {productLabel} market.</p>
                      <div className="space-y-2">
                        {(report.competitive_landscape?.price_competitiveness || []).map((item, idx) => (
                          <div key={idx} className="flex items-center gap-3">
                            <span className="w-16 text-sm text-slate-700 truncate">{item.country}</span>
                            <div className="flex-1 bg-slate-100 rounded-full h-5 overflow-hidden">
                              <div 
                                className="h-full rounded-full flex items-center justify-end pr-2"
                                style={{ 
                                  width: `${Math.min((item.avg_export_price_per_ton / (report.competitive_landscape?.price_competitiveness?.[0]?.avg_export_price_per_ton || 1)) * 100, 100)}%`,
                                  backgroundColor: PRICE_TIER_COLORS[item.price_tier] || "#3b82f6"
                                }}
                              >
                                <span className="text-xs text-white font-medium">${item.avg_export_price_per_ton}</span>
                              </div>
                            </div>
                            <span className="w-20 text-xs font-medium px-2 py-0.5 rounded" style={{ backgroundColor: PRICE_TIER_COLORS[item.price_tier] + "20", color: PRICE_TIER_COLORS[item.price_tier] }}>{item.price_tier}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Buyer-Supplier Gap Analysis */}
                  <div className="mb-6 p-4 bg-green-50 rounded-lg border border-green-200" data-testid="buyer-supplier-gap">
                    <h3 className="text-lg font-semibold text-slate-800 mb-2">Buyer–Supplier Gap Analysis (Opportunity Engine)</h3>
                    <p className="text-sm text-slate-600 mb-4">
                      This analysis compares import demand against local production to identify supply gaps. Countries with large supply gaps and high import dependency represent the strongest export opportunities for {productLabel} suppliers.
                    </p>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-green-300 text-slate-600">
                          <tr>
                            <th className="py-2 px-2">Country</th>
                            <th className="py-2 px-2">Import Demand</th>
                            <th className="py-2 px-2">Domestic Supply</th>
                            <th className="py-2 px-2">Supply Gap</th>
                            <th className="py-2 px-2">Score</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(report.competitive_landscape?.buyer_supplier_gaps || []).map((gap, idx) => (
                            <tr key={idx} className="border-b border-green-100">
                              <td className="py-2 px-2 font-medium">{gap.country}</td>
                              <td className="py-2 px-2">${gap.import_demand_million}M</td>
                              <td className="py-2 px-2">{gap.domestic_supply}</td>
                              <td className="py-2 px-2">
                                <span className="px-2 py-0.5 rounded text-xs font-medium text-white" style={{ backgroundColor: OPPORTUNITY_COLORS[gap.supply_gap] || "#94a3b8" }}>
                                  {gap.supply_gap}
                                </span>
                              </td>
                              <td className="py-2 px-2 font-bold text-green-700">{gap.opportunity_score}/10</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <p className="text-xs text-slate-500 mt-3">
                      <strong>Key insight:</strong> High Demand + Low Supply = Best Export Opportunity. Prioritize markets where supply gap is "High Opportunity" for faster market penetration.
                    </p>
                  </div>

                  {/* Major Global Suppliers Note */}
                  <div className="mb-6 p-4 bg-slate-50 rounded-lg border border-slate-200" data-testid="major-suppliers-note">
                    <h3 className="text-lg font-semibold text-slate-800 mb-2">Major Global Suppliers</h3>
                    <p className="text-sm text-slate-600">
                      <span className="inline-block px-2 py-1 bg-yellow-100 text-yellow-800 rounded text-xs font-medium mr-2">Data Not Available</span>
                      Detailed company-level supplier data (manufacturer names, production capacities, export markets) requires premium trade database integration. Contact our advisory team for customized competitor intelligence reports on specific {productLabel} suppliers.
                    </p>
                  </div>

                  {/* Supply Concentration */}
                  <div className="mb-6" data-testid="supply-concentration">
                    <h3 className="text-lg font-semibold text-slate-800 border-b pb-2 mb-3">Supply Concentration & Market Dominance</h3>
                    <p className="text-xs text-slate-500 mb-3">Measures how much {productLabel} supply is controlled by top exporters. High concentration = harder market entry.</p>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="text-center p-4 bg-white rounded-lg border border-slate-200">
                        <p className="text-xs text-slate-500 mb-2">Top 3 Exporters</p>
                        <div className="w-full bg-slate-100 rounded-full h-4 mb-2">
                          <div className="bg-red-500 h-4 rounded-full" style={{ width: `${report.competitive_landscape?.supply_concentration_top3 || 60}%` }}></div>
                        </div>
                        <p className="text-lg font-bold text-slate-800">{report.competitive_landscape?.supply_concentration_top3 || 60}%</p>
                      </div>
                      <div className="text-center p-4 bg-white rounded-lg border border-slate-200">
                        <p className="text-xs text-slate-500 mb-2">Top 5 Exporters</p>
                        <div className="w-full bg-slate-100 rounded-full h-4 mb-2">
                          <div className="bg-orange-500 h-4 rounded-full" style={{ width: `${report.competitive_landscape?.supply_concentration_top5 || 75}%` }}></div>
                        </div>
                        <p className="text-lg font-bold text-slate-800">{report.competitive_landscape?.supply_concentration_top5 || 75}%</p>
                      </div>
                      <div className="text-center p-4 bg-white rounded-lg border border-slate-200">
                        <p className="text-xs text-slate-500 mb-2">Top 10 Exporters</p>
                        <div className="w-full bg-slate-100 rounded-full h-4 mb-2">
                          <div className="bg-yellow-500 h-4 rounded-full" style={{ width: `${report.competitive_landscape?.supply_concentration_top10 || 90}%` }}></div>
                        </div>
                        <p className="text-lg font-bold text-slate-800">{report.competitive_landscape?.supply_concentration_top10 || 90}%</p>
                      </div>
                    </div>
                  </div>

                  {/* Competitive Positioning Map Note */}
                  <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200" data-testid="competitive-positioning">
                    <h3 className="text-lg font-semibold text-slate-800 mb-2">Competitive Positioning Analysis</h3>
                    <p className="text-sm text-slate-600 mb-3">
                      The competitive positioning for {productLabel} exporters reveals distinct market segments:
                    </p>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {(report.competitive_landscape?.competitive_positioning || []).map((pos, idx) => (
                        <div key={idx} className="bg-white p-3 rounded-lg border border-blue-100 text-center">
                          <p className="font-semibold text-slate-800">{pos.country}</p>
                          <p className="text-xs text-slate-500">${pos.avg_price_per_ton}/ton</p>
                          <p className="text-xs font-medium mt-1 px-2 py-0.5 rounded" style={{ backgroundColor: pos.position === "Low Cost Leader" ? "#dcfce7" : pos.position === "Premium Supplier" ? "#ede9fe" : "#dbeafe", color: pos.position === "Low Cost Leader" ? "#166534" : pos.position === "Premium Supplier" ? "#5b21b6" : "#1e40af" }}>
                            {pos.position}
                          </p>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-slate-500 mt-3">
                      • <strong>Low Cost Leader:</strong> Compete on price, high volume markets<br/>
                      • <strong>Premium Supplier:</strong> Quality-focused, higher margins<br/>
                      • <strong>Volume Player:</strong> Balanced price and volume strategy<br/>
                      • <strong>Niche Player:</strong> Specialized segments, smaller volumes
                    </p>
                  </div>

                  {/* Competition Intensity Score */}
                  <div className="p-5 bg-gradient-to-r from-red-50 to-orange-50 rounded-lg border border-red-200" data-testid="competition-score">
                    <h3 className="text-lg font-semibold text-slate-800 mb-4">Competition Intensity Score</h3>
                    <div className="grid grid-cols-3 gap-4 mb-4">
                      <div className="text-center p-3 bg-white rounded-lg border border-slate-100">
                        <p className="text-xs text-slate-500 mb-1">Number of Exporters</p>
                        <p className={`text-lg font-bold ${report.competitive_landscape?.competition_score_exporters === "High" ? "text-red-600" : report.competitive_landscape?.competition_score_exporters === "Medium" ? "text-orange-600" : "text-green-600"}`}>
                          {report.competitive_landscape?.competition_score_exporters || "Medium"}
                        </p>
                      </div>
                      <div className="text-center p-3 bg-white rounded-lg border border-slate-100">
                        <p className="text-xs text-slate-500 mb-1">Supply Concentration</p>
                        <p className={`text-lg font-bold ${report.competitive_landscape?.competition_score_concentration === "High" ? "text-red-600" : report.competitive_landscape?.competition_score_concentration === "Medium" ? "text-orange-600" : "text-green-600"}`}>
                          {report.competitive_landscape?.competition_score_concentration || "Medium"}
                        </p>
                      </div>
                      <div className="text-center p-3 bg-white rounded-lg border border-slate-100">
                        <p className="text-xs text-slate-500 mb-1">Price Competition</p>
                        <p className={`text-lg font-bold ${report.competitive_landscape?.competition_score_price === "High" ? "text-red-600" : report.competitive_landscape?.competition_score_price === "Medium" ? "text-orange-600" : "text-green-600"}`}>
                          {report.competitive_landscape?.competition_score_price || "High"}
                        </p>
                      </div>
                    </div>
                    <div className="text-center p-4 bg-white rounded-lg border border-red-200">
                      <p className="text-sm text-slate-600 mb-1">Competition Level</p>
                      <p className={`text-lg font-bold ${report.competitive_landscape?.competition_level === "Very High" || report.competitive_landscape?.competition_level === "High" ? "text-red-600" : "text-orange-600"}`}>
                        {report.competitive_landscape?.competition_level || "HIGH"}
                      </p>
                      <p className="text-4xl font-bold text-red-600 mt-2">{report.competitive_landscape?.overall_competition_score || 6.5} <span className="text-xl text-slate-400">/ 10</span></p>
                      <p className="text-xs text-slate-500 mt-2">Higher score indicates more competitive market. Focus on differentiation and niche positioning.</p>
                    </div>
                  </div>
                </SectionCard>

                {/* ==================== EXPORT READINESS SECTION ==================== */}
                
                <SectionCard activeSection={activeSection} id="certifications_required" title="Certifications Required">
                  <p className="mb-4 text-slate-700" data-testid="certifications-intro">
                    Many international buyers require product or company certifications before they consider a supplier. 
                    <span className="font-medium"> Certifications demonstrate that {productLabel} and manufacturing processes meet international quality and safety standards.</span>
                  </p>
                  
                  {/* Certification Badges */}
                  <div className="flex flex-wrap gap-3 mb-6">
                    {(Array.isArray(report.certifications_required) ? report.certifications_required : []).slice(0, 6).map((cert, index) => (
                      <div key={`cert-badge-${index}`} className="flex items-center gap-2 px-4 py-2 bg-green-50 border border-green-200 rounded-full">
                        <svg className="w-5 h-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        <span className="text-sm font-medium text-green-800">{cert.certification}</span>
                      </div>
                    ))}
                  </div>
                  
                  <div className="overflow-x-auto" data-testid="certifications-table-wrap">
                    <table className="w-full text-left text-sm" data-testid="certifications-table">
                      <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <tr>
                          <th className="py-3 px-4">Certification</th>
                          <th className="py-3 px-4">Applicable Market</th>
                          <th className="py-3 px-4">Purpose</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(Array.isArray(report.certifications_required) ? report.certifications_required : []).map((cert, index) => (
                          <tr key={`cert-row-${index}`} className="border-b border-slate-100 hover:bg-slate-50" data-testid={`certification-row-${index}`}>
                            <td className="py-3 px-4 font-medium">{cert.certification}</td>
                            <td className="py-3 px-4">{cert.required_in}</td>
                            <td className="py-3 px-4">{cert.why_required}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-4 p-4 bg-blue-50 border border-blue-100 rounded-lg">
                    <p className="text-sm text-blue-800">
                      <span className="font-semibold">Key Insight:</span> Large buyers often require suppliers to hold these certifications before entering into long-term supply agreements. {productLabel} exporters with proper certifications unlock higher-value buyers and faster conversion.
                    </p>
                  </div>
                </SectionCard>

                <SectionCard activeSection={activeSection} id="compliance_requirements" title="Compliance Requirements">
                  <p className="mb-4 text-slate-700" data-testid="compliance-intro">
                    This section explains regulatory rules {productLabel} exporters must follow when selling to different countries.
                    <span className="font-medium"> Compliance requirements vary across markets. Exporters must ensure that their products meet the regulatory standards of the importing country to avoid shipment rejection or penalties.</span>
                  </p>
                  
                  {/* Region-based Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                    {[
                      { region: "Europe", regulation: "REACH Compliance", desc: "Chemical registration and safety requirements", color: "blue" },
                      { region: "USA", regulation: "FDA Registration", desc: "Product safety and labeling requirements", color: "red" },
                      { region: "China", regulation: "GB Standards", desc: "National product standards compliance", color: "yellow" },
                      { region: "Middle East", regulation: "SASO Certification", desc: "Quality and conformity standards", color: "green" },
                      { region: "Japan", regulation: "JIS Standards", desc: "Industrial standards compliance", color: "purple" },
                      { region: "India", regulation: "BIS/FSSAI", desc: "Bureau of Indian Standards", color: "orange" },
                    ].map((item, index) => (
                      <div key={`compliance-card-${index}`} className={`p-4 rounded-lg border-l-4 bg-slate-50 ${
                        item.color === "blue" ? "border-blue-500" :
                        item.color === "red" ? "border-red-500" :
                        item.color === "yellow" ? "border-yellow-500" :
                        item.color === "green" ? "border-green-500" :
                        item.color === "purple" ? "border-purple-500" :
                        "border-orange-500"
                      }`}>
                        <h4 className="font-semibold text-slate-800">{item.region}</h4>
                        <p className="text-sm font-medium text-slate-700 mt-1">{item.regulation}</p>
                        <p className="text-xs text-slate-500 mt-1">{item.desc}</p>
                      </div>
                    ))}
                  </div>
                  
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <tr>
                          <th className="py-3 px-4">Market</th>
                          <th className="py-3 px-4">Key Regulation</th>
                          <th className="py-3 px-4">Description</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          ["European Union", "REACH", "Chemical registration and safety compliance"],
                          ["United States", "FDA", "Product safety, labeling, and facility registration"],
                          ["China", "GB Standards", "National product standards"],
                          ["Middle East (GCC)", "SASO", "Quality and conformity standards"],
                          ["Japan", "JIS/JAS", "Industrial and agricultural standards"],
                        ].map((row, index) => (
                          <tr key={`compliance-row-${index}`} className="border-b border-slate-100 hover:bg-slate-50">
                            <td className="py-3 px-4 font-medium">{row[0]}</td>
                            <td className="py-3 px-4">{row[1]}</td>
                            <td className="py-3 px-4">{row[2]}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </SectionCard>

                <SectionCard activeSection={activeSection} id="export_documentation" title="Export Documentation">
                  <p className="mb-4 text-slate-700" data-testid="documentation-intro">
                    Exporting {productLabel} requires several mandatory documents. 
                    <span className="font-medium"> Export documentation is required for customs clearance, shipment processing, and payment settlement. Missing or incorrect documentation can delay shipments or result in financial penalties.</span>
                  </p>
                  
                  {/* Process Flow */}
                  <div className="flex flex-wrap items-center justify-center gap-2 mb-6 p-4 bg-slate-50 rounded-lg">
                    {["Order Confirmation", "Commercial Invoice", "Packing List", "Shipping Documents", "Customs Clearance"].map((step, index) => (
                      <div key={`flow-step-${index}`} className="flex items-center">
                        <div className="px-4 py-2 bg-blue-100 text-blue-800 rounded-lg text-sm font-medium">{step}</div>
                        {index < 4 && (
                          <svg className="w-6 h-6 text-slate-400 mx-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        )}
                      </div>
                    ))}
                  </div>
                  
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <tr>
                          <th className="py-3 px-4">Document</th>
                          <th className="py-3 px-4">Purpose</th>
                          <th className="py-3 px-4">Required By</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          ["Commercial Invoice", "Details product and transaction value", "All markets"],
                          ["Packing List", "Lists items, weight, and dimensions in shipment", "All markets"],
                          ["Bill of Lading", "Proof of shipment and transport contract", "Shipping carrier"],
                          ["Certificate of Origin", "Confirms manufacturing country for tariff purposes", "Customs authority"],
                          ["Insurance Certificate", "Covers shipment risk and damage liability", "Buyer/Bank"],
                          ["Quality Certificate", "Confirms product meets specifications", "Buyers"],
                          ["Phytosanitary Certificate", "Plant health certification (if applicable)", "Agricultural products"],
                        ].map((row, index) => (
                          <tr key={`doc-row-${index}`} className="border-b border-slate-100 hover:bg-slate-50">
                            <td className="py-3 px-4 font-medium">{row[0]}</td>
                            <td className="py-3 px-4">{row[1]}</td>
                            <td className="py-3 px-4">{row[2]}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </SectionCard>

                <SectionCard activeSection={activeSection} id="packaging_labelling" title="Packaging & Labelling Standards">
                  <p className="mb-4 text-slate-700" data-testid="packaging-intro">
                    Packaging is critical because many {productLabel} shipments are rejected due to incorrect labeling or packaging.
                    <span className="font-medium"> Proper packaging and labeling ensure product safety during transportation and compliance with international regulations.</span>
                  </p>
                  
                  {/* Sample Label Diagram */}
                  <div className="flex justify-center mb-6">
                    <div className="w-full max-w-md p-6 border-2 border-dashed border-slate-300 rounded-lg bg-white">
                      <div className="text-center space-y-2 text-sm">
                        <p className="font-bold text-lg text-slate-800">{productLabel}</p>
                        <div className="border-t border-slate-200 pt-2">
                          <p className="text-slate-600"><span className="font-medium">Manufacturer:</span> [Company Name]</p>
                          <p className="text-slate-600"><span className="font-medium">Batch Number:</span> [XXXX-XXXX]</p>
                          <p className="text-slate-600"><span className="font-medium">Manufacturing Date:</span> [DD/MM/YYYY]</p>
                          <p className="text-slate-600"><span className="font-medium">Net Weight:</span> [XX kg/units]</p>
                          <p className="text-slate-600"><span className="font-medium">Country of Origin:</span> India</p>
                        </div>
                        <div className="flex justify-center gap-4 pt-2 border-t border-slate-200">
                          <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">Storage: Cool & Dry</span>
                          <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">Handle with Care</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <tr>
                          <th className="py-3 px-4">Requirement</th>
                          <th className="py-3 px-4">Description</th>
                          <th className="py-3 px-4">Markets</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          ["Product Label", "Must include product name, composition, and specifications", "All markets"],
                          ["Batch Number", "Required for traceability and quality control", "All markets"],
                          ["Manufacturing Date", "Required for shelf life and freshness tracking", "EU, USA, Japan"],
                          ["Expiry Date", "Mandatory for perishable products", "All markets"],
                          ["Hazard Labels", "Required for chemicals and dangerous goods", "Global (GHS)"],
                          ["Storage Instructions", "Required for temperature-sensitive products", "All markets"],
                          ["Country of Origin", "Must be clearly visible on packaging", "All markets"],
                          ["Barcode/QR Code", "Required for retail distribution", "USA, EU, Japan"],
                        ].map((row, index) => (
                          <tr key={`pkg-row-${index}`} className="border-b border-slate-100 hover:bg-slate-50">
                            <td className="py-3 px-4 font-medium">{row[0]}</td>
                            <td className="py-3 px-4">{row[1]}</td>
                            <td className="py-3 px-4">{row[2]}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </SectionCard>

                <SectionCard activeSection={activeSection} id="testing_quality" title="Testing & Quality Standards">
                  <p className="mb-4 text-slate-700" data-testid="testing-intro">
                    Many {productLabel} products must undergo laboratory testing before export.
                    <span className="font-medium"> Quality testing ensures that the product meets international safety and performance standards. Buyers often request test reports from accredited laboratories before confirming large orders.</span>
                  </p>
                  
                  {/* Quality Verification Flow */}
                  <div className="flex flex-wrap items-center justify-center gap-2 mb-6 p-4 bg-green-50 rounded-lg">
                    {["Raw Material Testing", "Production QC", "Lab Certification", "Export Approval"].map((step, index) => (
                      <div key={`qa-step-${index}`} className="flex items-center">
                        <div className="flex items-center gap-2 px-4 py-2 bg-white border border-green-200 rounded-lg">
                          <div className="w-6 h-6 rounded-full bg-green-500 text-white flex items-center justify-center text-xs font-bold">{index + 1}</div>
                          <span className="text-sm font-medium text-green-800">{step}</span>
                        </div>
                        {index < 3 && (
                          <svg className="w-6 h-6 text-green-400 mx-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        )}
                      </div>
                    ))}
                  </div>
                  
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <tr>
                          <th className="py-3 px-4">Test Type</th>
                          <th className="py-3 px-4">Purpose</th>
                          <th className="py-3 px-4">Required For</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          ["Chemical Composition Test", "Verifies product purity and composition", "Chemicals, food products"],
                          ["Microbiological Test", "Ensures product is free from harmful microorganisms", "Food, pharmaceuticals"],
                          ["Heavy Metal Test", "Detects lead, mercury, cadmium contamination", "Food, cosmetics"],
                          ["Stability Test", "Ensures product maintains quality over shelf life", "Pharmaceuticals, food"],
                          ["Physical Properties Test", "Tests hardness, viscosity, particle size", "Industrial products"],
                          ["Performance Test", "Verifies product meets functional specifications", "Machinery, equipment"],
                        ].map((row, index) => (
                          <tr key={`test-row-${index}`} className="border-b border-slate-100 hover:bg-slate-50">
                            <td className="py-3 px-4 font-medium">{row[0]}</td>
                            <td className="py-3 px-4">{row[1]}</td>
                            <td className="py-3 px-4">{row[2]}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </SectionCard>

                <SectionCard activeSection={activeSection} id="barriers_for_exporters" title="Barriers for New Exporters">
                  <p className="mb-4 text-slate-700" data-testid="barriers-intro">
                    This section highlights common challenges faced by new {productLabel} exporters entering the global market.
                    <span className="font-medium"> Understanding these barriers helps exporters prepare better and avoid costly mistakes.</span>
                  </p>
                  
                  {/* Risk Indicators */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    {[
                      { barrier: "Certification Costs", level: "Medium", desc: "Obtaining international certifications requires investment", color: "yellow" },
                      { barrier: "Regulatory Complexity", level: "High", desc: "Different markets have different compliance rules", color: "red" },
                      { barrier: "Quality Consistency", level: "High", desc: "Buyers require consistent quality across shipments", color: "red" },
                      { barrier: "Logistics Challenges", level: "Medium", desc: "Shipping, customs, and delivery coordination", color: "yellow" },
                      { barrier: "Buyer Trust", level: "High", desc: "New exporters must establish credibility", color: "red" },
                      { barrier: "Payment Terms", level: "Medium", desc: "Managing letters of credit and payment cycles", color: "yellow" },
                    ].map((item, index) => (
                      <div key={`barrier-${index}`} className="flex items-center gap-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
                        <div className={`flex-shrink-0 w-3 h-12 rounded-full ${
                          item.color === "red" ? "bg-red-500" : "bg-yellow-500"
                        }`}></div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <h4 className="font-semibold text-slate-800">{item.barrier}</h4>
                            <span className={`text-xs font-medium px-2 py-1 rounded ${
                              item.level === "High" ? "bg-red-100 text-red-700" : "bg-yellow-100 text-yellow-700"
                            }`}>{item.level}</span>
                          </div>
                          <p className="text-sm text-slate-600 mt-1">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                    <p className="text-sm text-amber-800">
                      <span className="font-semibold">Recommendation:</span> {report.barriers_for_manufacturers || `New ${productLabel} exporters should start with pilot shipments to smaller buyers, build a track record, and gradually move to larger contracts as credibility increases.`}
                    </p>
                  </div>
                </SectionCard>

                <SectionCard activeSection={activeSection} id="readiness_checklist" title="Export Readiness Checklist">
                  <p className="mb-4 text-slate-700" data-testid="checklist-intro">
                    Use this checklist to self-evaluate your export readiness for {productLabel}.
                    <span className="font-medium"> Exporters should ensure that all items in this checklist are completed before initiating export shipments.</span>
                  </p>
                  
                  <div className="space-y-3">
                    {[
                      { item: "Required certifications obtained (ISO, FDA, CE, etc.)", category: "Certifications" },
                      { item: "Target market compliance requirements understood", category: "Compliance" },
                      { item: "Export documentation process established", category: "Documentation" },
                      { item: "Packaging meets international standards", category: "Packaging" },
                      { item: "Product labeling compliant with destination markets", category: "Labeling" },
                      { item: "Quality testing completed by accredited lab", category: "Testing" },
                      { item: "Logistics and shipping partner identified", category: "Logistics" },
                      { item: "Export pricing strategy defined", category: "Pricing" },
                      { item: "Payment terms and LC process understood", category: "Finance" },
                      { item: "Initial buyer contacts established", category: "Sales" },
                    ].map((check, index) => (
                      <div key={`check-${index}`} className="flex items-center gap-3 p-3 bg-white border border-slate-200 rounded-lg hover:border-blue-300 transition-colors">
                        <div className="flex-shrink-0 w-6 h-6 rounded border-2 border-slate-300 flex items-center justify-center">
                          <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                        <div className="flex-1">
                          <p className="text-sm text-slate-800">{check.item}</p>
                        </div>
                        <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-1 rounded">{check.category}</span>
                      </div>
                    ))}
                  </div>
                  
                  <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-sm text-green-800">
                      <span className="font-semibold">Success Tip:</span> Completing this checklist before your first export shipment significantly reduces the risk of shipment rejection, regulatory issues, and delays. {productLabel} exporters who prepare thoroughly convert buyers faster and build long-term relationships.
                    </p>
                  </div>
                </SectionCard>

                {/* ==================== END EXPORT READINESS SECTION ==================== */}

                {/* ==================== TRADE DEVELOPMENT RESOURCES SECTION ==================== */}

                <SectionCard activeSection={activeSection} id="major_trade_shows" title="Major Trade Shows">
                  <p className="mb-4 text-slate-700">
                    Trade shows are one of the most effective ways for {productLabel} exporters to meet international buyers.
                    <span className="font-medium"> Many exporters secure their first global customers through trade exhibitions.</span>
                  </p>
                  
                  {/* Event Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    {[
                      { name: `${productLabel} International Expo`, location: "Dubai, UAE", industry: `${productLabel} Trade`, exhibitors: "1,500+", visitors: "25,000+", next: "February 2026" },
                      { name: `Global ${productLabel} Summit`, location: "Frankfurt, Germany", industry: "Industry Trade", exhibitors: "2,000+", visitors: "35,000+", next: "May 2026" },
                      { name: "China Import Export Fair", location: "Guangzhou, China", industry: "Multi-sector", exhibitors: "25,000+", visitors: "200,000+", next: "April 2026" },
                      { name: `${productLabel} Asia Connect`, location: "Singapore", industry: "APAC Trade", exhibitors: "800+", visitors: "15,000+", next: "September 2026" },
                    ].map((show, index) => (
                      <div key={`show-card-${index}`} className="p-4 bg-white border border-slate-200 rounded-lg hover:shadow-md transition-shadow">
                        <h4 className="font-semibold text-blue-700">{show.name}</h4>
                        <p className="text-sm text-slate-600 mt-1">{show.location}</p>
                        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                          <div><span className="text-slate-500">Industry:</span> <span className="font-medium">{show.industry}</span></div>
                          <div><span className="text-slate-500">Exhibitors:</span> <span className="font-medium">{show.exhibitors}</span></div>
                          <div><span className="text-slate-500">Visitors:</span> <span className="font-medium">{show.visitors}</span></div>
                          <div><span className="text-slate-500">Next Event:</span> <span className="font-medium text-green-600">{show.next}</span></div>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="p-4 bg-blue-50 border border-blue-100 rounded-lg">
                    <p className="text-sm text-blue-800">
                      <span className="font-semibold">Insight:</span> Trade shows provide an opportunity to showcase {productLabel}, connect with international buyers, and understand industry trends.
                    </p>
                  </div>
                </SectionCard>

                <SectionCard activeSection={activeSection} id="industry_associations" title="Industry Associations">
                  <p className="mb-4 text-slate-700">
                    Industry associations help {productLabel} exporters with industry standards, market insights, networking opportunities, and advocacy.
                    <span className="font-medium"> Membership can help exporters stay informed and connected with industry leaders.</span>
                  </p>
                  
                  {/* Association Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                    {[
                      { name: "Federation of Indian Export Organisations", region: "India", industry: "Multi-sector", members: "100,000+" },
                      { name: "International Trade Centre", region: "Global", industry: "Trade Development", members: "Global Network" },
                      { name: "World Trade Organization", region: "Global", industry: "Trade Policy", members: "164 Countries" },
                      { name: "US Chamber of Commerce", region: "USA", industry: "Business", members: "3M+ Companies" },
                      { name: "European Business Council", region: "Europe", industry: "Trade", members: "20,000+" },
                      { name: "Asian Trade Association", region: "Asia-Pacific", industry: "Regional Trade", members: "50,000+" },
                    ].map((assoc, index) => (
                      <div key={`assoc-${index}`} className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                        <h4 className="font-semibold text-slate-800 text-sm">{assoc.name}</h4>
                        <div className="mt-2 space-y-1 text-xs">
                          <p><span className="text-slate-500">Region:</span> <span className="font-medium">{assoc.region}</span></p>
                          <p><span className="text-slate-500">Industry:</span> <span className="font-medium">{assoc.industry}</span></p>
                          <p><span className="text-slate-500">Members:</span> <span className="font-medium text-blue-600">{assoc.members}</span></p>
                        </div>
                      </div>
                    ))}
                  </div>
                </SectionCard>

                <SectionCard activeSection={activeSection} id="government_export_schemes" title="Government Export Schemes">
                  <p className="mb-4 text-slate-700">
                    Many governments provide financial incentives and support programs to encourage exports.
                    <span className="font-medium"> {productLabel} exporters should explore these programs to reduce costs and expand global reach.</span>
                  </p>
                  
                  {/* Benefit Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    {[
                      { scheme: "RoDTEP", benefit: "Refund of duties and taxes", eligibility: "Indian exporters", purpose: "Improve export competitiveness" },
                      { scheme: "Market Access Initiative", benefit: "Export promotion support", eligibility: "Registered exporters", purpose: "Market development activities" },
                      { scheme: "Export Credit Guarantee", benefit: "Export payment protection", eligibility: "All exporters", purpose: "Risk mitigation" },
                      { scheme: "Interest Equalization Scheme", benefit: "Reduced interest rates", eligibility: "MSME exporters", purpose: "Working capital support" },
                    ].map((scheme, index) => (
                      <div key={`scheme-${index}`} className="p-4 bg-green-50 border border-green-200 rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-8 h-8 rounded-full bg-green-500 text-white flex items-center justify-center text-xs font-bold">{index + 1}</div>
                          <h4 className="font-semibold text-green-800">{scheme.scheme}</h4>
                        </div>
                        <p className="text-sm text-green-700 font-medium">{scheme.benefit}</p>
                        <div className="mt-2 text-xs text-slate-600">
                          <p><span className="font-medium">Eligibility:</span> {scheme.eligibility}</p>
                          <p><span className="font-medium">Purpose:</span> {scheme.purpose}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </SectionCard>

                <SectionCard activeSection={activeSection} id="export_promotion_councils" title="Export Promotion Councils">
                  <p className="mb-4 text-slate-700">
                    Export Promotion Councils (EPCs) help {productLabel} exporters connect with global markets through buyer-seller meets, export training, market research, and trade delegations.
                  </p>
                  
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <tr>
                          <th className="py-3 px-4">Council</th>
                          <th className="py-3 px-4">Sector</th>
                          <th className="py-3 px-4">Services</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          ["Chemicals & Allied Products EPC", "Chemicals", "Trade fairs, buyer meets, market research"],
                          ["Engineering Export Promotion Council", "Engineering", "Trade delegations, export assistance"],
                          ["APEDA", "Food & Agriculture", "Market development, quality certification"],
                          ["Pharmaceuticals EPC", "Pharma", "Regulatory guidance, buyer connections"],
                          ["Gem & Jewellery EPC", "Jewellery", "International exhibitions, buyer sourcing"],
                        ].map((row, index) => (
                          <tr key={`epc-row-${index}`} className="border-b border-slate-100 hover:bg-slate-50">
                            <td className="py-3 px-4 font-medium">{row[0]}</td>
                            <td className="py-3 px-4">{row[1]}</td>
                            <td className="py-3 px-4">{row[2]}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </SectionCard>

                <SectionCard activeSection={activeSection} id="embassy_trade_offices" title="Embassy Trade Offices">
                  <p className="mb-4 text-slate-700">
                    Embassies and consulates have commercial sections dedicated to promoting trade.
                    <span className="font-medium"> They help {productLabel} exporters with market intelligence, business matchmaking, and regulatory guidance.</span>
                  </p>
                  
                  {/* Regional Contact Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    {[
                      { embassy: "US Commercial Service", region: "North America", services: "Market intelligence, buyer introductions" },
                      { embassy: "UK Dept for Business & Trade", region: "Europe", services: "Export support, trade missions" },
                      { embassy: "Indian Embassy Trade Wing", region: "Various", services: "Business facilitation, introductions" },
                      { embassy: "German Chamber of Commerce", region: "Germany/EU", services: "Market entry, partner search" },
                      { embassy: "Japan External Trade Org", region: "Asia-Pacific", services: "Trade promotion, matchmaking" },
                      { embassy: "UAE Trade Office", region: "Middle East", services: "Regional market access" },
                    ].map((office, index) => (
                      <div key={`embassy-${index}`} className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                        <h4 className="font-semibold text-blue-800 text-sm">{office.embassy}</h4>
                        <p className="text-xs text-blue-600 mt-1">{office.region}</p>
                        <p className="text-xs text-slate-600 mt-2">{office.services}</p>
                      </div>
                    ))}
                  </div>
                  
                  {/* Trade Network Strength Indicator */}
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                    <h4 className="font-semibold text-slate-800 mb-3">Trade Network Strength</h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {[
                        { resource: "Trade Shows", availability: "High" },
                        { resource: "Associations", availability: "High" },
                        { resource: "Government Support", availability: "High" },
                        { resource: "Trade Missions", availability: "Medium" },
                      ].map((item, index) => (
                        <div key={`network-${index}`} className="text-center">
                          <p className="text-xs text-slate-500">{item.resource}</p>
                          <span className={`text-sm font-semibold ${
                            item.availability === "High" ? "text-green-600" : "text-yellow-600"
                          }`}>{item.availability}</span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 text-center">
                      <span className="text-sm font-semibold text-green-700 bg-green-100 px-4 py-2 rounded-full">Trade Network Strength: Strong</span>
                    </div>
                  </div>
                </SectionCard>

                {/* ==================== END TRADE DEVELOPMENT RESOURCES ==================== */}

                {/* ==================== MARKET ENTRY STRATEGY SECTION ==================== */}

                <SectionCard activeSection={activeSection} id="best_entry_markets" title="Best Entry Markets">
                  <p className="mb-4 text-slate-700">
                    These markets show strong demand for {productLabel} combined with manageable competition, making them ideal entry points for exporters seeking to establish an international presence.
                  </p>
                  
                  {/* Ranking Chart */}
                  <div className="space-y-3 mb-6">
                    {[
                      { country: "UAE", score: 9.2, demand: "High", competition: "Low" },
                      { country: "Vietnam", score: 8.9, demand: "High", competition: "Medium" },
                      { country: "Poland", score: 8.3, demand: "Medium", competition: "Low" },
                      { country: "Mexico", score: 7.8, demand: "Medium", competition: "Medium" },
                      { country: "Indonesia", score: 7.5, demand: "High", competition: "Medium" },
                    ].map((market, index) => (
                      <div key={`entry-market-${index}`} className="flex items-center gap-4">
                        <span className="w-20 text-sm font-medium text-slate-700">{market.country}</span>
                        <div className="flex-1 bg-slate-100 rounded-full h-6 overflow-hidden">
                          <div 
                            className="h-full bg-gradient-to-r from-blue-500 to-blue-600 rounded-full flex items-center justify-end pr-2"
                            style={{ width: `${market.score * 10}%` }}
                          >
                            <span className="text-xs font-bold text-white">{market.score}</span>
                          </div>
                        </div>
                        <span className={`text-xs px-2 py-1 rounded ${
                          market.competition === "Low" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"
                        }`}>{market.competition} Competition</span>
                      </div>
                    ))}
                  </div>
                </SectionCard>

                <SectionCard activeSection={activeSection} id="recommended_target_countries" title="Recommended Target Countries">
                  <p className="mb-4 text-slate-700">
                    Beyond top entry markets, these countries offer long-term growth opportunities for {productLabel} exporters once initial markets are established.
                  </p>
                  
                  {/* Opportunity Tiers */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                      <h4 className="font-semibold text-green-800 mb-3">Tier 1: Immediate Opportunity</h4>
                      <ul className="space-y-2">
                        {["UAE", "Vietnam", "Poland", "Singapore"].map((country, i) => (
                          <li key={`tier1-${i}`} className="flex items-center gap-2 text-sm text-green-700">
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><circle cx="10" cy="10" r="4"/></svg>
                            {country}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                      <h4 className="font-semibold text-blue-800 mb-3">Tier 2: Growth Potential</h4>
                      <ul className="space-y-2">
                        {["Indonesia", "Mexico", "Turkey", "Thailand"].map((country, i) => (
                          <li key={`tier2-${i}`} className="flex items-center gap-2 text-sm text-blue-700">
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><circle cx="10" cy="10" r="4"/></svg>
                            {country}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
                      <h4 className="font-semibold text-purple-800 mb-3">Tier 3: Strategic Expansion</h4>
                      <ul className="space-y-2">
                        {["Brazil", "China", "USA", "Germany"].map((country, i) => (
                          <li key={`tier3-${i}`} className="flex items-center gap-2 text-sm text-purple-700">
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><circle cx="10" cy="10" r="4"/></svg>
                            {country}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </SectionCard>

                <SectionCard activeSection={activeSection} id="distribution_channels" title="Distribution Channels">
                  <p className="mb-4 text-slate-700">
                    Understanding how {productLabel} typically reaches buyers in international markets is critical for planning your export strategy.
                  </p>
                  
                  {/* Distribution Flow Diagram */}
                  <div className="flex flex-col items-center gap-2 mb-6 p-6 bg-slate-50 rounded-lg">
                    {[
                      { step: "Exporter", icon: "🏭", desc: "Your manufacturing facility" },
                      { step: "Distributor / Agent", icon: "🤝", desc: "Local market partner" },
                      { step: "Manufacturer / Retailer", icon: "🏪", desc: "End buyer or processor" },
                      { step: "End Consumer", icon: "👥", desc: "Final product user" },
                    ].map((item, index) => (
                      <div key={`dist-${index}`} className="flex flex-col items-center">
                        <div className="px-6 py-3 bg-blue-600 text-white rounded-lg font-medium flex items-center gap-2">
                          <span className="text-xl">{item.icon}</span>
                          <span>{item.step}</span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">{item.desc}</p>
                        {index < 3 && (
                          <svg className="w-6 h-8 text-blue-400 my-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                          </svg>
                        )}
                      </div>
                    ))}
                  </div>
                  
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <tr>
                          <th className="py-3 px-4">Channel</th>
                          <th className="py-3 px-4">Description</th>
                          <th className="py-3 px-4">Best For</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          ["Direct Sales", "Selling directly to manufacturers or large buyers", "Large volume orders"],
                          ["Distributors", "Local companies distributing products in the market", "Market penetration"],
                          ["Trading Companies", "Intermediaries handling international trade", "New exporters"],
                          ["B2B Platforms", "Online marketplaces connecting buyers and suppliers", "Lead generation"],
                        ].map((row, index) => (
                          <tr key={`channel-${index}`} className="border-b border-slate-100 hover:bg-slate-50">
                            <td className="py-3 px-4 font-medium">{row[0]}</td>
                            <td className="py-3 px-4">{row[1]}</td>
                            <td className="py-3 px-4">{row[2]}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </SectionCard>

                <SectionCard activeSection={activeSection} id="local_partner_opportunities" title="Local Partner Opportunities">
                  <p className="mb-4 text-slate-700">
                    Working with a local partner can significantly accelerate {productLabel} market entry by providing distribution networks, regulatory compliance, and customer relationships.
                  </p>
                  
                  {/* Partner Ecosystem */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    {[
                      { type: "Import Agents", role: "Handle customs clearance and import documentation", benefit: "Faster market access" },
                      { type: "Distributors", role: "Sell products to local buyers through established networks", benefit: "Wider market reach" },
                      { type: "Sales Representatives", role: "Promote products to industrial buyers", benefit: "Direct buyer relationships" },
                      { type: "Joint Venture Partners", role: "Establish local manufacturing or processing", benefit: "Long-term presence" },
                    ].map((partner, index) => (
                      <div key={`partner-${index}`} className="p-4 bg-white border border-slate-200 rounded-lg hover:border-blue-300 transition-colors">
                        <h4 className="font-semibold text-slate-800">{partner.type}</h4>
                        <p className="text-sm text-slate-600 mt-1">{partner.role}</p>
                        <div className="mt-2 flex items-center gap-1">
                          <svg className="w-4 h-4 text-green-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/></svg>
                          <span className="text-xs text-green-600 font-medium">{partner.benefit}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </SectionCard>

                <SectionCard activeSection={activeSection} id="trade_routes_logistics" title="Trade Routes & Logistics">
                  <p className="mb-4 text-slate-700">
                    Efficient logistics are essential for {productLabel} export success. Understanding major shipping routes helps estimate delivery times and manage costs.
                  </p>
                  
                  {/* Shipping Routes */}
                  <div className="overflow-x-auto mb-6">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <tr>
                          <th className="py-3 px-4">Route</th>
                          <th className="py-3 px-4">Transit Time</th>
                          <th className="py-3 px-4">Major Ports</th>
                          <th className="py-3 px-4">Cost Level</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          ["India → UAE", "5–7 days", "Nhava Sheva → Jebel Ali", "Low"],
                          ["India → Singapore", "7–10 days", "Chennai → Singapore", "Low"],
                          ["India → Europe", "20–25 days", "Mundra → Rotterdam", "Medium"],
                          ["India → USA East", "25–30 days", "Nhava Sheva → New York", "High"],
                          ["India → USA West", "30–35 days", "Chennai → Los Angeles", "High"],
                        ].map((route, index) => (
                          <tr key={`route-${index}`} className="border-b border-slate-100 hover:bg-slate-50">
                            <td className="py-3 px-4 font-medium">{route[0]}</td>
                            <td className="py-3 px-4">{route[1]}</td>
                            <td className="py-3 px-4">{route[2]}</td>
                            <td className="py-3 px-4">
                              <span className={`text-xs px-2 py-1 rounded ${
                                route[3] === "Low" ? "bg-green-100 text-green-700" :
                                route[3] === "Medium" ? "bg-yellow-100 text-yellow-700" :
                                "bg-red-100 text-red-700"
                              }`}>{route[3]}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  
                  {/* Entry Difficulty Indicator */}
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                    <h4 className="font-semibold text-slate-800 mb-3">Market Entry Difficulty by Region</h4>
                    <div className="flex items-center gap-2 mb-4">
                      <span className="text-xs text-slate-500">Low</span>
                      <div className="flex-1 h-3 bg-gradient-to-r from-green-400 via-yellow-400 to-red-400 rounded-full"></div>
                      <span className="text-xs text-slate-500">High</span>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                      {[
                        { country: "UAE", level: "Low" },
                        { country: "Vietnam", level: "Medium" },
                        { country: "USA", level: "Medium" },
                        { country: "Brazil", level: "High" },
                      ].map((item, index) => (
                        <div key={`difficulty-${index}`} className="text-center p-2 bg-white rounded border border-slate-200">
                          <p className="text-sm font-medium text-slate-700">{item.country}</p>
                          <span className={`text-xs font-semibold ${
                            item.level === "Low" ? "text-green-600" :
                            item.level === "Medium" ? "text-yellow-600" : "text-red-600"
                          }`}>{item.level}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </SectionCard>

                {/* ==================== END MARKET ENTRY STRATEGY ==================== */}

                {/* ==================== HOW ALTUS CONNECT HELPS SECTION ==================== */}

                <SectionCard activeSection={activeSection} id="market_opportunity_identification" title="Market Opportunity Identification">
                  <p className="mb-4 text-slate-700">
                    Based on the global trade analysis for <span className="font-semibold text-blue-700">{productLabel}</span>, several international markets show strong demand and active import activity.
                    <span className="font-medium"> Altus Connect helps exporters turn these insights into actionable opportunities.</span>
                  </p>
                  
                  <div className="overflow-x-auto mb-6">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-blue-50 text-blue-800">
                        <tr>
                          <th className="py-3 px-4">Service</th>
                          <th className="py-3 px-4">What Altus Connect Does</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          ["Demand Analysis", `Identify countries actively importing ${productLabel}`],
                          ["Opportunity Mapping", "Identify markets with supply gaps and unmet demand"],
                          ["Market Prioritization", "Recommend the best countries to target first"],
                          ["Competitive Intelligence", "Analyze competitor positioning in target markets"],
                        ].map((row, index) => (
                          <tr key={`opp-${index}`} className="border-b border-slate-100 hover:bg-blue-50">
                            <td className="py-3 px-4 font-medium">{row[0]}</td>
                            <td className="py-3 px-4">{row[1]}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-800">
                      <span className="font-semibold">Key Benefit:</span> Instead of approaching markets randomly, Altus Connect helps {productLabel} exporters focus on countries where demand already exists.
                    </p>
                  </div>
                </SectionCard>

                <SectionCard activeSection={activeSection} id="buyer_identification" title="Buyer Identification">
                  <p className="mb-4 text-slate-700">
                    Altus Connect identifies companies worldwide that import or use <span className="font-semibold text-blue-700">{productLabel}</span> in their manufacturing or distribution networks.
                  </p>
                  
                  {/* Buyer Ecosystem Diagram */}
                  <div className="flex flex-col items-center gap-2 mb-6 p-6 bg-gradient-to-b from-blue-50 to-white rounded-lg">
                    {[
                      { step: "Exporter (You)", color: "bg-blue-600" },
                      { step: "Importer / Distributor", color: "bg-blue-500" },
                      { step: "Manufacturer", color: "bg-blue-400" },
                      { step: "End Industry", color: "bg-blue-300" },
                    ].map((item, index) => (
                      <div key={`buyer-flow-${index}`} className="flex flex-col items-center">
                        <div className={`px-6 py-3 ${item.color} text-white rounded-lg font-medium`}>{item.step}</div>
                        {index < 3 && (
                          <svg className="w-6 h-8 text-blue-400 my-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                          </svg>
                        )}
                      </div>
                    ))}
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {[
                      { type: "Importers", desc: `Companies importing ${productLabel}` },
                      { type: "Distributors", desc: "Regional distribution networks" },
                      { type: "Manufacturers", desc: "Using as raw material" },
                      { type: "Trading Companies", desc: "International trade facilitators" },
                    ].map((buyer, index) => (
                      <div key={`buyer-type-${index}`} className="p-3 bg-slate-50 rounded-lg text-center">
                        <h4 className="font-semibold text-slate-800 text-sm">{buyer.type}</h4>
                        <p className="text-xs text-slate-500 mt-1">{buyer.desc}</p>
                      </div>
                    ))}
                  </div>
                </SectionCard>

                <SectionCard activeSection={activeSection} id="targeted_buyer_outreach" title="Targeted Buyer Outreach">
                  <p className="mb-4 text-slate-700">
                    Once relevant buyers of <span className="font-semibold text-blue-700">{productLabel}</span> are identified, Altus Connect helps exporters reach out through targeted outreach strategies.
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                      { channel: "Email Outreach", desc: "Contact procurement teams directly with product information", icon: "✉️" },
                      { channel: "LinkedIn Outreach", desc: "Connect with sourcing managers and decision makers", icon: "💼" },
                      { channel: "Industry Networks", desc: "Engage through trade communities and associations", icon: "🌐" },
                    ].map((channel, index) => (
                      <div key={`outreach-${index}`} className="p-4 bg-white border border-slate-200 rounded-lg text-center hover:border-blue-300 transition-colors">
                        <span className="text-3xl">{channel.icon}</span>
                        <h4 className="font-semibold text-slate-800 mt-2">{channel.channel}</h4>
                        <p className="text-xs text-slate-500 mt-1">{channel.desc}</p>
                      </div>
                    ))}
                  </div>
                  
                  <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-sm text-green-800">
                      <span className="font-semibold">Result:</span> Targeted outreach ensures you approach companies already buying or using {productLabel}, increasing inquiry conversion rates.
                    </p>
                  </div>
                </SectionCard>

                <SectionCard activeSection={activeSection} id="inquiry_lead_generation" title="Inquiry & Lead Generation">
                  <p className="mb-4 text-slate-700">
                    Through structured outreach and buyer engagement, Altus Connect helps generate inquiries from companies looking to source <span className="font-semibold text-blue-700">{productLabel}</span>.
                  </p>
                  
                  {/* Lead Generation Funnel */}
                  <div className="flex flex-col items-center gap-1 mb-6 p-6 bg-gradient-to-b from-slate-50 to-white rounded-lg">
                    {[
                      { step: "Buyer Identification", width: "100%", color: "bg-slate-300" },
                      { step: "Buyer Outreach", width: "85%", color: "bg-blue-300" },
                      { step: "Buyer Responses", width: "65%", color: "bg-blue-400" },
                      { step: "Qualified Inquiries", width: "45%", color: "bg-blue-500" },
                      { step: "Export Opportunities", width: "30%", color: "bg-green-500" },
                    ].map((item, index) => (
                      <div 
                        key={`funnel-${index}`}
                        className={`${item.color} text-white text-center py-2 rounded text-sm font-medium transition-all`}
                        style={{ width: item.width }}
                      >
                        {item.step}
                      </div>
                    ))}
                  </div>
                  
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <tr>
                          <th className="py-3 px-4">Step</th>
                          <th className="py-3 px-4">Description</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          ["Buyer Research", `Identify qualified buyers of ${productLabel}`],
                          ["Outreach Campaign", "Contact buyers with product information"],
                          ["Buyer Engagement", "Respond to buyer interest and questions"],
                          ["Inquiry Development", "Generate potential export leads"],
                        ].map((row, index) => (
                          <tr key={`lead-${index}`} className="border-b border-slate-100">
                            <td className="py-3 px-4 font-medium">{row[0]}</td>
                            <td className="py-3 px-4">{row[1]}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </SectionCard>

                <SectionCard activeSection={activeSection} id="buyer_introductions" title="Buyer Introductions">
                  <p className="mb-4 text-slate-700">
                    Altus Connect facilitates introductions to companies actively sourcing <span className="font-semibold text-blue-700">{productLabel}</span>, helping you connect with procurement teams and sourcing managers.
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    {[
                      { support: "Buyer Shortlists", desc: "Curated list of qualified buyers in target markets", icon: "📋" },
                      { support: "Procurement Contacts", desc: "Access to sourcing teams and decision makers", icon: "👥" },
                      { support: "Business Introductions", desc: "Facilitate initial communication and meetings", icon: "🤝" },
                    ].map((item, index) => (
                      <div key={`intro-${index}`} className="p-4 bg-blue-50 border border-blue-200 rounded-lg text-center">
                        <span className="text-3xl">{item.icon}</span>
                        <h4 className="font-semibold text-blue-800 mt-2">{item.support}</h4>
                        <p className="text-xs text-blue-600 mt-1">{item.desc}</p>
                      </div>
                    ))}
                  </div>
                  
                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                    <p className="text-sm text-amber-800">
                      <span className="font-semibold">Key Insight:</span> Connecting with the right decision-maker significantly improves the chances of converting opportunities into export orders for {productLabel}.
                    </p>
                  </div>
                </SectionCard>

                <SectionCard activeSection={activeSection} id="export_growth_support" title="Export Growth Support">
                  <p className="mb-4 text-slate-700">
                    Export success requires continuous market engagement and relationship building. Altus Connect supports <span className="font-semibold text-blue-700">{productLabel}</span> exporters in building sustainable international sales channels.
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    {[
                      { area: "Market Expansion", desc: "Identify new countries with growing demand", color: "green" },
                      { area: "Buyer Network", desc: "Build relationships with global buyers", color: "blue" },
                      { area: "Export Strategy", desc: "Improve market entry and conversion strategies", color: "purple" },
                    ].map((item, index) => (
                      <div key={`growth-${index}`} className={`p-4 border-l-4 rounded-lg bg-slate-50 ${
                        item.color === "green" ? "border-green-500" :
                        item.color === "blue" ? "border-blue-500" : "border-purple-500"
                      }`}>
                        <h4 className="font-semibold text-slate-800">{item.area}</h4>
                        <p className="text-sm text-slate-600 mt-1">{item.desc}</p>
                      </div>
                    ))}
                  </div>
                  
                  <div className="p-6 bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg text-white text-center">
                    <h4 className="text-lg font-bold">Ready to Export {productLabel}?</h4>
                    <p className="text-sm text-blue-100 mt-2">Altus Connect helps you identify global buyers and generate export inquiries.</p>
                    <div className="mt-4">
                      <Button 
                        onClick={() => setActiveSection("executive_summary")}
                        className="bg-white text-blue-700 hover:bg-blue-50"
                      >
                        Start Your Export Journey
                      </Button>
                    </div>
                  </div>
                </SectionCard>

                {/* ==================== END HOW ALTUS CONNECT HELPS ==================== */}


              </div>
            ) : !generating && (
              <Card className="bg-gradient-to-br from-blue-50 to-slate-50 border border-slate-200" data-testid="dashboard-empty-state-card">
                <CardContent className="p-8 flex flex-col items-center justify-center gap-4 text-center">
                  <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center">
                    <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-slate-800">Search for a Product</p>
                    <p className="text-sm text-slate-500 mt-1">Use the search box to generate an export opportunity report</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {report && (
              <section className="mt-6 rounded-xl border border-slate-200 bg-gradient-to-r from-blue-50 to-slate-50 p-5" data-testid="dashboard-download-section">
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col items-center justify-center gap-3 md:flex-row md:justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900" data-testid="download-section-title">Download & Share Report</h3>
                      <p className="text-sm text-slate-600">Get a professionally formatted PDF or share this report via link or email.</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        onClick={() => {
                          generateExportReportPDF(reportData, productLabel);
                          toast.success("PDF downloaded successfully!");
                        }}
                        className="gap-2"
                        data-testid="download-pdf-button"
                      >
                        <Download className="h-4 w-4" />
                        Download PDF
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          const shareUrl = `${window.location.origin}/dashboard?product=${encodeURIComponent(productLabel)}`;
                          navigator.clipboard.writeText(shareUrl);
                          toast.success("Report link copied to clipboard!");
                        }}
                        className="gap-2"
                        data-testid="share-link-button"
                      >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" /></svg>
                        Copy Link
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          const shareUrl = `${window.location.origin}/dashboard?product=${encodeURIComponent(productLabel)}`;
                          const subject = `Export Opportunity Report: ${productLabel}`;
                          const body = `Check out this Global Export Opportunity Report for ${productLabel}:\n\n${shareUrl}\n\nGenerated by Altus Connect - Export Intelligence Platform`;
                          window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
                        }}
                        className="gap-2"
                        data-testid="share-email-button"
                      >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                        Share via Email
                      </Button>
                    </div>
                  </div>
                </div>
              </section>
            )}

            <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5" data-testid="dashboard-static-contact-section">
              <h2 className="text-2xl font-semibold text-slate-900" data-testid="dashboard-static-contact-title">Talk to our export advisory team</h2>
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2" data-testid="dashboard-static-contact-grid">
                <form className="grid grid-cols-1 gap-3" onSubmit={handleSubmitLead} data-testid="dashboard-static-contact-form">
                  <div className="space-y-1"><Label>Name *</Label><Input value={leadForm.name} onChange={(e) => updateLeadField("name", e.target.value)} required data-testid="dashboard-static-name-input" /></div>
                  <div className="space-y-1"><Label>Company Name</Label><Input value={leadForm.company_name} onChange={(e) => updateLeadField("company_name", e.target.value)} data-testid="dashboard-static-company-input" /></div>
                  <div className="space-y-1"><Label>Email *</Label><Input type="email" value={leadForm.email} onChange={(e) => updateLeadField("email", e.target.value)} required data-testid="dashboard-static-email-input" /></div>
                  <div className="space-y-1"><Label>Phone Number *</Label><Input value={leadForm.phone} onChange={(e) => updateLeadField("phone", e.target.value)} required data-testid="dashboard-static-phone-input" /></div>
                  <div className="space-y-1"><Label>Products you want to export *</Label><Input value={reportData?.product_name || queryProduct} readOnly data-testid="dashboard-static-product-readonly" /></div>
                  <div className="space-y-1"><Label>Message</Label><Textarea rows={4} value={leadForm.message} onChange={(e) => updateLeadField("message", e.target.value)} data-testid="dashboard-static-message-input" /></div>
                  <div><Button type="submit" disabled={submittingLead} className="w-full md:w-1/2" data-testid="dashboard-static-submit-button">{submittingLead ? "Submitting..." : "Submit Inquiry"}</Button></div>
                </form>

                <div className="overflow-hidden rounded-lg border border-slate-200" data-testid="dashboard-static-contact-photo-wrap">
                  <img src="/contact-trade-map.jpg" alt="Global map with trade connections" className="h-full min-h-[360px] w-full object-cover object-center" data-testid="dashboard-static-contact-photo" />
                </div>
              </div>
            </section>

            <footer className="mt-6 border-t border-slate-200 bg-white/80" data-testid="dashboard-static-footer">
              <div className="w-full px-4 py-5 text-sm md:px-6" data-testid="dashboard-static-footer-content">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between" data-testid="dashboard-static-footer-main-row">
                  <div data-testid="dashboard-static-footer-left">
                    <p className="font-semibold">Altus Edge LLP</p>
                    <p className="mt-2 whitespace-pre-line text-slate-600">
                      Plot 6, Tajpur Mod, Goyla Gaon
                      {"\n"}Najafgarh, New Delhi 110071, INDIA
                    </p>
                  </div>
                  <div className="md:text-right" data-testid="dashboard-static-footer-right">
                    <p>Email: info@altusconnect.com</p>
                    <p className="mt-1">Phone (US): +1 646 762 5015</p>
                    <p className="mt-1">Phone (India): +91 99583 77053</p>
                  </div>
                </div>
                <div className="mt-4 border-t border-slate-200 pt-3 text-center text-xs text-slate-500">
                  Turning global trade data into actionable export opportunities for manufacturers and exporters.
                </div>
              </div>
            </footer>
          </section>
        </div>
      </main>

      <AuthModal open={showAuthModal} onOpenChange={setShowAuthModal} onSuccess={loadSavedReports} />
    </div>
  );
}
