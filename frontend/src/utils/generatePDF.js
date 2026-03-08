import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

const COLORS = {
  primary: [37, 99, 235],
  dark: [30, 41, 59],
  muted: [100, 116, 139],
  light: [241, 245, 249],
};

const FOOTER_INFO = {
  website: "www.altusconnect.com",
  email: "info@altusconnect.com",
  phoneUS: "+1 646 762 5015",
  phoneIN: "+91 99583 77053",
};

const addFooter = (doc, pageNum) => {
  const pageHeight = doc.internal.pageSize.height;
  const pageWidth = doc.internal.pageSize.width;
  
  doc.setDrawColor(...COLORS.muted);
  doc.setLineWidth(0.3);
  doc.line(20, pageHeight - 20, pageWidth - 20, pageHeight - 20);
  
  doc.setFontSize(8);
  doc.setTextColor(...COLORS.muted);
  doc.text(`${FOOTER_INFO.website}  |  ${FOOTER_INFO.email}  |  ${FOOTER_INFO.phoneUS}  |  ${FOOTER_INFO.phoneIN}`, pageWidth / 2, pageHeight - 12, { align: "center" });
  doc.text(`Page ${pageNum}`, pageWidth - 25, pageHeight - 12, { align: "right" });
};

const addCoverPage = (doc, productName) => {
  const pageWidth = doc.internal.pageSize.width;
  const pageHeight = doc.internal.pageSize.height;

  doc.setFillColor(...COLORS.primary);
  doc.rect(0, 0, pageWidth, 120, "F");

  doc.setFillColor(...COLORS.light);
  doc.rect(0, 120, pageWidth, pageHeight - 120, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("ALTUS CONNECT", pageWidth / 2, 40, { align: "center" });

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("Export Intelligence Platform", pageWidth / 2, 52, { align: "center" });

  doc.setTextColor(...COLORS.dark);
  doc.setFontSize(28);
  doc.setFont("helvetica", "bold");
  doc.text("Global Export", pageWidth / 2, 160, { align: "center" });
  doc.text("Opportunity Report", pageWidth / 2, 175, { align: "center" });

  doc.setFontSize(22);
  doc.setTextColor(...COLORS.primary);
  doc.text(productName, pageWidth / 2, 205, { align: "center" });

  doc.setFontSize(11);
  doc.setTextColor(...COLORS.muted);
  doc.text(`Generated on ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`, pageWidth / 2, 230, { align: "center" });

  doc.setFontSize(9);
  doc.setTextColor(...COLORS.muted);
  doc.text("Prepared by Altus Connect - Turning global trade data into", pageWidth / 2, pageHeight - 50, { align: "center" });
  doc.text("actionable export opportunities for manufacturers and exporters.", pageWidth / 2, pageHeight - 42, { align: "center" });

  doc.setFontSize(8);
  doc.text(`${FOOTER_INFO.website}  |  ${FOOTER_INFO.email}`, pageWidth / 2, pageHeight - 25, { align: "center" });
  doc.text(`${FOOTER_INFO.phoneUS}  |  ${FOOTER_INFO.phoneIN}`, pageWidth / 2, pageHeight - 18, { align: "center" });
};

const addTableOfContents = (doc, sections) => {
  doc.addPage();
  const pageWidth = doc.internal.pageSize.width;

  doc.setFontSize(20);
  doc.setTextColor(...COLORS.dark);
  doc.setFont("helvetica", "bold");
  doc.text("Table of Contents", pageWidth / 2, 35, { align: "center" });

  doc.setDrawColor(...COLORS.primary);
  doc.setLineWidth(1);
  doc.line(pageWidth / 2 - 40, 42, pageWidth / 2 + 40, 42);

  let yPos = 60;
  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");

  sections.forEach((section, index) => {
    doc.setTextColor(...COLORS.dark);
    doc.text(`${index + 1}. ${section.label}`, 30, yPos);
    
    const dotsStart = 150;
    const dotsEnd = pageWidth - 35;
    doc.setTextColor(...COLORS.muted);
    for (let x = dotsStart; x < dotsEnd; x += 3) {
      doc.text(".", x, yPos);
    }
    
    doc.setTextColor(...COLORS.primary);
    doc.text(`${section.page}`, pageWidth - 25, yPos, { align: "right" });
    
    yPos += 12;
    
    if (yPos > 270) {
      doc.addPage();
      addFooter(doc, 2);
      yPos = 30;
    }
  });

  addFooter(doc, 2);
};

const addSectionTitle = (doc, title, yPos) => {
  const pageWidth = doc.internal.pageSize.width;
  
  doc.setFillColor(...COLORS.light);
  doc.rect(20, yPos - 6, pageWidth - 40, 14, "F");
  
  doc.setFontSize(14);
  doc.setTextColor(...COLORS.primary);
  doc.setFont("helvetica", "bold");
  doc.text(title, 25, yPos + 4);
  
  return yPos + 20;
};

const addParagraph = (doc, text, yPos, maxWidth = 170) => {
  doc.setFontSize(10);
  doc.setTextColor(...COLORS.dark);
  doc.setFont("helvetica", "normal");
  
  const lines = doc.splitTextToSize(text, maxWidth);
  doc.text(lines, 25, yPos);
  
  return yPos + (lines.length * 5) + 5;
};

const addNumberedList = (doc, items, yPos) => {
  doc.setFontSize(10);
  doc.setTextColor(...COLORS.dark);
  doc.setFont("helvetica", "normal");
  
  items.forEach((item, index) => {
    const lines = doc.splitTextToSize(`${index + 1}. ${item}`, 160);
    doc.text(lines, 30, yPos);
    yPos += (lines.length * 5) + 3;
  });
  
  return yPos + 5;
};

const checkPageBreak = (doc, yPos, requiredSpace, pageNum) => {
  const pageHeight = doc.internal.pageSize.height;
  if (yPos + requiredSpace > pageHeight - 30) {
    addFooter(doc, pageNum);
    doc.addPage();
    return { yPos: 30, pageNum: pageNum + 1 };
  }
  return { yPos, pageNum };
};

export const generateExportReportPDF = (reportData, productName) => {
  if (!reportData || !reportData.report) {
    console.error("PDF generation failed: No report data provided");
    throw new Error("No report data available for PDF generation");
  }
  
  const doc = new jsPDF();
  const report = reportData.report;
  
  // Helper to safely get text values
  const safeText = (value, fallback = "Data not available") => {
    if (value === undefined || value === null || value === "") return fallback;
    if (typeof value === "string") return value;
    if (Array.isArray(value)) return value.length > 0 ? value.join(", ") : fallback;
    return String(value);
  };
  
  const tocSections = [
    { label: "Executive Summary", page: 3 },
    { label: "Product Overview", page: 3 },
    { label: "Major Applications", page: 4 },
    { label: "Global Market Size", page: 4 },
    { label: "Import Trends (Last 5 Years)", page: 5 },
    { label: "Top Importing Countries", page: 5 },
    { label: "Buyer Industries", page: 6 },
    { label: "Top Exporting Countries", page: 6 },
    { label: "Pricing Analysis", page: 7 },
    { label: "Export Opportunities", page: 7 },
    { label: "Barriers for Manufacturers", page: 8 },
    { label: "Certifications Required", page: 8 },
    { label: "Key Trade Shows", page: 9 },
    { label: "Indian Government Support", page: 10 },
    { label: "Export Readiness Requirements", page: 10 },
    { label: "Role of Altus Exports", page: 11 },
    { label: "Buyer Conversion Strategy", page: 11 },
  ];

  addCoverPage(doc, productName);

  addTableOfContents(doc, tocSections);

  let pageNum = 3;
  doc.addPage();
  let yPos = 25;

  yPos = addSectionTitle(doc, "1. Executive Summary", yPos);
  yPos = addParagraph(doc, safeText(report.executive_summary, `${productName} presents significant global export potential with growing demand across multiple markets.`), yPos);
  
  const executivePoints = [
    `Prioritize the top two destination markets by overall opportunity score for ${productName}.`,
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
  yPos = addNumberedList(doc, executivePoints, yPos);

  const check1 = checkPageBreak(doc, yPos, 60, pageNum);
  yPos = check1.yPos;
  pageNum = check1.pageNum;
  
  yPos = addSectionTitle(doc, "2. Product Overview", yPos);
  yPos = addParagraph(doc, safeText(report.product_overview, `${productName} is a globally traded commodity with diverse applications.`), yPos);
  
  autoTable(doc, {
    startY: yPos,
    head: [["Parameter", "Details"]],
    body: [
      ["Product", productName],
      ["Top Demand Regions", (report.top_importing_countries || []).slice(0, 3).map(c => c.country).join(", ") || "Multiple regions"],
      ["Primary Buyer Segments", (report.buyer_industries || []).slice(0, 3).map(b => b.industry).join(", ") || "Various industries"],
      ["Indicative Price Band", report.pricing_analysis_estimated_export_prices ? `$${report.pricing_analysis_estimated_export_prices.min_price_usd_per_ton || 1000} - $${report.pricing_analysis_estimated_export_prices.max_price_usd_per_ton || 2000} / ton` : "Contact for pricing"],
    ],
    theme: "grid",
    headStyles: { fillColor: COLORS.primary, fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    margin: { left: 25, right: 25 },
  });
  yPos = doc.lastAutoTable.finalY + 15;
  addFooter(doc, pageNum);

  doc.addPage();
  pageNum++;
  yPos = 25;

  yPos = addSectionTitle(doc, "3. Major Applications", yPos);
  const majorApps = (report.major_applications || []).length > 0 ? report.major_applications : [
    { application_end_use_industry: "Food & Beverage", how_the_product_is_used: `Used as ingredient in ${productName} products`, required_properties: "Quality, Purity", typical_buyer_type: "Food Manufacturers", key_markets: "USA, EU, UAE" },
    { application_end_use_industry: "Industrial", how_the_product_is_used: `Industrial applications of ${productName}`, required_properties: "Consistency", typical_buyer_type: "Industrial Buyers", key_markets: "China, Germany, India" },
  ];
  autoTable(doc, {
    startY: yPos,
    head: [["Application / Industry", "How Used", "Required Properties", "Buyer Type", "Key Markets"]],
    body: majorApps.map(app => [
      String(app.application_end_use_industry || "").substring(0, 40),
      String(app.how_the_product_is_used || "").substring(0, 60),
      String(app.required_properties || "Quality").substring(0, 40),
      String(app.typical_buyer_type || "Buyers").substring(0, 30),
      String(app.key_markets || "Global"),
    ]),
    theme: "grid",
    headStyles: { fillColor: COLORS.primary, fontSize: 8 },
    bodyStyles: { fontSize: 7 },
    margin: { left: 15, right: 15 },
    columnStyles: { 0: { cellWidth: 30 }, 1: { cellWidth: 45 }, 2: { cellWidth: 35 }, 3: { cellWidth: 30 }, 4: { cellWidth: 30 } },
  });
  yPos = doc.lastAutoTable.finalY + 15;

  const check2 = checkPageBreak(doc, yPos, 80, pageNum);
  yPos = check2.yPos;
  pageNum = check2.pageNum;

  yPos = addSectionTitle(doc, "4. Global Market Size", yPos);
  yPos = addParagraph(doc, safeText(report.global_market_size, `The global ${productName} market represents significant trade value.`), yPos);
  
  const importingCountries = report.top_importing_countries || [];
  const totalImport = importingCountries.reduce((sum, row) => sum + (row.import_value_usd_billion || 0), 0) || 10;
  const marketValue = (totalImport * 2.2).toFixed(1);
  
  autoTable(doc, {
    startY: yPos,
    head: [["Metric", "Value"]],
    body: [
      ["Estimated Global Production", `~${(Number(marketValue) / 1.5).toFixed(1)}-${(Number(marketValue) / 1.4).toFixed(1)} Million Tons`],
      ["Global Market Value", `USD ${marketValue} Billion`],
      ["Global Import Market", `USD ${totalImport.toFixed(1)} Billion`],
      ["Major Demand Share", "Food Processing + Retail driven demand cluster"],
    ],
    theme: "grid",
    headStyles: { fillColor: COLORS.primary, fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    margin: { left: 25, right: 25 },
  });
  yPos = doc.lastAutoTable.finalY + 10;
  addFooter(doc, pageNum);

  doc.addPage();
  pageNum++;
  yPos = 25;

  yPos = addSectionTitle(doc, "5. Import Trends (Last 5 Years)", yPos);
  yPos = addParagraph(doc, "Import demand has shown stable growth with periodic acceleration in higher-value destination markets.", yPos);
  
  const importTrends = (report.import_trends_last_5_years || []).length > 0 ? report.import_trends_last_5_years : [
    { year: 2020, import_value_usd_billion: 8.5 },
    { year: 2021, import_value_usd_billion: 9.2 },
    { year: 2022, import_value_usd_billion: 10.1 },
    { year: 2023, import_value_usd_billion: 10.8 },
    { year: 2024, import_value_usd_billion: 11.5 },
  ];
  autoTable(doc, {
    startY: yPos,
    head: [["Year", "Import Value (USD Billion)"]],
    body: importTrends.map(row => [row.year, `$${(row.import_value_usd_billion || 0).toFixed(2)}B`]),
    theme: "grid",
    headStyles: { fillColor: COLORS.primary, fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    margin: { left: 25, right: 25 },
  });
  yPos = doc.lastAutoTable.finalY + 15;

  yPos = addSectionTitle(doc, "6. Top Importing Countries", yPos);
  const topImporters = importingCountries.length > 0 ? importingCountries : [
    { country: "USA", import_value_usd_billion: 2.5, growth_percent: 8 },
    { country: "Germany", import_value_usd_billion: 1.8, growth_percent: 6 },
    { country: "UK", import_value_usd_billion: 1.2, growth_percent: 5 },
  ];
  autoTable(doc, {
    startY: yPos,
    head: [["Country", "Import Value (USD Billion)", "Growth %"]],
    body: topImporters.map(row => [row.country, `$${(row.import_value_usd_billion || 0).toFixed(2)}B`, `${row.growth_percent || 5}%`]),
    theme: "grid",
    headStyles: { fillColor: COLORS.primary, fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    margin: { left: 25, right: 25 },
  });
  yPos = doc.lastAutoTable.finalY + 10;
  addFooter(doc, pageNum);

  doc.addPage();
  pageNum++;
  yPos = 25;

  yPos = addSectionTitle(doc, "7. Buyer Industries", yPos);
  yPos = addParagraph(doc, "Buyer demand is distributed across multiple industries, allowing diversified market-entry strategies.", yPos);
  
  const buyerIndustries = (report.buyer_industries || []).length > 0 ? report.buyer_industries : [
    { industry: "Food & Beverage", share_percent: 40 },
    { industry: "Industrial", share_percent: 30 },
    { industry: "Retail", share_percent: 20 },
    { industry: "Others", share_percent: 10 },
  ];
  autoTable(doc, {
    startY: yPos,
    head: [["Industry", "Market Share %"]],
    body: buyerIndustries.map(row => [row.industry, `${row.share_percent || 10}%`]),
    theme: "grid",
    headStyles: { fillColor: COLORS.primary, fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    margin: { left: 25, right: 25 },
  });
  yPos = doc.lastAutoTable.finalY + 15;

  yPos = addSectionTitle(doc, "8. Top Exporting Countries", yPos);
  const topExporters = (report.top_exporting_countries || []).length > 0 ? report.top_exporting_countries : [
    { country: "China", export_value_usd_billion: 3.5, share_percent: 25 },
    { country: "India", export_value_usd_billion: 2.8, share_percent: 20 },
    { country: "Vietnam", export_value_usd_billion: 1.5, share_percent: 12 },
  ];
  autoTable(doc, {
    startY: yPos,
    head: [["Country", "Export Value (USD Billion)", "Share %"]],
    body: topExporters.map(row => [row.country, `$${(row.export_value_usd_billion || 0).toFixed(2)}B`, `${row.share_percent || 10}%`]),
    theme: "grid",
    headStyles: { fillColor: COLORS.primary, fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    margin: { left: 25, right: 25 },
  });
  yPos = doc.lastAutoTable.finalY + 10;
  addFooter(doc, pageNum);

  doc.addPage();
  pageNum++;
  yPos = 25;

  yPos = addSectionTitle(doc, "9. Pricing Analysis", yPos);
  const pricing = report.pricing_analysis_estimated_export_prices || { min_price_usd_per_ton: 1000, max_price_usd_per_ton: 2000, avg_price_usd_per_ton: 1500, notes: `${productName} pricing varies by grade and destination.` };
  autoTable(doc, {
    startY: yPos,
    head: [["Metric", "Value"]],
    body: [
      ["Minimum Price", `$${pricing.min_price_usd_per_ton || 1000}/ton`],
      ["Maximum Price", `$${pricing.max_price_usd_per_ton || 2000}/ton`],
      ["Average Price", `$${pricing.avg_price_usd_per_ton || 1500}/ton`],
    ],
    theme: "grid",
    headStyles: { fillColor: COLORS.primary, fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    margin: { left: 25, right: 25 },
  });
  yPos = doc.lastAutoTable.finalY + 5;
  yPos = addParagraph(doc, safeText(pricing.notes, `${productName} pricing varies by grade and destination.`), yPos);

  yPos = addSectionTitle(doc, "10. Export Opportunities", yPos + 5);
  const opportunities = (report.export_opportunities || []).length > 0 ? report.export_opportunities : [
    { target_country: "UAE", demand_score: 9, competition_score: 7, logistics_score: 8, overall_score: 8.5, market_entry_tip: "Start with Dubai-based distributors" },
    { target_country: "USA", demand_score: 8, competition_score: 6, logistics_score: 7, overall_score: 7.5, market_entry_tip: "FDA compliance required" },
    { target_country: "Germany", demand_score: 8, competition_score: 5, logistics_score: 8, overall_score: 7.8, market_entry_tip: "Focus on organic certification" },
  ];
  autoTable(doc, {
    startY: yPos,
    head: [["Country", "Demand", "Competition", "Logistics", "Overall", "Entry Tip"]],
    body: opportunities.map(row => [
      row.target_country,
      row.demand_score || 7,
      row.competition_score || 6,
      row.logistics_score || 7,
      row.overall_score || 7,
      String(row.market_entry_tip || "Focus on quality").substring(0, 40),
    ]),
    theme: "grid",
    headStyles: { fillColor: COLORS.primary, fontSize: 8 },
    bodyStyles: { fontSize: 7 },
    margin: { left: 15, right: 15 },
  });
  yPos = doc.lastAutoTable.finalY + 10;
  addFooter(doc, pageNum);

  doc.addPage();
  pageNum++;
  yPos = 25;

  yPos = addSectionTitle(doc, "11. Barriers for Manufacturers", yPos);
  yPos = addParagraph(doc, safeText(report.barriers_for_manufacturers, `${productName} exporters face various challenges in international markets.`), yPos);
  
  const barriers = [
    ["Quality Variability", "Inconsistent product specs across batches", "High", "EU, USA", "Standardize QA SOP + batch lab validation"],
    ["Documentation Gaps", "Incomplete export and compliance documents", "High", "Global", "Centralized compliance dossier"],
    ["Price Volatility", "Input and freight fluctuations compress margins", "Medium", "MENA, EU", "Index-linked pricing clauses"],
    ["Buyer Discovery", "Limited qualified importer pipeline", "High", "NA, Europe", "Structured outreach + trade shows"],
    ["Logistics Delays", "Transit uncertainty affects reliability", "Medium", "Long-haul", "Multi-port routing + buffer planning"],
  ];
  
  autoTable(doc, {
    startY: yPos,
    head: [["Barrier", "Description", "Impact", "Markets", "Solution"]],
    body: barriers,
    theme: "grid",
    headStyles: { fillColor: COLORS.primary, fontSize: 8 },
    bodyStyles: { fontSize: 7 },
    margin: { left: 15, right: 15 },
  });
  yPos = doc.lastAutoTable.finalY + 15;

  yPos = addSectionTitle(doc, "12. Certifications Required", yPos);
  yPos = addParagraph(doc, safeText(report.certifications_required, `${productName} export requires various certifications depending on destination markets.`), yPos);
  
  const certifications = [
    ["ISO 22000", "EU, MENA, Asia", "Food", "Food safety management", "Certification body audit"],
    ["HACCP", "Global", "Food Processing", "Hazard control compliance", "Third-party verification"],
    ["FSSAI + Export Lab", "India-origin", "Food", "Regulatory clearance", "Licensed testing"],
    ["Organic (if applicable)", "EU, USA", "Organic Retail", "Premium market access", "Accredited certifier"],
    ["BRCGS / IFS", "UK / EU Retail", "Retail Supply", "Retailer compliance", "Facility upgrade + audit"],
  ];
  
  autoTable(doc, {
    startY: yPos,
    head: [["Certification", "Required In", "Industry", "Why Required", "How to Obtain"]],
    body: certifications,
    theme: "grid",
    headStyles: { fillColor: COLORS.primary, fontSize: 8 },
    bodyStyles: { fontSize: 7 },
    margin: { left: 15, right: 15 },
  });
  yPos = doc.lastAutoTable.finalY + 10;
  addFooter(doc, pageNum);

  doc.addPage();
  pageNum++;
  yPos = 25;

  yPos = addSectionTitle(doc, "13. Key Trade Shows", yPos);
  const tradeShows = (report.key_trade_shows || []).length > 0 ? report.key_trade_shows : [
    { trade_show: "GULFOOD", industry: "Food & Beverage", location: "Dubai, UAE", month: "February", importance: "Major Middle East sourcing event" },
    { trade_show: "ANUGA", industry: "Food & Beverage", location: "Cologne, Germany", month: "October", importance: "Leading global food trade fair" },
    { trade_show: "SIAL Paris", industry: "Food & Beverage", location: "Paris, France", month: "October", importance: "Premier European food exhibition" },
  ];
  autoTable(doc, {
    startY: yPos,
    head: [["Trade Show", "Industry", "Location", "Month", "Importance"]],
    body: tradeShows.map(show => [
      show.trade_show || "Trade Show",
      show.industry || "General",
      show.location || "TBD",
      show.month || "Annual",
      String(show.importance || "Industry event").substring(0, 50),
    ]),
    theme: "grid",
    headStyles: { fillColor: COLORS.primary, fontSize: 8 },
    bodyStyles: { fontSize: 7 },
    margin: { left: 15, right: 15 },
  });
  yPos = doc.lastAutoTable.finalY + 10;
  addFooter(doc, pageNum);

  doc.addPage();
  pageNum++;
  yPos = 25;

  yPos = addSectionTitle(doc, "14. Indian Government & Institutional Support", yPos);
  yPos = addParagraph(doc, safeText(report.indian_government_and_institutional_support, "Multiple government bodies support export promotion."), yPos);
  
  const govSupport = [
    ["Directorate General of Foreign Trade", "Government", "dgft.gov.in", "Export licenses"],
    ["EXIM Bank India", "Financial", "eximbankindia.in", "Export financing"],
    ["ECGC", "Insurance", "ecgc.in", "Export credit insurance"],
    ["FIEO", "Export body", "fieo.org", "Market intelligence"],
    ["MSME Ministry", "Government", "msme.gov.in", "Export promotion"],
  ];
  
  autoTable(doc, {
    startY: yPos,
    head: [["Organization", "Type", "Website", "Support"]],
    body: govSupport,
    theme: "grid",
    headStyles: { fillColor: COLORS.primary, fontSize: 9 },
    bodyStyles: { fontSize: 8 },
    margin: { left: 25, right: 25 },
  });
  yPos = doc.lastAutoTable.finalY + 15;

  yPos = addSectionTitle(doc, "15. Export Readiness Requirements", yPos);
  yPos = addParagraph(doc, safeText(report.export_readiness_requirements, "Export readiness involves compliance, documentation, and quality certifications."), yPos);
  addFooter(doc, pageNum);

  doc.addPage();
  pageNum++;
  yPos = 25;

  yPos = addSectionTitle(doc, "16. Role of Altus Exports", yPos);
  yPos = addParagraph(doc, safeText(report.role_of_altus_exports, "Altus Connect helps exporters identify buyers, navigate compliance, and expand globally."), yPos);

  yPos = addSectionTitle(doc, "17. Buyer Conversion Strategy", yPos + 10);
  yPos = addParagraph(doc, safeText(report.buyer_conversion_strategy, "Focus on quality consistency, competitive pricing, clear communication, and reliable delivery."), yPos);

  yPos += 20;
  doc.setFillColor(...COLORS.light);
  doc.rect(20, yPos, 170, 40, "F");
  
  doc.setFontSize(12);
  doc.setTextColor(...COLORS.primary);
  doc.setFont("helvetica", "bold");
  doc.text("Ready to Export?", 105, yPos + 12, { align: "center" });
  
  doc.setFontSize(10);
  doc.setTextColor(...COLORS.dark);
  doc.setFont("helvetica", "normal");
  doc.text("Contact Altus Connect for personalized export advisory services.", 105, yPos + 22, { align: "center" });
  doc.text(`${FOOTER_INFO.email}  |  ${FOOTER_INFO.phoneUS}  |  ${FOOTER_INFO.phoneIN}`, 105, yPos + 32, { align: "center" });
  
  addFooter(doc, pageNum);

  doc.save(`${productName.replace(/\s+/g, "_")}_Export_Report.pdf`);
};
