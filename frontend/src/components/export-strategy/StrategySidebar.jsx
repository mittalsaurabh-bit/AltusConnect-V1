import { Link } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { STRATEGY_SECTIONS } from "@/data/exportStrategyProposal";

export function StrategySidebar({ companyName, cluster, activeSection, onSectionSelect, standalone = false }) {
  let lastGroup = null;
  return (
    <aside className="space-y-4" data-testid="strategy-sidebar">
      <Card className="flex flex-col border border-slate-200 bg-white shadow-sm lg:sticky lg:top-20" style={{ minHeight: "600px", maxHeight: "calc(100vh - 100px)" }}>
        <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-blue-50 to-slate-50 pb-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-700">Export Strategy Proposal</p>
          <CardTitle className="text-lg font-bold leading-snug text-blue-900">{companyName}</CardTitle>
          <p className="mt-1 text-xs text-slate-500">{cluster}</p>
        </CardHeader>
        <CardContent className="flex-1 overflow-y-auto px-2 py-3" style={{ minHeight: "400px" }}>
          {STRATEGY_SECTIONS.map((item) => {
            const showGroup = item.group !== lastGroup;
            lastGroup = item.group;
            return (
              <div key={item.id}>
                {showGroup && (
                  <p className="px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">{item.group}</p>
                )}
                <button
                  type="button"
                  onClick={() => onSectionSelect(item.id)}
                  className={`mb-1 w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-all duration-200 ${
                    activeSection === item.id
                      ? "bg-blue-600 text-white shadow-md"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                  data-testid={`strategy-nav-${item.id}`}
                >
                  {item.label}
                </button>
              </div>
            );
          })}
        </CardContent>
        <div className="space-y-2 border-t border-slate-200 bg-slate-50 p-4">
          <p className="text-xs text-slate-500">Sample company engagement for a Panipat carpet &amp; rugs mill. Structure applies to any exporter.</p>
          {standalone ? (
            <Button asChild variant="outline" className="w-full bg-white">
              <a href="https://altusconnect.com/">Back to Altus Connect</a>
            </Button>
          ) : (
            <>
              <Button asChild variant="outline" className="w-full bg-white">
                <Link to="/dashboard">Product opportunity report</Link>
              </Button>
              <Button asChild variant="ghost" className="w-full text-slate-500 hover:text-slate-700">
                <Link to="/">Go to Home</Link>
              </Button>
            </>
          )}
        </div>
      </Card>
    </aside>
  );
}
