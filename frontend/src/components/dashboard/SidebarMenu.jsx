import { Link } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const SIDEBAR_SECTIONS = [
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
  { id: "trade_development", label: "Trade Development Resources", category: null },
  { id: "market_entry_strategy", label: "Market Entry Strategy", category: null },
];

export function SidebarMenu({ 
  productLabel, 
  activeSection, 
  onSectionSelect, 
  sidebarProductInput,
  onSidebarInputChange,
  onSidebarSearch
}) {
  return (
    <aside className="space-y-4" data-testid="dashboard-left-menu">
      <Card className="bg-white border border-slate-200 shadow-sm lg:sticky lg:top-20 flex flex-col" style={{ minHeight: '600px', maxHeight: 'calc(100vh - 100px)' }} data-testid="left-menu-card">
        <CardHeader className="pb-3 border-b border-slate-100 bg-gradient-to-r from-blue-50 to-slate-50">
          <CardTitle className="text-xl font-bold text-blue-800" data-testid="left-menu-title">{productLabel}</CardTitle>
          <p className="text-xs text-slate-500 mt-1">Export Intelligence Report</p>
        </CardHeader>
        <CardContent className="flex-1 overflow-y-auto py-3 px-2" data-testid="left-menu-items" style={{ minHeight: '400px' }}>
          {SIDEBAR_SECTIONS.map((item) => {
            if (item.category === "header") {
              return (
                <div key={item.id} className="pt-4 pb-2 px-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{item.label}</p>
                </div>
              );
            }
            
            const isSubItem = item.category && item.category !== "header";
            
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSectionSelect(item.id)}
                className={`w-full rounded-lg py-2.5 text-left text-sm font-medium transition-all duration-200 mb-1 ${
                  isSubItem ? "pl-6 pr-3" : "px-3"
                } ${
                  activeSection === item.id
                    ? "bg-blue-600 text-white shadow-md"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
                data-testid={`left-menu-item-${item.id}`}
              >
                {item.label}
              </button>
            );
          })}
        </CardContent>
        <div className="border-t border-slate-200 p-4 space-y-3 bg-slate-50" data-testid="left-menu-search-section">
          <form className="space-y-2" onSubmit={onSidebarSearch} data-testid="left-menu-search-form">
            <Label className="text-xs font-semibold text-slate-600" data-testid="left-menu-search-label">Search Another Product</Label>
            <Input
              value={sidebarProductInput}
              onChange={(e) => onSidebarInputChange(e.target.value)}
              placeholder="Enter product name"
              className="bg-white"
              data-testid="left-menu-search-input"
            />
            <Button type="submit" variant="outline" className="w-full bg-white hover:bg-blue-50" data-testid="left-menu-search-button">
              Search Another Product
            </Button>
          </form>
          <Button asChild variant="ghost" className="w-full text-slate-500 hover:text-slate-700" data-testid="left-menu-go-home-button">
            <Link to="/">Go to Home</Link>
          </Button>
        </div>
      </Card>
    </aside>
  );
}

export { SIDEBAR_SECTIONS };
