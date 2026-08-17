import { useState } from "react";
import { Link } from "react-router-dom";
import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { proposal, STRATEGY_SECTIONS } from "@/data/exportStrategyProposal";
import {
  StrategySidebar,
  OverviewSection,
  CompanySnapshotSection,
  MarketOpportunitySection,
  CompetitivePositionSection,
  BuyerUniverseSection,
  ReadinessSection,
  OfferPricingSection,
  ActivityPlanSection,
  CalendarSection,
  PipelineSection,
  RisksSection,
  EngagementSection,
} from "@/components/export-strategy";

const SECTION_VIEWS = {
  overview: OverviewSection,
  company: CompanySnapshotSection,
  markets: MarketOpportunitySection,
  competition: CompetitivePositionSection,
  buyers: BuyerUniverseSection,
  readiness: ReadinessSection,
  offer: OfferPricingSection,
  activities: ActivityPlanSection,
  calendar: CalendarSection,
  pipeline: PipelineSection,
  risks: RisksSection,
  engagement: EngagementSection,
};

const publicUrl = (process.env.PUBLIC_URL || "").replace(/\/$/, "");
const logoSrc = `${publicUrl}/altus-connect-logo.png`;

export default function ExportStrategyDashboard({ standalone = false }) {
  const [activeSection, setActiveSection] = useState("overview");
  const ActiveView = SECTION_VIEWS[activeSection] || OverviewSection;
  const current = STRATEGY_SECTIONS.find((s) => s.id === activeSection);
  const { company, meta, kpis } = proposal;

  return (
    <div className="trade-root min-h-screen bg-slate-50" data-testid="export-strategy-dashboard">
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/90 backdrop-blur" data-testid="strategy-top-bar">
        <div className="mx-auto flex max-w-[1700px] items-center justify-between gap-4 px-4 py-3 md:px-6">
          <div className="flex items-center gap-4">
            {standalone ? (
              <a href="https://altusconnect.com/" data-testid="strategy-logo-home-link">
                <img src={logoSrc} alt="Altus Connect logo" className="h-10 w-auto" />
              </a>
            ) : (
              <Link to="/" data-testid="strategy-logo-home-link">
                <img src={logoSrc} alt="Altus Connect logo" className="h-10 w-auto" />
              </Link>
            )}
            <div className="hidden border-l border-slate-200 pl-4 md:block">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-700">Export Strategy Proposal</p>
              <p className="text-sm font-semibold text-slate-800">{company.shortName}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 sm:inline-flex">
              {meta.status}
            </span>
            {standalone ? (
              <Button asChild variant="outline" className="hidden sm:inline-flex">
                <a href="https://altusconnect.com/">altusconnect.com</a>
              </Button>
            ) : (
              <Button asChild variant="outline" className="hidden sm:inline-flex">
                <Link to="/dashboard">Product report</Link>
              </Button>
            )}
            <Button asChild className="bg-blue-600 hover:bg-blue-700">
              <a href="#engagement" onClick={(event) => { event.preventDefault(); setActiveSection("engagement"); }}>
                Approve Wave 1
              </a>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1700px] p-4 md:p-6">
        <div className="mb-4 overflow-hidden rounded-xl bg-gradient-to-r from-blue-700 via-blue-800 to-slate-900 p-6 text-white" data-testid="strategy-hero">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-200">{meta.type} · {meta.period}</p>
              <h1 className="mt-2 text-3xl font-bold leading-tight md:text-4xl">{company.name}</h1>
              <p className="mt-2 text-sm text-blue-100">
                {company.city}, {company.state} · {company.cluster} · Handmade, tufted, and machine-made rugs (HS 5702 / 5703 / 5705)
              </p>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-blue-50">
                A company-level engagement dashboard: readiness score, Wave 1 markets, named buyer universe, and 28 defined activities with owners and deliverables.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {kpis.slice(0, 3).map((kpi) => (
                <div key={kpi.id} className="rounded-lg bg-white/10 px-3 py-2 backdrop-blur">
                  <p className="text-[10px] uppercase tracking-wide text-blue-200">{kpi.label}</p>
                  <p className="text-lg font-bold">{kpi.value}<span className="ml-1 text-xs font-normal text-blue-200">{kpi.unit}</span></p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]" data-testid="strategy-grid">
          <StrategySidebar
            companyName={company.shortName}
            cluster={`${company.city} · ${company.state}`}
            activeSection={activeSection}
            onSectionSelect={setActiveSection}
            standalone={standalone}
          />

          <section className="space-y-4" data-testid="strategy-content">
            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm text-slate-500">
              <span className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-blue-600" />
                {current?.group} / <span className="font-semibold text-slate-800">{current?.label}</span>
              </span>
              <span>{meta.version} · {meta.generatedOn}</span>
            </div>
            <ActiveView />
          </section>
        </div>

        <footer className="mt-6 border-t border-slate-200 bg-white/80">
          <div className="px-2 py-5 text-sm text-slate-500">
            <p>
              Altus Connect · Sample export strategy proposal for a Panipat carpet &amp; rugs manufacturer. Indicative commercial figures are for planning; verify tariffs, tests, and buyer details before a PO.
            </p>
            <p className="mt-1">info@altusconnect.com · +91 99583 77053 · +1 646 762 5015</p>
          </div>
        </footer>
      </main>
    </div>
  );
}
