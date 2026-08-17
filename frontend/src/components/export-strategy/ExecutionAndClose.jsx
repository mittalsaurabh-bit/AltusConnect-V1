import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { proposal, activitySummary } from "@/data/exportStrategyProposal";
import { Callout, DataTable, SectionShell, StatusBadge, Subhead, ToneCard } from "./shared";

export function ActivityPlanSection() {
  const { workstreams } = proposal;
  return (
    <SectionShell
      id="activities"
      eyebrow="The proposal"
      title="Defined activity plan"
      description="Twenty-eight activities across five workstreams. Each has an owner, cadence, mill input, deliverable, and success metric. This is what Altus will actually run — not a list of suggestions."
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <ToneCard tone="slate"><p className="text-xs uppercase text-slate-500">Total activities</p><p className="text-2xl font-bold">{activitySummary.total}</p></ToneCard>
        <ToneCard tone="green"><p className="text-xs uppercase text-slate-500">Done</p><p className="text-2xl font-bold text-emerald-800">{activitySummary.done}</p></ToneCard>
        <ToneCard tone="blue"><p className="text-xs uppercase text-slate-500">In progress</p><p className="text-2xl font-bold text-blue-800">{activitySummary.inProgress}</p></ToneCard>
        <ToneCard tone="amber"><p className="text-xs uppercase text-slate-500">Not started</p><p className="text-2xl font-bold text-amber-800">{activitySummary.pending}</p></ToneCard>
      </div>

      {workstreams.map((ws) => (
        <div key={ws.id} className="rounded-xl border border-slate-200">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-blue-50 to-white px-5 py-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Workstream {ws.id} · {ws.window}</p>
              <h3 className="text-xl font-bold text-slate-900">{ws.name}</h3>
              <p className="mt-1 text-sm text-slate-600">{ws.objective}</p>
            </div>
            <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
              {ws.activities.length} activities
            </span>
          </div>
          <div className="p-4">
            <DataTable
              accent="blue"
              rows={ws.activities}
              rowKey={(row) => row.name}
              columns={[
                { key: "name", label: "Activity", render: (row) => <span className="font-semibold text-slate-900">{row.name}</span> },
                { key: "what", label: "What happens", render: (row) => <span className="text-xs text-slate-600">{row.what}</span> },
                { key: "cadence", label: "Cadence", render: (row) => <span className="text-xs">{row.cadence}</span> },
                { key: "owner", label: "Owner", render: (row) => <span className="text-xs font-medium">{row.owner}</span> },
                { key: "companyNeed", label: "Mill must provide", render: (row) => <span className="text-xs">{row.companyNeed}</span> },
                { key: "deliverable", label: "Deliverable", render: (row) => <span className="text-xs">{row.deliverable}</span> },
                { key: "metric", label: "Success metric", render: (row) => <span className="text-xs">{row.metric}</span> },
                { key: "status", label: "Status", render: (row) => <StatusBadge status={row.status} /> },
              ]}
            />
          </div>
        </div>
      ))}
    </SectionShell>
  );
}

export function CalendarSection() {
  const { calendar } = proposal;
  return (
    <SectionShell
      id="calendar"
      eyebrow="Operating rhythm"
      title="90-day calendar"
      description="Week-by-week so the mill knows when samples, certs, and founder time are required. Altus cannot create a pipeline if FOB and samples slip."
    >
      <div className="relative space-y-3 before:absolute before:left-[18px] before:top-3 before:h-[calc(100%-24px)] before:w-px before:bg-blue-200">
        {calendar.map((row) => (
          <div key={row.week} className="relative ml-2 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-[88px_1fr_1fr_1fr]">
            <div className="flex items-center gap-3">
              <span className="z-10 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">{row.week.split("–")[0]}</span>
              <div>
                <p className="text-xs font-semibold uppercase text-blue-700">Wk {row.week}</p>
                <p className="text-sm font-bold text-slate-900">{row.label}</p>
              </div>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase text-slate-400">Altus</p>
              <p className="text-sm text-slate-700">{row.altus}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase text-slate-400">Mill</p>
              <p className="text-sm text-slate-700">{row.company}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase text-slate-400">Milestone</p>
              <p className="text-sm font-medium text-emerald-800">{row.milestone}</p>
            </div>
          </div>
        ))}
      </div>
      <Callout tone="amber" title="Capacity note">
        Weeks 9–13 overlap North India wedding/festive production. The mill must hold 18–22% of tufting for export or the calendar fails at the RFQ window.
      </Callout>
    </SectionShell>
  );
}

export function PipelineSection() {
  const { pipelineStages, outcomeTargets } = proposal;
  return (
    <SectionShell
      id="pipeline"
      eyebrow="How we will keep score"
      title="Pipeline & outcome KPIs"
      description="Empty stages are honest: outreach has not started. The 90-day target is 40 qualified conversations, 8 meetings, 12 samples, 2–3 RFQs, and one pilot in flight — not a promise to fill the factory."
    >
      <div className="h-64 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={pipelineStages}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="stage" tick={{ fontSize: 11 }} interval={0} angle={-20} textAnchor="end" height={60} />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {pipelineStages.map((stage) => (
          <div key={stage.stage} className="rounded-lg border border-slate-200 p-3">
            <p className="text-xs font-semibold uppercase text-slate-500">{stage.stage}</p>
            <p className="text-2xl font-bold text-slate-900">{stage.count}</p>
            <p className="text-xs text-slate-500">{stage.note}</p>
          </div>
        ))}
      </div>

      <Subhead title="Committed 90 / 120-day targets" hint="If these miss, we change the offer or the list — we do not quietly inflate activity counts." />
      <DataTable
        accent="teal"
        rows={outcomeTargets}
        rowKey={(row) => row.kpi}
        columns={[
          { key: "kpi", label: "KPI", render: (row) => <span className="font-semibold">{row.kpi}</span> },
          { key: "target", label: "Target" },
          { key: "by", label: "By when" },
        ]}
      />
    </SectionShell>
  );
}

export function RisksSection() {
  const { risks } = proposal;
  return (
    <SectionShell
      id="risks"
      eyebrow="What can kill the plan"
      title="Risks & dependencies"
      description="A proposal that hides these is not a proposal. Each risk has an owner and a mitigation activity already on the plan."
    >
      <DataTable
        accent="red"
        rows={risks}
        rowKey={(row) => row.risk}
        columns={[
          { key: "risk", label: "Risk", render: (row) => <span className="font-semibold text-slate-900">{row.risk}</span> },
          { key: "impact", label: "Impact", render: (row) => <StatusBadge status={row.impact} /> },
          { key: "effect", label: "If it happens", render: (row) => <span className="text-xs">{row.effect}</span> },
          { key: "mitigation", label: "Mitigation already in the plan", render: (row) => <span className="text-xs text-slate-600">{row.mitigation}</span> },
          { key: "owner", label: "Owner" },
        ]}
      />
    </SectionShell>
  );
}

export function EngagementSection() {
  const { splitOfWork, cadence, artifacts, nextStep, company } = proposal;
  return (
    <SectionShell
      id="engagement"
      eyebrow="How we work"
      title="Engagement, split of work, next step"
      description={`Approve this dashboard as the working contract for ${company.shortName}. Weekly pipeline call is the operating system.`}
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
          <h3 className="font-semibold text-emerald-900">Altus runs</h3>
          <ul className="mt-3 space-y-2 text-sm text-emerald-950">
            {splitOfWork.altus.map((item) => <li key={item}>• {item}</li>)}
          </ul>
        </div>
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
          <h3 className="font-semibold text-blue-900">The mill runs</h3>
          <ul className="mt-3 space-y-2 text-sm text-blue-950">
            {splitOfWork.company.map((item) => <li key={item}>• {item}</li>)}
          </ul>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
          <h3 className="font-semibold text-slate-900">Not included</h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-700">
            {splitOfWork.notIncluded.map((item) => <li key={item}>• {item}</li>)}
          </ul>
        </div>
      </div>

      <div>
        <Subhead title="Cadence" />
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {cadence.map((c) => (
            <ToneCard key={c.event} tone="blue">
              <p className="font-semibold text-slate-900">{c.event}</p>
              <p className="mt-1 text-sm text-slate-600">{c.length}</p>
              <p className="text-xs text-slate-500">{c.who}</p>
            </ToneCard>
          ))}
        </div>
      </div>

      <div>
        <Subhead title="Artifacts the mill receives" />
        <div className="flex flex-wrap gap-2">
          {artifacts.map((item) => (
            <span key={item} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700">{item}</span>
          ))}
        </div>
      </div>

      <div className="rounded-xl bg-gradient-to-r from-blue-700 to-blue-900 p-6 text-white">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-200">Next step</p>
        <h3 className="mt-1 text-2xl font-bold">{nextStep.title}</h3>
        <ol className="mt-4 space-y-2 text-sm text-blue-50">
          {nextStep.steps.map((step, index) => (
            <li key={step} className="flex gap-3">
              <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-white/20 text-xs font-bold">{index + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        <p className="mt-5 text-xs text-blue-200">Contact: info@altusconnect.com · +91 99583 77053 · +1 646 762 5015</p>
      </div>
    </SectionShell>
  );
}
