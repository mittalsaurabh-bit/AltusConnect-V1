import { Card, CardContent } from "@/components/ui/card";

export function SectionCard({ activeSection, id, title, children }) {
  if (activeSection !== id) return null;
  
  return (
    <Card className="bg-white border-slate-200" data-testid={`section-${id}`}>
      <CardContent className="pt-6">
        <h2 className="text-2xl font-bold text-slate-900 mb-4 border-b border-slate-100 pb-3" data-testid={`section-${id}-title`}>{title}</h2>
        {children}
      </CardContent>
    </Card>
  );
}

// Helper component for displaying metrics in a grid
export function MetricCard({ title, value, subtitle, color = "blue" }) {
  const colorClasses = {
    blue: "bg-blue-50 border-blue-200 text-blue-700",
    green: "bg-green-50 border-green-200 text-green-700",
    orange: "bg-orange-50 border-orange-200 text-orange-700",
    purple: "bg-purple-50 border-purple-200 text-purple-700",
    red: "bg-red-50 border-red-200 text-red-700",
  };
  
  return (
    <div className={`p-4 rounded-lg border ${colorClasses[color] || colorClasses.blue}`}>
      <p className="text-xs uppercase tracking-wider opacity-75">{title}</p>
      <p className="text-2xl font-bold mt-1">{value}</p>
      {subtitle && <p className="text-xs mt-1 opacity-75">{subtitle}</p>}
    </div>
  );
}

// Helper for opportunity score badges
export function OpportunityBadge({ score, label }) {
  let bgColor = "bg-slate-100 text-slate-700";
  if (score >= 8) bgColor = "bg-green-100 text-green-700";
  else if (score >= 6) bgColor = "bg-yellow-100 text-yellow-700";
  else if (score >= 4) bgColor = "bg-orange-100 text-orange-700";
  else bgColor = "bg-red-100 text-red-700";
  
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-medium ${bgColor}`}>
      {label || score}
    </span>
  );
}

// Color constants for charts
export const PIE_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#06b6d4", "#84cc16"];
export const PRICE_TIER_COLORS = { Premium: "#8b5cf6", "Upper-Mid": "#3b82f6", "Mid-Range": "#10b981", "Value": "#f59e0b", "Budget": "#ef4444" };
export const OPPORTUNITY_COLORS = { "High Opportunity": "#16a34a", "Medium Opportunity": "#ca8a04", "Low Opportunity": "#ea580c", "Saturated": "#dc2626" };
