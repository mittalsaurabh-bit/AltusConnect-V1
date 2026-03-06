import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const InsightCards = ({ report }) => {
  const countries = report?.insights?.top_countries ?? [];

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2" data-testid="insight-cards-grid">
      <Card className="glass-panel border-border/80" data-testid="market-demand-card">
        <CardHeader>
          <CardTitle className="font-['Outfit'] text-xl" data-testid="market-demand-title">Market Demand</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-end justify-between" data-testid="market-demand-score-wrap">
            <p className="text-sm text-muted-foreground" data-testid="market-demand-label">Demand Score</p>
            <p className="font-['JetBrains_Mono'] text-3xl font-semibold text-primary" data-testid="market-demand-score">
              {report.insights.market_demand.demand_score}/10
            </p>
          </div>
          <p className="text-sm text-muted-foreground" data-testid="market-demand-overview">
            {report.insights.market_demand.overview}
          </p>
          <ul className="space-y-2" data-testid="market-demand-trends-list">
            {report.insights.market_demand.key_trends.map((trend, index) => (
              <li className="rounded-md border border-border/70 px-3 py-2 text-sm" key={`${trend}-${index}`} data-testid={`market-demand-trend-${index}`}>
                {trend}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card className="glass-panel border-border/80" data-testid="top-countries-card">
        <CardHeader>
          <CardTitle className="font-['Outfit'] text-xl" data-testid="top-countries-title">Top Countries</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2" data-testid="top-countries-chart">
            {countries.map((country, index) => (
              <div className="rounded-md border border-border/70 p-2" key={`${country.country}-bar-${index}`} data-testid={`top-country-bar-${index}`}>
                <div className="flex items-center justify-between text-xs" data-testid={`top-country-bar-label-${index}`}>
                  <span>{country.country}</span>
                  <span className="font-['JetBrains_Mono']">{country.opportunity_score}/10</span>
                </div>
                <div className="mt-2 h-2 rounded bg-secondary" data-testid={`top-country-bar-track-${index}`}>
                  <div
                    className="h-full rounded bg-primary"
                    style={{ width: `${Math.max(5, country.opportunity_score * 10)}%` }}
                    data-testid={`top-country-bar-fill-${index}`}
                  />
                </div>
              </div>
            ))}
          </div>
          <ul className="space-y-2" data-testid="top-countries-list">
            {countries.map((country, index) => (
              <li className="rounded-md border border-border/70 px-3 py-2 text-sm" key={`${country.country}-${index}`} data-testid={`top-country-item-${index}`}>
                <span className="font-semibold text-foreground">{country.country}</span> — {country.reason}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card className="glass-panel border-border/80" data-testid="compliance-card">
        <CardHeader>
          <CardTitle className="font-['Outfit'] text-xl" data-testid="compliance-title">Compliance Docs</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2" data-testid="compliance-list">
          {report.insights.compliance_docs.map((doc, index) => (
            <div className="rounded-md border border-border/70 px-3 py-2" key={`${doc.document}-${index}`} data-testid={`compliance-item-${index}`}>
              <p className="font-semibold" data-testid={`compliance-document-${index}`}>{doc.document}</p>
              <p className="text-sm text-muted-foreground" data-testid={`compliance-description-${index}`}>{doc.description}</p>
              <p className="text-xs uppercase tracking-wide text-muted-foreground" data-testid={`compliance-authority-${index}`}>
                {doc.issuing_authority}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="glass-panel border-border/80" data-testid="pricing-and-risk-card">
        <CardHeader>
          <CardTitle className="font-['Outfit'] text-xl" data-testid="pricing-risk-title">Pricing Range & Risks</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-md border border-border/70 px-3 py-3" data-testid="pricing-range-wrap">
            <p className="text-xs uppercase tracking-wide text-muted-foreground" data-testid="pricing-range-label">Suggested USD Range</p>
            <p className="font-['JetBrains_Mono'] text-lg" data-testid="pricing-range-value">
              ${report.insights.pricing_range.suggested_min_usd} — ${report.insights.pricing_range.suggested_max_usd}
            </p>
            <p className="text-sm text-muted-foreground" data-testid="pricing-range-notes">{report.insights.pricing_range.notes}</p>
          </div>
          <ul className="space-y-2" data-testid="risks-list">
            {report.insights.risks.map((risk, index) => (
              <li className="rounded-md border border-border/70 px-3 py-2 text-sm" key={`${risk.risk}-${index}`} data-testid={`risk-item-${index}`}>
                <p className="font-semibold" data-testid={`risk-title-${index}`}>{risk.risk}</p>
                <p className="text-xs uppercase tracking-wide text-amber-400" data-testid={`risk-severity-${index}`}>
                  {risk.severity}
                </p>
                <p className="text-muted-foreground" data-testid={`risk-mitigation-${index}`}>{risk.mitigation}</p>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
};
