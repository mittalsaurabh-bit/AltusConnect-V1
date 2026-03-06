import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import { toast } from "@/components/ui/sonner";
import { InsightCards } from "@/components/dashboard/InsightCards";

export default function ReportDetailPage() {
  const { reportId } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const response = await api.get(`/reports/${reportId}`);
        setReport(response.data);
      } catch {
        toast.error("Unable to fetch report details");
      } finally {
        setLoading(false);
      }
    };

    fetchReport();
  }, [reportId]);

  if (loading) {
    return (
      <div className="trade-root grid min-h-screen place-items-center" data-testid="report-detail-loading-page">
        <p className="text-sm text-muted-foreground" data-testid="report-detail-loading-text">Loading report...</p>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="trade-root grid min-h-screen place-items-center px-6" data-testid="report-detail-missing-page">
        <Card className="glass-panel border-border/80" data-testid="report-not-found-card">
          <CardContent className="space-y-4 p-6" data-testid="report-not-found-content">
            <p className="text-sm text-muted-foreground" data-testid="report-not-found-message">The report was not found or has been removed.</p>
            <Button asChild data-testid="report-not-found-back-button">
              <Link to="/dashboard" data-testid="report-not-found-back-link">Back to dashboard</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="trade-root min-h-screen px-6 py-8" data-testid="report-detail-page">
      <div className="mx-auto max-w-6xl space-y-4" data-testid="report-detail-container">
        <Card className="glass-panel border-border/80" data-testid="report-detail-header-card">
          <CardHeader className="space-y-3">
            <Button asChild variant="outline" className="w-fit" data-testid="report-detail-back-button">
              <Link to="/dashboard" data-testid="report-detail-back-link">Back to dashboard</Link>
            </Button>
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground" data-testid="report-detail-kicker">Detailed Report</p>
            <CardTitle className="font-['Outfit'] text-3xl" data-testid="report-detail-product-name">{report.product_name}</CardTitle>
            <p className="text-sm text-muted-foreground" data-testid="report-detail-created-at">
              Created: {new Date(report.created_at).toLocaleString()}
            </p>
          </CardHeader>
        </Card>

        <InsightCards report={report} />
      </div>
    </div>
  );
}
