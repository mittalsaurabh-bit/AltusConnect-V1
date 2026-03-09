import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Download } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { generateExportReportPDF } from "@/utils/generatePDF";

export function DownloadSection({ report, reportData, productLabel }) {
  if (!report) return null;
  
  const handleDownload = () => {
    try {
      generateExportReportPDF(reportData, productLabel);
      toast.success("PDF downloaded successfully!");
    } catch (error) {
      console.error("PDF generation error:", error);
      toast.error("PDF generation failed. Please try again.");
    }
  };
  
  return (
    <section className="mt-6 rounded-xl border border-slate-200 bg-gradient-to-r from-blue-50 to-slate-50 p-5" data-testid="dashboard-download-section">
      <div className="flex flex-col items-center justify-center gap-3 md:flex-row md:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900" data-testid="download-section-title">Download Report</h3>
          <p className="text-sm text-slate-600">Get a professionally formatted PDF of your export intelligence report.</p>
        </div>
        <Button onClick={handleDownload} className="gap-2 px-6" data-testid="download-pdf-button">
          <Download className="h-4 w-4" />
          Download PDF
        </Button>
      </div>
    </section>
  );
}

export function AIDisclaimer() {
  return (
    <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3" data-testid="ai-disclaimer">
      <svg className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <div>
        <p className="text-sm font-semibold text-amber-800">AI-Generated Data Disclaimer</p>
        <p className="text-xs text-amber-700 mt-1">
          This report is generated using AI and should be used for indicative purposes only. While we strive for accuracy, 
          trade statistics, pricing data, and market insights may not reflect the most current information. We recommend 
          verifying critical data with official trade databases (UN Comtrade, ITC Trade Map) and consulting with export 
          professionals before making business decisions.
        </p>
      </div>
    </div>
  );
}

export function ContactForm({ 
  productName,
  leadForm, 
  updateLeadField, 
  submittingLead, 
  onSubmit 
}) {
  return (
    <section className="mt-6 rounded-xl border border-blue-200 bg-gradient-to-br from-blue-50 via-white to-slate-50 p-6" data-testid="dashboard-static-contact-section">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-slate-900" data-testid="dashboard-static-contact-title">Talk to Our Export Advisory Team</h2>
        <p className="text-sm text-slate-600 mt-2">Get personalized guidance for exporting {productName}</p>
      </div>
      <form className="max-w-xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-4" onSubmit={onSubmit} data-testid="dashboard-static-contact-form">
        <div className="space-y-1">
          <Label className="text-sm font-medium">Name *</Label>
          <Input value={leadForm.name} onChange={(e) => updateLeadField("name", e.target.value)} required className="bg-white" data-testid="dashboard-static-name-input" />
        </div>
        <div className="space-y-1">
          <Label className="text-sm font-medium">Email *</Label>
          <Input type="email" value={leadForm.email} onChange={(e) => updateLeadField("email", e.target.value)} required className="bg-white" data-testid="dashboard-static-email-input" />
        </div>
        <div className="space-y-1">
          <Label className="text-sm font-medium">Phone *</Label>
          <Input value={leadForm.phone} onChange={(e) => updateLeadField("phone", e.target.value)} required className="bg-white" data-testid="dashboard-static-phone-input" />
        </div>
        <div className="space-y-1">
          <Label className="text-sm font-medium">Company</Label>
          <Input value={leadForm.company_name} onChange={(e) => updateLeadField("company_name", e.target.value)} className="bg-white" data-testid="dashboard-static-company-input" />
        </div>
        <div className="md:col-span-2 space-y-1">
          <Label className="text-sm font-medium">Message (Optional)</Label>
          <Textarea rows={3} value={leadForm.message} onChange={(e) => updateLeadField("message", e.target.value)} placeholder="Tell us about your export requirements..." className="bg-white" data-testid="dashboard-static-message-input" />
        </div>
        <div className="md:col-span-2 flex justify-center">
          <Button type="submit" disabled={submittingLead} className="px-8 py-2" data-testid="dashboard-static-submit-button">{submittingLead ? "Submitting..." : "Submit Inquiry"}</Button>
        </div>
      </form>
    </section>
  );
}
