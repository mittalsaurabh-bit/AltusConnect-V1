import { cn } from "@/lib/utils";

export function StatusBadge({ status }) {
  const map = {
    done: "bg-emerald-50 text-emerald-700 border-emerald-200",
    in_progress: "bg-sky-50 text-sky-700 border-sky-200",
    pending: "bg-slate-100 text-slate-600 border-slate-200",
    open: "bg-amber-50 text-amber-800 border-amber-200",
    watch: "bg-violet-50 text-violet-700 border-violet-200",
    High: "bg-red-50 text-red-700 border-red-200",
    Medium: "bg-amber-50 text-amber-800 border-amber-200",
    Low: "bg-slate-100 text-slate-600 border-slate-200",
    "Wave 1": "bg-blue-50 text-blue-700 border-blue-200",
    "Wave 2": "bg-indigo-50 text-indigo-700 border-indigo-200",
    "Wave 1–2": "bg-cyan-50 text-cyan-700 border-cyan-200",
  };
  const labelMap = {
    done: "Done",
    in_progress: "In progress",
    pending: "Not started",
    open: "Open gap",
    watch: "Watch",
  };
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide", map[status] || "bg-slate-100 text-slate-600 border-slate-200")}>
      {labelMap[status] || status}
    </span>
  );
}

export function ToneCard({ tone = "blue", children, className, ...props }) {
  const tones = {
    blue: "from-blue-50 to-white border-blue-100",
    green: "from-emerald-50 to-white border-emerald-100",
    amber: "from-amber-50 to-white border-amber-100",
    orange: "from-orange-50 to-white border-orange-100",
    purple: "from-violet-50 to-white border-violet-100",
    red: "from-rose-50 to-white border-rose-100",
    slate: "from-slate-50 to-white border-slate-200",
  };
  return (
    <div className={cn("rounded-xl border bg-gradient-to-br p-4 shadow-sm", tones[tone], className)} {...props}>
      {children}
    </div>
  );
}

export function SectionShell({ id, eyebrow, title, description, children }) {
  return (
    <section id={id} className="rounded-xl border border-slate-200 bg-white shadow-sm" data-testid={`strategy-section-${id}`}>
      <div className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white px-6 py-5">
        {eyebrow && <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-700">{eyebrow}</p>}
        <h2 className="mt-1 text-2xl font-bold text-slate-900">{title}</h2>
        {description && <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">{description}</p>}
      </div>
      <div className="space-y-8 p-6">{children}</div>
    </section>
  );
}

export function Subhead({ n, title, hint }) {
  return (
    <div className="mb-4 flex items-start gap-3">
      {n != null && (
        <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">{n}</div>
      )}
      <div>
        <h3 className="text-lg font-semibold text-slate-800">{title}</h3>
        {hint && <p className="text-sm text-slate-500">{hint}</p>}
      </div>
    </div>
  );
}

export function DataTable({ columns, rows, rowKey, accent = "blue" }) {
  const head = {
    blue: "bg-blue-50 text-slate-600",
    green: "bg-emerald-50 text-slate-600",
    orange: "bg-orange-50 text-slate-600",
    purple: "bg-violet-50 text-slate-600",
    teal: "bg-teal-50 text-slate-600",
    red: "bg-rose-50 text-slate-600",
    slate: "bg-slate-50 text-slate-600",
  };
  const hover = {
    blue: "hover:bg-blue-50",
    green: "hover:bg-emerald-50",
    orange: "hover:bg-orange-50",
    purple: "hover:bg-violet-50",
    teal: "hover:bg-teal-50",
    red: "hover:bg-rose-50",
    slate: "hover:bg-slate-50",
  };
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200">
      <table className="w-full text-left text-sm">
        <thead className={cn("border-b border-slate-200", head[accent])}>
          <tr>
            {columns.map((col) => (
              <th key={col.key} className="whitespace-nowrap px-4 py-3 font-semibold">{col.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={rowKey ? rowKey(row, index) : index} className={cn("border-b border-slate-100 last:border-0", hover[accent])}>
              {columns.map((col) => (
                <td key={col.key} className="px-4 py-3 align-top text-slate-700">
                  {col.render ? col.render(row, index) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ScoreBar({ label, score, note }) {
  const color = score >= 75 ? "bg-emerald-500" : score >= 55 ? "bg-amber-500" : "bg-rose-500";
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-slate-800">{label}</span>
        <span className="font-mono text-slate-600">{score}/100</span>
      </div>
      <div className="h-2 rounded-full bg-slate-100">
        <div className={cn("h-2 rounded-full", color)} style={{ width: `${score}%` }} />
      </div>
      {note && <p className="text-xs text-slate-500">{note}</p>}
    </div>
  );
}

export function Callout({ tone = "blue", title, children }) {
  const tones = {
    blue: "bg-blue-50 border-blue-200 text-blue-900",
    amber: "bg-amber-50 border-amber-200 text-amber-900",
    green: "bg-emerald-50 border-emerald-200 text-emerald-900",
    orange: "bg-orange-50 border-orange-200 text-orange-900",
    red: "bg-rose-50 border-rose-200 text-rose-900",
  };
  return (
    <div className={cn("rounded-lg border p-4 text-sm leading-relaxed", tones[tone])}>
      {title && <p className="mb-1 font-semibold">{title}</p>}
      {children}
    </div>
  );
}
