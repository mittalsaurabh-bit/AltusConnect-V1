import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Globe, BarChart3, Zap, Search, CheckCircle, AlertCircle, Loader2, X, Map } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/sonner";
import { api } from "@/lib/api";

export default function LandingPage() {
  const [productInput, setProductInput] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [validationResult, setValidationResult] = useState(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [submittingContact, setSubmittingContact] = useState(false);
  const [contactForm, setContactForm] = useState({
    name: "",
    company: "",
    email: "",
    phone: "",
    products: "",
    message: "",
  });
  const navigate = useNavigate();

  const [validationError, setValidationError] = useState("");

  const handleValidate = async (event) => {
    event.preventDefault();
    const trimmed = productInput.trim();
    if (!trimmed) {
      return;
    }
    
    setIsValidating(true);
    setValidationResult(null);
    setValidationError("");
    
    try {
      const response = await api.post("/products/validate", { input_text: trimmed });
      setValidationResult(response.data);
      
      if (response.data.is_valid) {
        setShowConfirmation(true);
      } else {
        setValidationError(response.data.error_message || "Invalid product. Please try again.");
      }
    } catch (error) {
      setValidationError("Unable to validate product. Please try again.");
    } finally {
      setIsValidating(false);
    }
  };

  const handleConfirmAndProceed = () => {
    if (validationResult?.product_name) {
      // Pass product name, HS code, and description to dashboard
      const params = new URLSearchParams({
        product: validationResult.product_name,
        hs_code: validationResult.hs_code,
        description: validationResult.description
      });
      navigate(`/dashboard?${params.toString()}`);
    }
  };

  const handleCancelConfirmation = () => {
    setShowConfirmation(false);
    setValidationResult(null);
  };
  
  const clearValidationError = () => {
    setValidationError("");
  };

  const updateContactField = (key, value) => {
    setContactForm((previous) => ({ ...previous, [key]: value }));
  };

  const handleContactSubmit = async (event) => {
    event.preventDefault();
    setSubmittingContact(true);

    try {
      const fallbackMessage = `Interested in exporting: ${contactForm.products}`;
      const finalMessage = contactForm.message.trim() || fallbackMessage;

      await api.post("/leads", {
        name: contactForm.name,
        designation: "Not specified",
        email: contactForm.email,
        phone: contactForm.phone,
        company_name: contactForm.company || "Not provided",
        website: "https://not-provided.example",
        message: finalMessage,
        product_name: contactForm.products,
      });

      toast.success("Inquiry submitted successfully. Our team will contact you shortly.");
      setContactForm({
        name: "",
        company: "",
        email: "",
        phone: "",
        products: "",
        message: "",
      });
    } catch (error) {
      toast.error(error?.response?.data?.detail || "Unable to submit inquiry");
    } finally {
      setSubmittingContact(false);
    }
  };

  return (
    <div className="min-h-screen" data-testid="landing-page">
      {/* Hero Section with Dark Background */}
      <section 
        className="relative min-h-[90vh] bg-[#0a1628] overflow-hidden"
        data-testid="landing-hero-section"
      >
        {/* World Map Background */}
        <div 
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage: `url('/contact-trade-map.jpg')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            filter: 'brightness(0.4) hue-rotate(200deg)',
          }}
        />
        
        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0a1628]/80 via-[#0a1628]/60 to-[#0a1628]" />
        
        {/* Grid Pattern Overlay */}
        <div 
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: `
              linear-gradient(rgba(59, 130, 246, 0.3) 1px, transparent 1px),
              linear-gradient(90deg, rgba(59, 130, 246, 0.3) 1px, transparent 1px)
            `,
            backgroundSize: '50px 50px',
          }}
        />

        {/* Header */}
        <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-5 md:px-12" data-testid="landing-top-bar">
          <div className="flex items-center gap-3" data-testid="landing-logo-wrap">
            <Link to="/" data-testid="landing-logo-home-link">
              <img src="/altus-connect-logo.png" alt="Altus Connect logo" className="h-10 w-auto rounded-md" data-testid="landing-logo-image" />
            </Link>
          </div>

          <div className="flex items-center gap-2" data-testid="landing-auth-buttons-wrap">
            <Button asChild variant="ghost" className="text-white hover:bg-white/10" data-testid="landing-export-strategy-link">
              <Link to="/export-strategy">Export Strategy</Link>
            </Button>
            <Button asChild variant="ghost" className="text-white hover:bg-white/10" data-testid="landing-top-login-button">
              <Link to="/auth?mode=login" data-testid="landing-top-login-link">Login</Link>
            </Button>
            <Button asChild className="bg-blue-600 hover:bg-blue-700" data-testid="landing-top-register-button">
              <Link to="/auth?mode=register" data-testid="landing-top-register-link">Register</Link>
            </Button>
          </div>
        </header>

        {/* Hero Content */}
        <div className="relative z-10 mx-auto max-w-7xl px-6 pt-12 pb-20 md:px-12 md:pt-20">
          {/* Badge */}
          <div className="mb-8" data-testid="landing-badge-wrap">
            <span className="inline-flex items-center gap-2 rounded-full bg-blue-900/50 border border-blue-700/50 px-4 py-2 text-sm font-medium text-blue-300" data-testid="landing-badge">
              <span className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"></span>
              AI-POWERED EXPORT INTELLIGENCE
            </span>
          </div>

          {/* Main Headline */}
          <h1 className="max-w-4xl font-['Outfit'] text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl" data-testid="landing-headline">
            Find Global Buyers for Your Product{" "}
            <span className="text-[#5eb8ff]">in Seconds</span>
          </h1>

          {/* Description */}
          <p className="mt-6 max-w-2xl text-lg text-slate-300 leading-relaxed" data-testid="landing-description">
            Enter your product name to instantly generate a detailed export opportunity report including global demand, importing countries, buyer industries, and pricing insights.
          </p>

          {/* Feature Badges */}
          <div className="mt-8 flex flex-wrap items-center gap-6" data-testid="landing-feature-badges">
            <div className="flex items-center gap-2 text-slate-300" data-testid="landing-badge-countries">
              <Globe className="h-5 w-5 text-blue-400" />
              <span className="text-sm font-medium">195 Countries Covered</span>
            </div>
            <div className="flex items-center gap-2 text-slate-300" data-testid="landing-badge-data">
              <BarChart3 className="h-5 w-5 text-orange-400" />
              <span className="text-sm font-medium">Trade Intelligence Data</span>
            </div>
            <div className="flex items-center gap-2 text-slate-300" data-testid="landing-badge-ai">
              <Zap className="h-5 w-5 text-yellow-400" />
              <span className="text-sm font-medium">Instant AI Report</span>
            </div>
          </div>

          {/* Search Form */}
          <form className="mt-10 max-w-2xl" onSubmit={handleValidate} data-testid="landing-product-form">
            <div className="flex flex-col gap-3 sm:flex-row" data-testid="landing-search-wrap">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <Input
                  value={productInput}
                  onChange={(event) => {
                    setProductInput(event.target.value);
                    if (validationError) setValidationError("");
                  }}
                  placeholder="Enter product name or HS code (e.g., Coffee, 090111, Turmeric)"
                  required
                  disabled={isValidating}
                  className={`h-14 w-full pl-12 bg-white/10 border-white/20 text-white placeholder:text-slate-400 text-base focus:bg-white/15 focus:border-blue-500 disabled:opacity-50 ${validationError ? 'border-red-500 focus:border-red-500' : ''}`}
                  data-testid="landing-product-input"
                />
              </div>
              <Button 
                type="submit" 
                disabled={isValidating}
                className="h-14 px-8 bg-blue-600 hover:bg-blue-700 text-base font-semibold whitespace-nowrap disabled:opacity-50" 
                data-testid="landing-generate-button"
              >
                {isValidating ? (
                  <>
                    <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                    Validating...
                  </>
                ) : (
                  "Generate Report"
                )}
              </Button>
            </div>
            
            {/* Validation Error Display */}
            {validationError && (
              <div className="mt-4 p-4 bg-red-500/20 border border-red-500/50 rounded-lg flex items-start gap-3" data-testid="validation-error">
                <AlertCircle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-red-200 text-sm font-medium">Invalid Product</p>
                  <p className="text-red-300/80 text-sm mt-1">{validationError}</p>
                </div>
                <button 
                  type="button"
                  onClick={clearValidationError}
                  className="text-red-400 hover:text-red-300"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
            
            {!validationError && (
              <p className="mt-3 text-sm text-slate-400">
                Enter a product name (e.g., "Organic Honey") or HS code (e.g., "040900")
              </p>
            )}
            <p className="mt-4 text-sm text-slate-300">
              Looking for a company engagement plan instead of a product report?{" "}
              <Link to="/export-strategy" className="font-semibold text-[#5eb8ff] underline-offset-2 hover:underline" data-testid="landing-strategy-cta">
                Open the Export Strategy Proposal dashboard
              </Link>
              {" "}— sample: Panipat carpets &amp; rugs mill.
            </p>
          </form>

          {/* Product Confirmation Dialog */}
          {showConfirmation && validationResult?.is_valid && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" data-testid="confirmation-overlay">
              <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full mx-4 overflow-hidden animate-in fade-in zoom-in duration-200" data-testid="confirmation-dialog">
                {/* Header */}
                <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="h-6 w-6 text-white" />
                    <h3 className="text-lg font-semibold text-white">Product Identified</h3>
                  </div>
                  <button 
                    onClick={handleCancelConfirmation}
                    className="text-white/80 hover:text-white transition-colors"
                    data-testid="confirmation-close-button"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                
                {/* Content */}
                <div className="px-6 py-5 space-y-4">
                  <p className="text-slate-600 text-sm">Please confirm this is the product you want to analyze:</p>
                  
                  <div className="bg-slate-50 rounded-xl p-5 space-y-4 border border-slate-200">
                    {/* Product Name */}
                    <div className="flex items-start gap-3">
                      <div className="w-24 flex-shrink-0">
                        <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">Product</span>
                      </div>
                      <div>
                        <p className="text-lg font-bold text-slate-900" data-testid="confirmation-product-name">{validationResult.product_name}</p>
                      </div>
                    </div>
                    
                    {/* HS Code */}
                    <div className="flex items-start gap-3">
                      <div className="w-24 flex-shrink-0">
                        <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">HS Code</span>
                      </div>
                      <div>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-800 font-mono font-semibold text-sm" data-testid="confirmation-hs-code">
                          {validationResult.hs_code}
                        </span>
                      </div>
                    </div>
                    
                    {/* Description */}
                    <div className="flex items-start gap-3">
                      <div className="w-24 flex-shrink-0">
                        <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">Description</span>
                      </div>
                      <div>
                        <p className="text-sm text-slate-700 leading-relaxed" data-testid="confirmation-description">{validationResult.description}</p>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Footer */}
                <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3">
                  <Button 
                    variant="outline" 
                    onClick={handleCancelConfirmation}
                    className="px-6"
                    data-testid="confirmation-cancel-button"
                  >
                    Try Different Product
                  </Button>
                  <Button 
                    onClick={handleConfirmAndProceed}
                    className="px-6 bg-blue-600 hover:bg-blue-700"
                    data-testid="confirmation-proceed-button"
                  >
                    Confirm & Generate Report
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Value Proposition Section */}
      <section className="bg-slate-50 py-16" data-testid="landing-value-section">
        <div className="mx-auto max-w-7xl px-6 md:px-12">
          <h2 className="text-center font-['Outfit'] text-3xl font-bold text-slate-900 mb-12" data-testid="landing-value-title">
            Everything You Need to Export Successfully
          </h2>
          
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3" data-testid="landing-value-grid">
            <div className="rounded-xl bg-white border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow" data-testid="landing-value-card-1">
              <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center mb-4">
                <Globe className="h-6 w-6 text-blue-600" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900" data-testid="landing-value-card-1-title">Market Opportunity</h3>
              <p className="mt-2 text-slate-600" data-testid="landing-value-card-1-text">
                Discover where global demand is strongest and where your product can scale fastest.
              </p>
            </div>
            
            <div className="rounded-xl bg-white border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow" data-testid="landing-value-card-2">
              <div className="w-12 h-12 rounded-lg bg-orange-100 flex items-center justify-center mb-4">
                <BarChart3 className="h-6 w-6 text-orange-600" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900" data-testid="landing-value-card-2-title">Trade Intelligence</h3>
              <p className="mt-2 text-slate-600" data-testid="landing-value-card-2-text">
                Get importing countries, buyers, pricing signals, and trade trends in one report.
              </p>
            </div>
            
            <div className="rounded-xl bg-white border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow" data-testid="landing-value-card-3">
              <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center mb-4">
                <Zap className="h-6 w-6 text-green-600" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900" data-testid="landing-value-card-3-title">Go-To-Market Guidance</h3>
              <p className="mt-2 text-slate-600" data-testid="landing-value-card-3-text">
                Use compliance, risk, and strategy insights to make export decisions with confidence.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Export Strategy Proposal */}
      <section className="bg-white py-16" data-testid="landing-strategy-section">
        <div className="mx-auto max-w-7xl px-6 md:px-12">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 p-8 md:p-12">
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-2">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-blue-200">
                  <Map className="h-3.5 w-3.5" />
                  Company engagement dashboard
                </span>
                <h2 className="mt-4 text-3xl font-bold text-white">Export Strategy Proposal</h2>
                <p className="mt-3 text-slate-300 leading-relaxed">
                  A 90-day company plan — not another product report. Readiness score, Wave 1 markets, named buyers, compliance blockers, and 28 defined activities with owners and deliverables. Sample company: a carpet &amp; rugs mill in Panipat.
                </p>
                <Button asChild className="mt-6 h-12 bg-blue-600 px-6 hover:bg-blue-700">
                  <Link to="/export-strategy" data-testid="landing-strategy-open-button">Open sample dashboard</Link>
                </Button>
              </div>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm text-blue-50">
                {[
                  "Export readiness score 62/100",
                  "USA · UK · UAE Wave 1",
                  "1,840 qualified buyers",
                  "28 activities / 5 workstreams",
                  "Compliance blocker board",
                  "90-day operating calendar",
                ].map((item) => (
                  <li key={item} className="rounded-lg border border-white/10 bg-white/5 px-4 py-3">{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Form Section */}
      <section className="bg-gradient-to-br from-blue-50 via-white to-slate-50 py-16" data-testid="landing-contact-form-section">
        <div className="mx-auto max-w-3xl px-6 md:px-12">
          <div className="text-center mb-8">
            <h2 className="font-['Outfit'] text-3xl font-bold text-slate-900" data-testid="landing-contact-form-title">
              Talk to Our Export Advisory Team
            </h2>
            <p className="mt-2 text-slate-600">Get personalized guidance for your export journey</p>
          </div>
          
          <form className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 md:p-8" onSubmit={handleContactSubmit} data-testid="landing-contact-form">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2" data-testid="landing-contact-name-wrap">
                <label className="text-sm font-medium text-slate-700" data-testid="landing-contact-name-label">Name *</label>
                <Input value={contactForm.name} onChange={(event) => updateContactField("name", event.target.value)} required className="border-slate-300" data-testid="landing-contact-name-input" />
              </div>
              <div className="space-y-2" data-testid="landing-contact-email-wrap">
                <label className="text-sm font-medium text-slate-700" data-testid="landing-contact-email-label">Email *</label>
                <Input type="email" value={contactForm.email} onChange={(event) => updateContactField("email", event.target.value)} required className="border-slate-300" data-testid="landing-contact-email-input" />
              </div>
            </div>
            
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 mt-4">
              <div className="space-y-2" data-testid="landing-contact-phone-wrap">
                <label className="text-sm font-medium text-slate-700" data-testid="landing-contact-phone-label">Phone *</label>
                <Input value={contactForm.phone} onChange={(event) => updateContactField("phone", event.target.value)} required className="border-slate-300" data-testid="landing-contact-phone-input" />
              </div>
              <div className="space-y-2" data-testid="landing-contact-company-wrap">
                <label className="text-sm font-medium text-slate-700" data-testid="landing-contact-company-label">Company</label>
                <Input value={contactForm.company} onChange={(event) => updateContactField("company", event.target.value)} className="border-slate-300" data-testid="landing-contact-company-input" />
              </div>
            </div>
            
            <div className="space-y-2 mt-4" data-testid="landing-contact-products-wrap">
              <label className="text-sm font-medium text-slate-700" data-testid="landing-contact-products-label">Products you want to export *</label>
              <Input value={contactForm.products} onChange={(event) => updateContactField("products", event.target.value)} required className="border-slate-300" placeholder="e.g., Turmeric, Black Pepper, Rice" data-testid="landing-contact-products-input" />
            </div>
            
            <div className="space-y-2 mt-4" data-testid="landing-contact-message-wrap">
              <label className="text-sm font-medium text-slate-700" data-testid="landing-contact-message-label">Message (Optional)</label>
              <Textarea
                rows={3}
                value={contactForm.message}
                onChange={(event) => updateContactField("message", event.target.value)}
                placeholder="Share your target countries, quantity plans, or timelines."
                className="border-slate-300"
                data-testid="landing-contact-message-input"
              />
            </div>
            
            <div className="mt-6 flex justify-center" data-testid="landing-contact-submit-wrap">
              <Button type="submit" disabled={submittingContact} className="bg-blue-600 hover:bg-blue-700 px-10 py-3" data-testid="landing-contact-submit-button">
                {submittingContact ? "Submitting..." : "Submit Inquiry"}
              </Button>
            </div>
          </form>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-white" data-testid="landing-footer">
        <div className="mx-auto max-w-7xl px-6 py-12 md:px-12" data-testid="landing-footer-content">
          <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between" data-testid="landing-footer-main-row">
            <div data-testid="landing-footer-left">
              <img src="/altus-connect-logo.png" alt="Altus Connect" className="h-10 w-auto mb-4" />
              <p className="font-semibold text-lg" data-testid="landing-footer-company">Altus Edge LLP</p>
              <p className="mt-2 text-slate-400 whitespace-pre-line" data-testid="landing-footer-address">
                Plot 6, Tajpur Mod, Goyla Gaon
                {"\n"}Najafgarh, New Delhi 110071, INDIA
              </p>
            </div>

            <div className="md:text-right" data-testid="landing-footer-right">
              <p className="text-slate-400" data-testid="landing-footer-email">Email: info@altusconnect.com</p>
              <p className="mt-2 text-slate-400" data-testid="landing-footer-phone-us">Phone (US): +1 646 762 5015</p>
              <p className="mt-1 text-slate-400" data-testid="landing-footer-phone-in">Phone (India): +91 99583 77053</p>
            </div>
          </div>

          <div className="mt-8 pt-8 border-t border-slate-800 text-center text-sm text-slate-500" data-testid="landing-footer-tagline-line">
            Turning global trade data into actionable export opportunities for manufacturers and exporters.
          </div>
        </div>
      </footer>
    </div>
  );
}
