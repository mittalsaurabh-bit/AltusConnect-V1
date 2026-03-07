import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Globe, BarChart3, Zap, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/sonner";
import { api } from "@/lib/api";

export default function LandingPage() {
  const [productName, setProductName] = useState("");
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

  const handleStart = (event) => {
    event.preventDefault();
    const trimmed = productName.trim();
    if (!trimmed) {
      return;
    }
    navigate(`/dashboard?product=${encodeURIComponent(trimmed)}`);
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
          <form className="mt-10 max-w-2xl" onSubmit={handleStart} data-testid="landing-product-form">
            <div className="flex flex-col gap-3 sm:flex-row" data-testid="landing-search-wrap">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <Input
                  value={productName}
                  onChange={(event) => setProductName(event.target.value)}
                  placeholder="Enter your product (e.g., Organic Honey, Black Pepper, Carbon Black)"
                  required
                  className="h-14 w-full pl-12 bg-white/10 border-white/20 text-white placeholder:text-slate-400 text-base focus:bg-white/15 focus:border-blue-500"
                  data-testid="landing-product-input"
                />
              </div>
              <Button type="submit" className="h-14 px-8 bg-blue-600 hover:bg-blue-700 text-base font-semibold whitespace-nowrap" data-testid="landing-generate-button">
                Generate Report
              </Button>
            </div>
          </form>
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

      {/* Contact Form Section */}
      <section className="bg-white py-16" data-testid="landing-contact-form-section">
        <div className="mx-auto max-w-7xl px-6 md:px-12">
          <h2 className="font-['Outfit'] text-3xl font-bold text-slate-900 mb-8" data-testid="landing-contact-form-title">
            Talk to our export advisory team
          </h2>
          
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2" data-testid="landing-contact-grid">
            <form className="grid grid-cols-1 gap-4" onSubmit={handleContactSubmit} data-testid="landing-contact-form">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2" data-testid="landing-contact-name-wrap">
                  <label className="text-sm font-medium text-slate-700" data-testid="landing-contact-name-label">Name *</label>
                  <Input value={contactForm.name} onChange={(event) => updateContactField("name", event.target.value)} required className="border-slate-300" data-testid="landing-contact-name-input" />
                </div>
                <div className="space-y-2" data-testid="landing-contact-company-wrap">
                  <label className="text-sm font-medium text-slate-700" data-testid="landing-contact-company-label">Company</label>
                  <Input value={contactForm.company} onChange={(event) => updateContactField("company", event.target.value)} className="border-slate-300" data-testid="landing-contact-company-input" />
                </div>
              </div>
              
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2" data-testid="landing-contact-email-wrap">
                  <label className="text-sm font-medium text-slate-700" data-testid="landing-contact-email-label">Email *</label>
                  <Input type="email" value={contactForm.email} onChange={(event) => updateContactField("email", event.target.value)} required className="border-slate-300" data-testid="landing-contact-email-input" />
                </div>
                <div className="space-y-2" data-testid="landing-contact-phone-wrap">
                  <label className="text-sm font-medium text-slate-700" data-testid="landing-contact-phone-label">Phone Number *</label>
                  <Input value={contactForm.phone} onChange={(event) => updateContactField("phone", event.target.value)} required className="border-slate-300" data-testid="landing-contact-phone-input" />
                </div>
              </div>
              
              <div className="space-y-2" data-testid="landing-contact-products-wrap">
                <label className="text-sm font-medium text-slate-700" data-testid="landing-contact-products-label">Products you want to export *</label>
                <Input value={contactForm.products} onChange={(event) => updateContactField("products", event.target.value)} required className="border-slate-300" data-testid="landing-contact-products-input" />
              </div>
              
              <div className="space-y-2" data-testid="landing-contact-message-wrap">
                <label className="text-sm font-medium text-slate-700" data-testid="landing-contact-message-label">Message</label>
                <Textarea
                  rows={4}
                  value={contactForm.message}
                  onChange={(event) => updateContactField("message", event.target.value)}
                  placeholder="Share your target countries, quantity plans, or timelines."
                  className="border-slate-300"
                  data-testid="landing-contact-message-input"
                />
              </div>
              
              <div data-testid="landing-contact-submit-wrap">
                <Button type="submit" disabled={submittingContact} className="bg-blue-600 hover:bg-blue-700 px-8" data-testid="landing-contact-submit-button">
                  {submittingContact ? "Submitting..." : "Submit Inquiry"}
                </Button>
              </div>
            </form>

            <div className="overflow-hidden rounded-xl border border-slate-200 shadow-sm" data-testid="landing-contact-photo-wrap">
              <img
                src="/contact-trade-map.jpg"
                alt="Global map with trade connections"
                className="h-full min-h-[400px] w-full object-cover object-center"
                data-testid="landing-contact-photo"
              />
            </div>
          </div>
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
