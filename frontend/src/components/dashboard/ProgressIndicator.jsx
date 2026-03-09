import { Loader2, Check, X } from "lucide-react";

const REPORT_SECTIONS = [
  { id: "product_basics", name: "Product Overview" },
  { id: "trade_data", name: "Trade Intelligence" },
  { id: "market_analysis", name: "Market Analysis" },
  { id: "demand_intelligence", name: "Demand Intelligence" },
  { id: "competitive_landscape", name: "Competitive Landscape" },
  { id: "export_opportunities", name: "Export Opportunities" },
  { id: "certifications", name: "Certifications" },
  { id: "trade_shows", name: "Trade Shows" },
];

export function ProgressIndicator({ sectionStatuses }) {
  const completedCount = Object.values(sectionStatuses).filter(s => s === "completed").length;
  const hasError = Object.values(sectionStatuses).some(s => s === "failed");
  
  return (
    <div className="bg-white rounded-lg border border-slate-200 p-4 mb-4" data-testid="progress-indicator">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-slate-700">Generating Report</h3>
        <span className="text-xs text-slate-500">{completedCount} of {REPORT_SECTIONS.length} sections completed</span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {REPORT_SECTIONS.map((section) => {
          const status = sectionStatuses[section.id] || "pending";
          return (
            <div 
              key={section.id}
              className={`flex items-center gap-2 p-2 rounded text-xs ${
                status === "completed" ? "bg-green-50 text-green-700" :
                status === "generating" ? "bg-blue-50 text-blue-700" :
                status === "failed" ? "bg-red-50 text-red-700" :
                "bg-slate-50 text-slate-500"
              }`}
              data-testid={`progress-section-${section.id}`}
            >
              {status === "generating" && <Loader2 className="h-3 w-3 animate-spin" />}
              {status === "completed" && <Check className="h-3 w-3" />}
              {status === "failed" && <X className="h-3 w-3" />}
              {status === "pending" && <span className="h-3 w-3 rounded-full bg-slate-300"></span>}
              <span className="truncate">{section.name}</span>
            </div>
          );
        })}
      </div>
      {hasError && (
        <p className="mt-2 text-xs text-amber-600">Some sections failed to generate. The report will show available data.</p>
      )}
    </div>
  );
}

export { REPORT_SECTIONS };
