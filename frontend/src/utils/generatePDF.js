import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

const COLORS = {
  primary: [37, 99, 235],
  dark: [30, 41, 59],
  muted: [100, 116, 139],
  light: [241, 245, 249],
  success: [22, 163, 74],
  warning: [234, 88, 12],
};

const FOOTER_INFO = {
  website: "www.altusconnect.com",
  email: "info@altusconnect.com",
  phoneUS: "+1 646 762 5015",
  phoneIN: "+91 99583 77053",
};

const COMPANY_INFO = {
  name: "Altus Edge LLP",
  address: "Plot 6, Tajpur Mod, Goyla Gaon\nNajafgarh, New Delhi 110071, INDIA",
  tagline: "Turning global trade data into actionable export opportunities for manufacturers and exporters.",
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

const addChapterHeader = (doc, chapterNum, title, yPos = 25) => {
  const pageWidth = doc.internal.pageSize.width;
  
  doc.setFillColor(...COLORS.primary);
  doc.rect(0, yPos - 10, pageWidth, 25, "F");
  
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.text(`Chapter ${chapterNum}: ${title}`, pageWidth / 2, yPos + 5, { align: "center" });
  
  return yPos + 30;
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

const addThankYouPage = (doc, productName, pageNum) => {
  doc.addPage();
  const pageWidth = doc.internal.pageSize.width;
  const pageHeight = doc.internal.pageSize.height;

  doc.setFillColor(...COLORS.primary);
  doc.rect(0, 0, pageWidth, pageHeight, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(32);
  doc.setFont("helvetica", "bold");
  doc.text("Thank You", pageWidth / 2, 80, { align: "center" });

  doc.setFontSize(14);
  doc.setFont("helvetica", "normal");
  doc.text(`for reviewing the Global Export Opportunity Report for`, pageWidth / 2, 100, { align: "center" });
  
  doc.setFontSize(20);
  doc.setFont("helvetica", "bold");
  doc.text(productName, pageWidth / 2, 120, { align: "center" });

  doc.setFillColor(255, 255, 255);
  doc.roundedRect(30, 145, pageWidth - 60, 100, 5, 5, "F");

  doc.setTextColor(...COLORS.dark);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("Ready to Start Exporting?", pageWidth / 2, 165, { align: "center" });
  
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("Our export advisory team is ready to help you take your products to global markets.", pageWidth / 2, 180, { align: "center" });
  doc.text("Get personalized guidance, buyer connections, and compliance support.", pageWidth / 2, 190, { align: "center" });

  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...COLORS.primary);
  doc.text("Contact Us:", pageWidth / 2, 210, { align: "center" });
  
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...COLORS.dark);
  doc.text(`Email: ${FOOTER_INFO.email}`, pageWidth / 2, 225, { align: "center" });
  doc.text(`Phone (US): ${FOOTER_INFO.phoneUS}  |  Phone (India): ${FOOTER_INFO.phoneIN}`, pageWidth / 2, 235, { align: "center" });

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text(COMPANY_INFO.name, pageWidth / 2, pageHeight - 70, { align: "center" });
  
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  const addressLines = COMPANY_INFO.address.split("\n");
  addressLines.forEach((line, i) => {
    doc.text(line, pageWidth / 2, pageHeight - 55 + (i * 10), { align: "center" });
  });

  doc.setFontSize(8);
  doc.text(COMPANY_INFO.tagline, pageWidth / 2, pageHeight - 25, { align: "center" });
  doc.text(FOOTER_INFO.website, pageWidth / 2, pageHeight - 15, { align: "center" });
};

export const generateExportReportPDF = (reportData, productName) => {
  if (!reportData || !reportData.report) {
    console.error("PDF generation failed: No report data provided");
    throw new Error("No report data available for PDF generation");
  }
  
  const doc = new jsPDF();
  const report = reportData.report;
  
  const safeText = (value, fallback = "Data not available") => {
    if (value === undefined || value === null || value === "") return fallback;
    if (typeof value === "string") return value;
    if (Array.isArray(value)) return value.length > 0 ? value.join(", ") : fallback;
    return String(value);
  };
  
  const tocSections = [
    { label: "Executive Summary & Key Recommendations", page: 3 },
    { label: "Product Overview", page: 4 },
    { label: "Global Demand Intelligence", page: 5 },
    { label: "Competitive Landscape", page: 6 },
    { label: "Export Readiness", page: 7 },
    { label: "Trade Development Resources", page: 8 },
    { label: "Export Strategy", page: 9 },
    { label: "Customer List (Buyer Discovery)", page: 10 },
    { label: "How Altus Connect Can Help", page: 11 },
  ];

  addCoverPage(doc, productName);
  addTableOfContents(doc, tocSections);

  let pageNum = 3;

  // CHAPTER 1: EXECUTIVE SUMMARY (New Page)
  doc.addPage();
  let yPos = addChapterHeader(doc, 1, "Executive Summary & Key Recommendations");
  
  yPos = addParagraph(doc, safeText(report.executive_summary, `${productName} presents significant global export potential with growing demand across multiple markets.`), yPos);
  
  yPos += 5;
  doc.setFontSize(12);
  doc.setTextColor(...COLORS.primary);
  doc.setFont("helvetica", "bold");
  doc.text("Key Action Items for Exporters:", 25, yPos);
  yPos += 10;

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
  addFooter(doc, pageNum);
  pageNum++;

  // CHAPTER 2: PRODUCT OVERVIEW (New Page)
  doc.addPage();
  yPos = addChapterHeader(doc, 2, "Product Overview");
  
  yPos = addParagraph(doc, safeText(report.product_overview, `${productName} is a globally traded commodity with diverse applications.`), yPos);
  
  autoTable(doc, {
    startY: yPos,
    head: [["Parameter", "Details"]],
    body: [
      ["Product", productName],
      ["HS Code", report.product_overview_data?.hs_code_primary || "N/A"],
      ["Physical Form", report.product_overview_data?.physical_form || "Various"],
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

  yPos = addSectionTitle(doc, "Major Applications", yPos);
  const majorApps = (report.major_applications || []).length > 0 ? report.major_applications : [
    { application_end_use_industry: "Food & Beverage", how_the_product_is_used: `Used as ingredient`, typical_buyer_type: "Manufacturers", key_markets: "Global" },
  ];
  autoTable(doc, {
    startY: yPos,
    head: [["Application / Industry", "How Used", "Buyer Type", "Key Markets"]],
    body: majorApps.slice(0, 5).map(app => [
      String(app.application_end_use_industry || "").substring(0, 40),
      String(app.how_the_product_is_used || "").substring(0, 50),
      String(app.typical_buyer_type || "Buyers").substring(0, 30),
      String(app.key_markets || "Global"),
    ]),
    theme: "grid",
    headStyles: { fillColor: COLORS.primary, fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    margin: { left: 25, right: 25 },
  });
  addFooter(doc, pageNum);
  pageNum++;

  // CHAPTER 3: GLOBAL DEMAND INTELLIGENCE (New Page)
  doc.addPage();
  yPos = addChapterHeader(doc, 3, "Global Demand Intelligence");

  const importingCountries = report.top_importing_countries || [];
  const totalImport = importingCountries.reduce((sum, row) => sum + (row.import_value_usd_billion || 0), 0) || 10;
  const marketValue = (totalImport * 2.2).toFixed(1);
  
  yPos = addSectionTitle(doc, "Global Market Size", yPos);
  autoTable(doc, {
    startY: yPos,
    head: [["Metric", "Value"]],
    body: [
      ["Global Market Value", `USD ${marketValue} Billion`],
      ["Global Import Market", `USD ${totalImport.toFixed(1)} Billion`],
      ["Number of Importing Countries", `${report.global_demand_intelligence?.importing_countries_count || 150}+`],
    ],
    theme: "grid",
    headStyles: { fillColor: COLORS.primary, fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    margin: { left: 25, right: 25 },
  });
  yPos = doc.lastAutoTable.finalY + 15;

  yPos = addSectionTitle(doc, "Top Importing Countries", yPos);
  const topImporters = importingCountries.length > 0 ? importingCountries : [
    { country: "USA", import_value_usd_billion: 2.5, growth_percent: 8 },
  ];
  autoTable(doc, {
    startY: yPos,
    head: [["Country", "Import Value (USD Billion)", "Growth %"]],
    body: topImporters.slice(0, 10).map(row => [row.country, `$${(row.import_value_usd_billion || 0).toFixed(2)}B`, `${row.growth_percent || 5}%`]),
    theme: "grid",
    headStyles: { fillColor: COLORS.primary, fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    margin: { left: 25, right: 25 },
  });
  yPos = doc.lastAutoTable.finalY + 15;

  yPos = addSectionTitle(doc, "Buyer Industries", yPos);
  const buyerIndustries = (report.buyer_industries || []).length > 0 ? report.buyer_industries : [
    { industry: "Food & Beverage", share_percent: 40 },
  ];
  autoTable(doc, {
    startY: yPos,
    head: [["Industry", "Market Share %"]],
    body: buyerIndustries.slice(0, 7).map(row => [row.industry, `${row.share_percent || 10}%`]),
    theme: "grid",
    headStyles: { fillColor: COLORS.primary, fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    margin: { left: 25, right: 25 },
  });
  addFooter(doc, pageNum);
  pageNum++;

  // CHAPTER 4: COMPETITIVE LANDSCAPE (New Page)
  doc.addPage();
  yPos = addChapterHeader(doc, 4, "Competitive Landscape");

  yPos = addParagraph(doc, safeText(report.competitive_landscape?.global_production_overview, `${productName} production is concentrated in key regions with significant supply chain infrastructure.`), yPos);

  yPos = addSectionTitle(doc, "Top Exporting Countries", yPos);
  const topExporters = (report.top_exporting_countries || []).length > 0 ? report.top_exporting_countries : [
    { country: "China", export_value_usd_billion: 3.5, share_percent: 25 },
  ];
  autoTable(doc, {
    startY: yPos,
    head: [["Country", "Export Value (USD Billion)", "Share %"]],
    body: topExporters.slice(0, 10).map(row => [row.country, `$${(row.export_value_usd_billion || 0).toFixed(2)}B`, `${row.share_percent || 10}%`]),
    theme: "grid",
    headStyles: { fillColor: COLORS.primary, fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    margin: { left: 25, right: 25 },
  });
  yPos = doc.lastAutoTable.finalY + 15;

  yPos = addSectionTitle(doc, "Pricing Analysis", yPos);
  const pricing = report.pricing_analysis_estimated_export_prices || { min_price_usd_per_ton: 1000, max_price_usd_per_ton: 2000, avg_price_usd_per_ton: 1500, notes: `Pricing varies by grade.` };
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
  addFooter(doc, pageNum);
  pageNum++;

  // CHAPTER 5: EXPORT READINESS (New Page)
  doc.addPage();
  yPos = addChapterHeader(doc, 5, "Export Readiness");

  // 1. Certifications Required
  yPos = addSectionTitle(doc, "1. Certifications Required", yPos);
  // Try progressive data first, then fall back to report data
  const progressiveCerts = report.export_readiness?.certifications_required || [];
  const certifications = progressiveCerts.length > 0 ? progressiveCerts : (report.certifications_required || []);
  if (certifications.length > 0) {
    autoTable(doc, {
      startY: yPos,
      head: [["Certification", "Applicable Market", "Purpose", "How to Obtain"]],
      body: certifications.slice(0, 8).map(c => [
        String(c.certification || "N/A").substring(0, 25),
        String(c.applicable_market || c.required_in || "Global").substring(0, 20),
        String(c.purpose || c.why_required || "Compliance").substring(0, 35),
        String(c.how_to_obtain || "Certification body").substring(0, 35),
      ]),
      theme: "grid",
      headStyles: { fillColor: COLORS.primary, fontSize: 7 },
      bodyStyles: { fontSize: 7 },
      margin: { left: 15, right: 15 },
    });
    yPos = doc.lastAutoTable.finalY + 10;
  }

  // 2. Compliance Requirements
  yPos = addSectionTitle(doc, "2. Compliance Requirements", yPos);
  const progressiveCompliance = report.export_readiness?.compliance_requirements || [];
  const complianceReqs = progressiveCompliance.length > 0 ? progressiveCompliance : [];
  if (complianceReqs.length > 0) {
    autoTable(doc, {
      startY: yPos,
      head: [["Market", "Regulation", "Description"]],
      body: complianceReqs.slice(0, 8).map(c => [
        String(c.market || "International").substring(0, 20),
        String(c.regulation || "Trade Regulation").substring(0, 30),
        String(c.description || "Compliance required").substring(0, 50),
      ]),
      theme: "grid",
      headStyles: { fillColor: COLORS.primary, fontSize: 7 },
      bodyStyles: { fontSize: 7 },
      margin: { left: 15, right: 15 },
    });
    yPos = doc.lastAutoTable.finalY + 10;
  }

  // Check page break
  let exportReadinessCheck = checkPageBreak(doc, yPos, 80, pageNum);
  yPos = exportReadinessCheck.yPos;
  if (exportReadinessCheck.pageNum > pageNum) {
    addFooter(doc, pageNum);
    pageNum = exportReadinessCheck.pageNum;
  }

  // 3. Export Documentation
  yPos = addSectionTitle(doc, "3. Export Documentation", yPos);
  const progressiveDocs = report.export_readiness?.export_documentation || [];
  if (progressiveDocs.length > 0) {
    autoTable(doc, {
      startY: yPos,
      head: [["Document", "Purpose"]],
      body: progressiveDocs.slice(0, 9).map(d => [
        String(d.document || "Document").substring(0, 35),
        String(d.purpose || "Required for export").substring(0, 60),
      ]),
      theme: "grid",
      headStyles: { fillColor: COLORS.primary, fontSize: 8 },
      bodyStyles: { fontSize: 7 },
      margin: { left: 25, right: 25 },
    });
    yPos = doc.lastAutoTable.finalY + 10;
  }

  // Check page break
  exportReadinessCheck = checkPageBreak(doc, yPos, 80, pageNum);
  yPos = exportReadinessCheck.yPos;
  if (exportReadinessCheck.pageNum > pageNum) {
    addFooter(doc, pageNum);
    pageNum = exportReadinessCheck.pageNum;
  }

  // 4. Testing & Quality Standards
  yPos = addSectionTitle(doc, "4. Testing & Quality Standards", yPos);
  const progressiveTests = report.export_readiness?.testing_quality_standards || [];
  if (progressiveTests.length > 0) {
    autoTable(doc, {
      startY: yPos,
      head: [["Test", "Region", "Purpose"]],
      body: progressiveTests.slice(0, 7).map(t => [
        String(t.test || "Quality Test").substring(0, 30),
        String(t.region || "Global").substring(0, 20),
        String(t.purpose || "Quality assurance").substring(0, 45),
      ]),
      theme: "grid",
      headStyles: { fillColor: COLORS.primary, fontSize: 8 },
      bodyStyles: { fontSize: 7 },
      margin: { left: 25, right: 25 },
    });
    yPos = doc.lastAutoTable.finalY + 10;
  }

  // Check page break
  exportReadinessCheck = checkPageBreak(doc, yPos, 60, pageNum);
  yPos = exportReadinessCheck.yPos;
  if (exportReadinessCheck.pageNum > pageNum) {
    addFooter(doc, pageNum);
    pageNum = exportReadinessCheck.pageNum;
  }

  // 5. Export Readiness Checklist
  yPos = addSectionTitle(doc, "5. Export Readiness Checklist", yPos);
  const progressiveChecklist = report.export_readiness?.export_readiness_checklist || [];
  if (progressiveChecklist.length > 0) {
    autoTable(doc, {
      startY: yPos,
      head: [["Checklist Item", "Category", "Details"]],
      body: progressiveChecklist.slice(0, 10).map(ch => [
        String(ch.item || "Item").substring(0, 35),
        String(ch.category || "General").substring(0, 20),
        String(ch.details || "").substring(0, 40),
      ]),
      theme: "grid",
      headStyles: { fillColor: COLORS.primary, fontSize: 7 },
      bodyStyles: { fontSize: 7 },
      margin: { left: 15, right: 15 },
    });
    yPos = doc.lastAutoTable.finalY + 10;
  }

  // Barriers and requirements
  yPos = addSectionTitle(doc, "Barriers for Manufacturers", yPos);
  yPos = addParagraph(doc, safeText(report.barriers_for_manufacturers, `${productName} exporters face challenges including quality consistency, meeting international standards, and buyer discovery.`), yPos);
  addFooter(doc, pageNum);
  pageNum++;

  // CHAPTER 6: TRADE DEVELOPMENT RESOURCES (New Page)
  doc.addPage();
  yPos = addChapterHeader(doc, 6, "Trade Development Resources");

  yPos = addSectionTitle(doc, "Key Trade Shows", yPos);
  const tradeShows = (report.key_trade_shows || []).length > 0 ? report.key_trade_shows : [
    { trade_show: "GULFOOD", location: "Dubai, UAE", month: "February", importance: "Major sourcing event" },
  ];
  autoTable(doc, {
    startY: yPos,
    head: [["Trade Show", "Location", "Month", "Importance"]],
    body: tradeShows.slice(0, 6).map(show => [
      show.trade_show || "Trade Show",
      show.location || "TBD",
      show.month || "Annual",
      String(show.importance || "Industry event").substring(0, 40),
    ]),
    theme: "grid",
    headStyles: { fillColor: COLORS.primary, fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    margin: { left: 25, right: 25 },
  });
  yPos = doc.lastAutoTable.finalY + 15;

  yPos = addSectionTitle(doc, "Government & Institutional Support", yPos);
  yPos = addParagraph(doc, safeText(report.indian_government_and_institutional_support, "Export promotion councils, MEIS/RoDTEP schemes, ECGC insurance, and industry associations support available."), yPos);

  const govSupport = [
    ["Directorate General of Foreign Trade", "dgft.gov.in", "Export licenses"],
    ["EXIM Bank India", "eximbankindia.in", "Export financing"],
    ["ECGC", "ecgc.in", "Export credit insurance"],
    ["FIEO", "fieo.org", "Market intelligence"],
  ];
  autoTable(doc, {
    startY: yPos,
    head: [["Organization", "Website", "Support"]],
    body: govSupport,
    theme: "grid",
    headStyles: { fillColor: COLORS.primary, fontSize: 9 },
    bodyStyles: { fontSize: 8 },
    margin: { left: 25, right: 25 },
  });
  addFooter(doc, pageNum);
  pageNum++;

  // CHAPTER 7: EXPORT STRATEGY (New Page)
  doc.addPage();
  yPos = addChapterHeader(doc, 7, "Export Strategy");

  yPos = addSectionTitle(doc, "Export Opportunities by Country", yPos);
  const opportunities = (report.export_opportunities || []).length > 0 ? report.export_opportunities : [
    { target_country: "UAE", demand_score: 9, competition_score: 7, logistics_score: 8, overall_score: 8.5, market_entry_tip: "Start with Dubai distributors" },
  ];
  autoTable(doc, {
    startY: yPos,
    head: [["Country", "Demand", "Competition", "Logistics", "Overall", "Entry Tip"]],
    body: opportunities.slice(0, 8).map(row => [
      row.target_country,
      row.demand_score || 7,
      row.competition_score || 6,
      row.logistics_score || 7,
      row.overall_score || 7,
      String(row.market_entry_tip || "Focus on quality").substring(0, 35),
    ]),
    theme: "grid",
    headStyles: { fillColor: COLORS.primary, fontSize: 8 },
    bodyStyles: { fontSize: 7 },
    margin: { left: 15, right: 15 },
  });
  yPos = doc.lastAutoTable.finalY + 15;

  yPos = addSectionTitle(doc, "Role of Altus Exports", yPos);
  yPos = addParagraph(doc, safeText(report.role_of_altus_exports, `Altus Connect helps ${productName} exporters with market intelligence, buyer discovery, compliance planning, documentation support, and conversion strategy.`), yPos);

  yPos = addSectionTitle(doc, "Buyer Conversion Strategy", yPos);
  yPos = addParagraph(doc, safeText(report.buyer_conversion_strategy, "Segmented buyer outreach, quality certifications, pilot shipment terms, and structured follow-up for lead conversion."), yPos);
  addFooter(doc, pageNum);
  pageNum++;

  // CHAPTER 8: CUSTOMER LIST - BUYER DISCOVERY (New Page)
  doc.addPage();
  yPos = addChapterHeader(doc, 8, "Customer List (Buyer Discovery)");

  yPos = addParagraph(doc, `This section provides buyer intelligence to help ${productName} exporters identify target industries, importing countries, and potential business partners.`, yPos);

  yPos = addSectionTitle(doc, "Target Industries", yPos);
  const targetIndustries = report.global_demand_intelligence?.target_industries || report.buyer_industries || [];
  if (targetIndustries.length > 0) {
    autoTable(doc, {
      startY: yPos,
      head: [["Industry", "Product Use / Market Share"]],
      body: targetIndustries.slice(0, 7).map(ind => [
        ind.industry || "Industry",
        ind.product_use || `${ind.share_percent || 15}% market share`,
      ]),
      theme: "grid",
      headStyles: { fillColor: COLORS.primary, fontSize: 9 },
      bodyStyles: { fontSize: 8 },
      margin: { left: 25, right: 25 },
    });
    yPos = doc.lastAutoTable.finalY + 15;
  }

  const check = checkPageBreak(doc, yPos, 80, pageNum);
  yPos = check.yPos;
  if (check.pageNum > pageNum) {
    pageNum = check.pageNum;
  }

  doc.setFillColor(...COLORS.light);
  doc.rect(20, yPos, 170, 40, "F");
  doc.setFontSize(10);
  doc.setTextColor(...COLORS.dark);
  doc.setFont("helvetica", "bold");
  doc.text("Buyer Discovery Note:", 25, yPos + 12);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const noteText = doc.splitTextToSize("For detailed buyer lists including sample buyers, distributors, importers, and trade data intelligence with contact information, please view the full interactive report on Altus Connect or contact our export advisory team.", 160);
  doc.text(noteText, 25, yPos + 22);

  addFooter(doc, pageNum);
  pageNum++;

  // CHAPTER 9: HOW ALTUS CONNECT CAN HELP (New Page)
  doc.addPage();
  yPos = addChapterHeader(doc, 9, "How Altus Connect Can Help");

  const altusHelp = report.altus_connect_help || {};
  
  yPos = addParagraph(doc, safeText(altusHelp.how_altus_helps, `Altus Connect helps exporters of ${productName} reach international buyers through targeted export marketing, buyer discovery, and market intelligence services.`), yPos);
  yPos += 5;

  yPos = addSectionTitle(doc, "Buyer Generation Process", yPos);
  const buyerGenProcess = altusHelp.buyer_generation_process || {};
  autoTable(doc, {
    startY: yPos,
    head: [["Service", "Description"]],
    body: [
      ["Global Buyer Reach", safeText(buyerGenProcess.global_buyer_reach, `Connects ${productName} with global importers`).substring(0, 100)],
      ["Buyer Discovery", safeText(buyerGenProcess.buyer_discovery, "Identifies companies that import this product").substring(0, 100)],
      ["Market Intelligence", safeText(buyerGenProcess.market_intelligence, "Provides demand insights and pricing benchmarks").substring(0, 100)],
      ["Export Marketing", safeText(buyerGenProcess.export_marketing_support, "Promotes to targeted buyers").substring(0, 100)],
    ],
    theme: "grid",
    headStyles: { fillColor: COLORS.primary, fontSize: 9 },
    bodyStyles: { fontSize: 8 },
    margin: { left: 25, right: 25 },
  });
  yPos = doc.lastAutoTable.finalY + 15;

  yPos = addSectionTitle(doc, "Target Industries & Markets", yPos);
  const industryMapping = altusHelp.industry_mapping || [];
  if (industryMapping.length > 0) {
    autoTable(doc, {
      startY: yPos,
      head: [["Industry", "Product Usage"]],
      body: industryMapping.slice(0, 6).map(ind => [
        ind.industry || "Industry",
        String(ind.usage || "").substring(0, 60),
      ]),
      theme: "grid",
      headStyles: { fillColor: COLORS.primary, fontSize: 9 },
      bodyStyles: { fontSize: 8 },
      margin: { left: 25, right: 25 },
    });
    yPos = doc.lastAutoTable.finalY + 15;
  }

  // Top importing countries as a list
  const topCountries = altusHelp.top_importing_countries || [];
  if (topCountries.length > 0) {
    doc.setFontSize(10);
    doc.setTextColor(...COLORS.dark);
    doc.setFont("helvetica", "bold");
    doc.text("Top Importing Countries:", 25, yPos);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(topCountries.slice(0, 10).join(", "), 25, yPos + 8);
    yPos += 20;
  }

  const checkAltus = checkPageBreak(doc, yPos, 100, pageNum);
  yPos = checkAltus.yPos;
  if (checkAltus.pageNum > pageNum) {
    pageNum = checkAltus.pageNum;
  }

  yPos = addSectionTitle(doc, "Identified Buyer Companies", yPos);
  const buyerCompanies = altusHelp.real_buyer_companies || [];
  if (buyerCompanies.length > 0) {
    autoTable(doc, {
      startY: yPos,
      head: [["Company", "Country", "Industry", "Type", "Website"]],
      body: buyerCompanies.slice(0, 8).map(buyer => [
        buyer.company || "Company",
        buyer.country || "",
        String(buyer.industry || "").substring(0, 25),
        buyer.type || "",
        buyer.website || "",
      ]),
      theme: "grid",
      headStyles: { fillColor: COLORS.primary, fontSize: 8 },
      bodyStyles: { fontSize: 7 },
      margin: { left: 15, right: 15 },
    });
    yPos = doc.lastAutoTable.finalY + 15;
  }

  // Exporter outcomes
  const outcomes = altusHelp.exporter_outcomes || [];
  if (outcomes.length > 0) {
    yPos = addSectionTitle(doc, "Outcomes for Your Business", yPos);
    outcomes.slice(0, 4).forEach((outcome, idx) => {
      doc.setFontSize(9);
      doc.setTextColor(...COLORS.dark);
      doc.text(`• ${outcome}`, 30, yPos);
      yPos += 8;
    });
  }

  addFooter(doc, pageNum);
  pageNum++;

  // THANK YOU PAGE (Final Page)
  addThankYouPage(doc, productName, pageNum);

  doc.save(`${productName.replace(/\s+/g, "_")}_Export_Report.pdf`);
};
