import { proposal } from "@/data/exportStrategyProposal";
import { Callout, DataTable, SectionShell, StatusBadge, Subhead, ToneCard } from "./shared";

export function CompetitivePositionSection() {
  const { competitors, positioning } = proposal;
  return (
    <SectionShell
      id="competition"
      eyebrow="Who they are compared against"
      title="Competitive position"
      description="A US importer will put this mill next to Panipat peers, Bhadohi handmade, Gaziantep machine-made, and China printed outdoor. The plan is to pick the fights we can win."
    >
      <DataTable
        accent="purple"
        rows={competitors}
        rowKey={(row) => row.name}
        columns={[
          { key: "name", label: "Competitor set", render: (row) => <span className="font-semibold text-violet-800">{row.name}</span> },
          { key: "origin", label: "Origin" },
          { key: "price", label: "Price" },
          { key: "quality", label: "Quality" },
          { key: "leadTime", label: "Lead time" },
          { key: "custom", label: "Customization" },
          { key: "sustainability", label: "Sustainability" },
          { key: "note", label: "Implication", render: (row) => <span className="text-xs text-slate-600">{row.note}</span> },
        ]}
      />

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
        <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Chosen play</p>
        <p className="mt-2 text-xl font-bold text-slate-900">{positioning.play}</p>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <p className="mb-2 text-sm font-semibold text-emerald-800">Do</p>
            <ul className="space-y-2">
              {positioning.do.map((item) => (
                <li key={item} className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm text-slate-700">{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold text-rose-800">Do not</p>
            <ul className="space-y-2">
              {positioning.dont.map((item) => (
                <li key={item} className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm text-slate-700">{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <Callout tone="blue" title="Activity that produces this section">
        10–15 competitor teardowns (websites, catalogs, Alibaba/IndiaMART, Domotex exhibitor lists). Status: in progress. Artifact: positioning note above.
      </Callout>
    </SectionShell>
  );
}

export function BuyerUniverseSection() {
  const { buyerSegments, anchorTargets, qualificationRules } = proposal;
  const total = buyerSegments.reduce((sum, s) => sum + s.count, 0);
  return (
    <SectionShell
      id="buyers"
      eyebrow="Who we will go after"
      title="Buyer universe"
      description="Proposal view only — counts, segments, and 12 anchor logos. The 700k purchase-manager table stays a drill-down after this plan is approved. Wave 1 working list is 150–300 named accounts."
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <ToneCard tone="green">
          <p className="text-xs uppercase text-slate-500">Qualified universe</p>
          <p className="text-3xl font-bold text-emerald-800">{total.toLocaleString()}</p>
        </ToneCard>
        <ToneCard tone="blue">
          <p className="text-xs uppercase text-slate-500">Wave 1 working list</p>
          <p className="text-3xl font-bold text-blue-800">150–300</p>
        </ToneCard>
        <ToneCard tone="purple">
          <p className="text-xs uppercase text-slate-500">Named DMs (priority)</p>
          <p className="text-3xl font-bold text-violet-800">80</p>
        </ToneCard>
        <ToneCard tone="orange">
          <p className="text-xs uppercase text-slate-500">Anchor targets</p>
          <p className="text-3xl font-bold text-orange-800">{anchorTargets.length}</p>
        </ToneCard>
      </div>

      <div>
        <Subhead n={1} title="Segments" hint="Hospitality and designer trade are real, but Wave 1 is importers and e-comm brands who can issue a PO." />
        <DataTable
          accent="green"
          rows={buyerSegments}
          rowKey={(row) => row.segment}
          columns={[
            { key: "segment", label: "Segment", render: (row) => <span className="font-semibold text-emerald-800">{row.segment}</span> },
            { key: "count", label: "Accounts", render: (row) => row.count.toLocaleString() },
            { key: "wave", label: "Wave", render: (row) => <StatusBadge status={row.wave} /> },
            { key: "example", label: "What this looks like", render: (row) => <span className="text-xs">{row.example}</span> },
          ]}
        />
      </div>

      <div>
        <Subhead n={2} title="Anchor targets the mill would recognize" hint="These are the logos we staff first — not a promise they will buy." />
        <DataTable
          accent="blue"
          rows={anchorTargets}
          rowKey={(row) => row.company}
          columns={[
            { key: "company", label: "Account", render: (row) => <span className="font-semibold text-blue-800">{row.company}</span> },
            { key: "country", label: "Country" },
            { key: "segment", label: "Segment", render: (row) => <span className="text-xs">{row.segment}</span> },
            { key: "role", label: "Typical role", render: (row) => <span className="text-xs">{row.role}</span> },
            { key: "why", label: "Why this mill", render: (row) => <span className="text-xs text-slate-600">{row.why}</span> },
          ]}
        />
      </div>

      <div>
        <Subhead n={3} title="Qualification rules" hint="If an account fails these, it does not enter outreach." />
        <ol className="space-y-2">
          {qualificationRules.map((rule, index) => (
            <li key={rule} className="flex gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
              <span className="font-bold text-blue-700">{index + 1}.</span>
              <span>{rule}</span>
            </li>
          ))}
        </ol>
      </div>

      <Callout tone="blue" title="Activity that produces this section">
        Buyer discovery + purchase-manager mapping + shortlist of 150–300 Wave 1 accounts. Status: in progress. Decision-maker mapping has not started.
      </Callout>
    </SectionShell>
  );
}

export function ReadinessSection() {
  const { complianceItems } = proposal;
  const open = complianceItems.filter((i) => i.status === "open").length;
  const inProgress = complianceItems.filter((i) => i.status === "in_progress").length;
  const done = complianceItems.filter((i) => i.status === "done").length;
  return (
    <SectionShell
      id="readiness"
      eyebrow="What blocks a first shipment"
      title="Readiness & compliance"
      description="A checklist with status, owner, and which market it blocks. US/UAE conversations can start on lab tests; EU retail cannot start without OEKO-TEX."
    >
      <div className="grid grid-cols-3 gap-3">
        <ToneCard tone="green"><p className="text-xs uppercase text-slate-500">Closed</p><p className="text-2xl font-bold text-emerald-800">{done}</p></ToneCard>
        <ToneCard tone="blue"><p className="text-xs uppercase text-slate-500">In progress</p><p className="text-2xl font-bold text-blue-800">{inProgress}</p></ToneCard>
        <ToneCard tone="red"><p className="text-xs uppercase text-slate-500">Open blockers</p><p className="text-2xl font-bold text-rose-800">{open}</p></ToneCard>
      </div>

      <DataTable
        accent="red"
        rows={complianceItems}
        rowKey={(row) => row.item}
        columns={[
          { key: "item", label: "Requirement", render: (row) => <span className="font-semibold text-slate-800">{row.item}</span> },
          { key: "market", label: "Market" },
          { key: "status", label: "Status", render: (row) => <StatusBadge status={row.status} /> },
          { key: "owner", label: "Owner", render: (row) => <span className="text-xs">{row.owner}</span> },
          { key: "blocks", label: "Blocks", render: (row) => <span className="text-xs">{row.blocks}</span> },
          { key: "timeline", label: "When", render: (row) => <span className="text-xs">{row.timeline}</span> },
          { key: "note", label: "Note", render: (row) => <span className="text-xs text-slate-600">{row.note}</span> },
        ]}
      />

      <Callout tone="amber" title="Wave 1 vs Wave 2">
        Three open gaps block US retail-grade listings: flammability (16 CFR 1630/1631), Prop 65, and fibre labels. OEKO-TEX is a Wave 2 gate, not a reason to delay USA/UAE outreach. Activity: document audit + lab/test plan + certification roadmap.
      </Callout>
    </SectionShell>
  );
}

export function OfferPricingSection() {
  const { skus, pricingNotes } = proposal;
  return (
    <SectionShell
      id="offer"
      eyebrow="What we will actually sell"
      title="Offer & pricing"
      description="Not the full domestic catalogue. Eight to twelve export-ready SKUs with specs, Incoterms, sampling rules, and a capacity hold so Diwali season does not kill the first US PO."
    >
      <DataTable
        accent="orange"
        rows={skus}
        rowKey={(row) => row.code}
        columns={[
          { key: "code", label: "SKU", render: (row) => <span className="font-mono text-xs font-semibold text-orange-800">{row.code}</span> },
          { key: "name", label: "Line" },
          { key: "tier", label: "Tier" },
          { key: "fob", label: "Indicative FOB", render: (row) => <span className="font-medium text-slate-900">{row.fob}</span> },
          { key: "moq", label: "MOQ", render: (row) => <span className="text-xs">{row.moq}</span> },
          { key: "note", label: "Role in the offer", render: (row) => <span className="text-xs text-slate-600">{row.note}</span> },
        ]}
      />

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {pricingNotes.map((note) => (
          <div key={note.topic} className="rounded-lg border border-slate-200 p-4">
            <p className="text-sm font-semibold text-slate-900">{note.topic}</p>
            <p className="mt-1 text-sm text-slate-600">{note.detail}</p>
          </div>
        ))}
      </div>

      <Callout tone="blue" title="Activity that produces this section">
        SKU rationalization workshop + spec-sheet template + 8–12 export-ready SKUs. Status: in progress. Company must put cost sheets and physical samples on the table this week.
      </Callout>
    </SectionShell>
  );
}
