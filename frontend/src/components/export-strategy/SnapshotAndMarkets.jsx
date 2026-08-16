import {
  Bar,
  BarChart,
  Cell,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Globe, ShieldAlert, Target, Workflow, Users, TrendingUp } from "lucide-react";
import { proposal, activitySummary } from "@/data/exportStrategyProposal";
import { Callout, ScoreBar, SectionShell, Subhead, ToneCard } from "./shared";

const KPI_ICONS = {
  readiness: ShieldAlert,
  markets: Globe,
  buyers: Users,
  activities: Workflow,
  pipeline: Target,
  compliance: ShieldAlert,
};

const TONE_TEXT = {
  blue: "text-blue-800",
  green: "text-emerald-800",
  amber: "text-amber-800",
  orange: "text-orange-800",
  purple: "text-violet-800",
  red: "text-rose-800",
};

export function OverviewSection() {
  const { kpis, readinessBars, waves, company, meta } = proposal;
  const radarLabels = {
    Production: "Production",
    "Quality control": "Quality",
    Compliance: "Compliance",
    "Pricing discipline": "Pricing",
    "Packaging & labelling": "Packaging",
    "Digital presence": "Digital",
    "Buyer access": "Buyers",
    Logistics: "Logistics",
  };
  const radarData = readinessBars.map((item) => ({
    subject: radarLabels[item.name] || item.name,
    score: item.score,
    full: 100,
  }));

  return (
    <SectionShell
      id="overview"
      eyebrow="Command view"
      title="Export strategy at a glance"
      description={`${company.shortName} is production-ready and commercially under-exposed. This dashboard is the 90-day proposal: where the mill stands, which three markets to work first, and the 28 activities Altus and the company will run.`}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {kpis.map((kpi) => {
          const Icon = KPI_ICONS[kpi.id] || TrendingUp;
          return (
            <ToneCard key={kpi.id} tone={kpi.tone} data-testid={`kpi-${kpi.id}`}>
              <div className="flex items-start justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{kpi.label}</p>
                <Icon className={`h-4 w-4 ${TONE_TEXT[kpi.tone]}`} />
              </div>
              <p className={`mt-2 text-3xl font-bold ${TONE_TEXT[kpi.tone]}`}>
                {kpi.value}
                <span className="ml-1 text-sm font-medium text-slate-500">{kpi.unit}</span>
              </p>
              <p className="mt-1 text-xs text-slate-600">{kpi.hint}</p>
            </ToneCard>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div>
          <Subhead title="Readiness by dimension" hint="Production is not the constraint. Buyer access, digital pack, and compliance are." />
          <div className="space-y-4">
            {readinessBars.map((bar) => (
              <ScoreBar key={bar.name} label={bar.name} score={bar.score} note={bar.note} />
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <Subhead title="Readiness radar" hint="62/100 overall — move compliance and buyer access first." />
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Radar name="Score" dataKey="score" stroke="#2563eb" fill="#3b82f6" fillOpacity={0.35} />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <ToneCard tone="blue">
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">{waves.wave1.label}</p>
          <p className="mt-2 text-lg font-bold text-slate-900">{waves.wave1.markets.join(" · ")}</p>
          <p className="mt-2 text-sm text-slate-600">{waves.wave1.why}</p>
        </ToneCard>
        <ToneCard tone="purple">
          <p className="text-xs font-semibold uppercase tracking-wide text-violet-700">{waves.wave2.label}</p>
          <p className="mt-2 text-lg font-bold text-slate-900">{waves.wave2.markets.join(" · ")}</p>
          <p className="mt-2 text-sm text-slate-600">{waves.wave2.why}</p>
        </ToneCard>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <ToneCard tone="green">
          <p className="text-xs uppercase text-slate-500">Activities done</p>
          <p className="text-2xl font-bold text-emerald-800">{activitySummary.done}</p>
        </ToneCard>
        <ToneCard tone="blue">
          <p className="text-xs uppercase text-slate-500">In progress</p>
          <p className="text-2xl font-bold text-blue-800">{activitySummary.inProgress}</p>
        </ToneCard>
        <ToneCard tone="slate">
          <p className="text-xs uppercase text-slate-500">Not started</p>
          <p className="text-2xl font-bold text-slate-800">{activitySummary.pending}</p>
        </ToneCard>
        <ToneCard tone="amber">
          <p className="text-xs uppercase text-slate-500">This week</p>
          <p className="text-sm font-semibold text-amber-900">Finish SKU pack · keep buyer universe build moving · book standing weekly call</p>
        </ToneCard>
      </div>

      <Callout tone="blue" title={`${meta.type} · ${meta.period}`}>
        {meta.status} · {meta.version} · {meta.generatedOn} · Owner: {meta.owner}. This is a company engagement plan, not a generic product report.
      </Callout>
    </SectionShell>
  );
}

export function CompanySnapshotSection() {
  const { company } = proposal;
  return (
    <SectionShell
      id="company"
      eyebrow="Client context"
      title="Company snapshot"
      description="Everything below is scoped to this mill. Swap the profile and the same dashboard structure works for any exporter."
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          ["Legal name", company.legalName],
          ["Location", `${company.city}, ${company.state}, ${company.country}`],
          ["Cluster", company.cluster],
          ["Established", String(company.yearEstablished)],
          ["People", `${company.employees} employees`],
          ["Equipment", company.looms],
          ["Monthly capacity", company.monthlyCapacity],
          ["IEC / RCMC", `${company.iec} · ${company.rcmc}`],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
            <p className="mt-1 text-sm font-medium text-slate-900">{value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <ToneCard tone="orange">
          <p className="text-xs font-semibold uppercase text-orange-700">Current sales mix</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{company.currentExportShare}</p>
          <p className="text-sm text-slate-600">{company.domesticShare}</p>
        </ToneCard>
        <ToneCard tone="blue">
          <p className="text-xs font-semibold uppercase text-blue-700">The real gap</p>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">{company.uniqueStory}</p>
        </ToneCard>
      </div>

      <div>
        <Subhead n={1} title="Product mix & HS codes" hint="Export SKUs will be a subset of this mix — not the whole domestic catalogue." />
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-blue-50 text-slate-600">
              <tr>
                <th className="px-4 py-3">Product line</th>
                <th className="px-4 py-3">HS heading</th>
                <th className="px-4 py-3">Share of production</th>
              </tr>
            </thead>
            <tbody>
              {company.products.map((p) => (
                <tr key={p.name} className="border-b border-slate-100 hover:bg-blue-50">
                  <td className="px-4 py-3 font-semibold text-slate-800">{p.name}</td>
                  <td className="px-4 py-3 font-mono text-blue-700">{p.hs}</td>
                  <td className="px-4 py-3">{p.share}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div>
          <Subhead n={2} title="Strengths to lead with" />
          <ul className="space-y-2">
            {company.strengths.map((item) => (
              <li key={item} className="rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">{item}</li>
            ))}
          </ul>
        </div>
        <div>
          <Subhead n={3} title="Constraints the plan must respect" />
          <ul className="space-y-2">
            {company.constraints.map((item) => (
              <li key={item} className="rounded-lg border border-amber-100 bg-amber-50 px-3 py-2 text-sm text-amber-900">{item}</li>
            ))}
          </ul>
        </div>
      </div>

      <Callout tone="amber" title="Activity that produces this section">
        Intake call + factory/product questionnaire + website/catalog review. Status: done. Artifact: this snapshot.
      </Callout>
    </SectionShell>
  );
}

export function MarketOpportunitySection() {
  const { markets } = proposal;
  const chartData = markets.map((m) => ({ country: m.country.replace(" / Netherlands", "/NL"), score: m.opportunity, wave: m.wave }));
  return (
    <SectionShell
      id="markets"
      eyebrow="Where to sell"
      title="Market opportunity map"
      description="Five countries, sequenced. Wave 1 is English-language and logistics-familiar. Wave 2 is cert-gated. We will not spray 20 flags on a slide."
    >
      <div className="h-64 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} layout="vertical" margin={{ left: 24, right: 16 }}>
            <XAxis type="number" domain={[0, 10]} />
            <YAxis type="category" dataKey="country" width={110} tick={{ fontSize: 12 }} />
            <Tooltip />
            <Bar dataKey="score" radius={[0, 6, 6, 0]}>
              {chartData.map((entry) => (
                <Cell key={entry.country} fill={entry.wave === "Wave 1" ? "#2563eb" : "#8b5cf6"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="space-y-5">
        {markets.map((m) => (
          <div key={m.country} className="rounded-xl border border-slate-200 p-5">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">{m.rank}</span>
              <h3 className="text-xl font-semibold text-slate-900">{m.country}</h3>
              <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${m.wave === "Wave 1" ? "border-blue-200 bg-blue-50 text-blue-700" : "border-violet-200 bg-violet-50 text-violet-700"}`}>{m.wave}</span>
              <span className="ml-auto font-mono text-sm text-slate-500">Opportunity {m.opportunity}/10</span>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <p className="text-sm text-slate-700"><span className="font-semibold">Demand: </span>{m.demand}</p>
              <p className="text-sm text-slate-700"><span className="font-semibold">India share: </span>{m.indiaShare}</p>
              <p className="text-sm text-slate-700"><span className="font-semibold">Tariff / access: </span>{m.tariff}</p>
              <p className="text-sm text-slate-700"><span className="font-semibold">Lane: </span>{m.lane}</p>
              <p className="text-sm text-slate-700"><span className="font-semibold">Buyer types: </span>{m.buyerTypes}</p>
              <p className="text-sm text-slate-700"><span className="font-semibold">Why this mill fits: </span>{m.fit}</p>
              <p className="text-sm text-slate-700"><span className="font-semibold">Entry move: </span>{m.entry}</p>
              <p className="text-sm text-slate-700"><span className="font-semibold">Seasonality: </span>{m.seasonality}</p>
            </div>
            <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800"><span className="font-semibold">Watch-out: </span>{m.risk}</p>
          </div>
        ))}
      </div>

      <Callout tone="blue" title="Activity that produces this section">
        HS trade pull for 5702 / 5703 / 5705, tariff check, competitor origin mix, and Panipat cluster export pattern. Status: done. Artifact: these five market cards.
      </Callout>
    </SectionShell>
  );
}
