import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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
    <div className="trade-root" data-testid="landing-page">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 pt-6 md:px-12" data-testid="landing-top-bar">
        <div className="flex items-center gap-3" data-testid="landing-logo-wrap">
          <img src="/altus-connect-logo.png" alt="Altus Connect logo" className="h-10 w-auto rounded-md" data-testid="landing-logo-image" />
        </div>

        <div className="flex items-center gap-2" data-testid="landing-auth-buttons-wrap">
          <Button asChild variant="outline" data-testid="landing-top-login-button">
            <Link to="/auth?mode=login" data-testid="landing-top-login-link">Login</Link>
          </Button>
          <Button asChild data-testid="landing-top-register-button">
            <Link to="/auth?mode=register" data-testid="landing-top-register-link">Register</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto min-h-screen w-full max-w-7xl space-y-8 px-6 py-10 md:px-12" data-testid="landing-main">
        <section className="stagger-in space-y-5" data-testid="landing-hero-copy">
          <p className="text-xs uppercase tracking-[0.2em] text-primary" data-testid="landing-kicker">Export Intelligence Platform</p>
          <h1 className="mt-4 font-['Outfit'] text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl" data-testid="landing-headline">
            Generate global export opportunities instantly
          </h1>
          <p className="max-w-3xl text-sm text-muted-foreground md:text-base" data-testid="landing-description">
            Get product-specific market, importing countries, pricing, compliance, buyers information and outreach strategy in minutes.
          </p>

          <form className="glass-panel mt-6 w-full rounded-xl border border-border/70 p-4" onSubmit={handleStart} data-testid="landing-product-form">
            <div data-testid="landing-product-left-panel">
              <p className="mb-2 text-sm font-medium" data-testid="landing-product-input-label">Enter Your Product Name</p>
              <Input
                value={productName}
                onChange={(event) => setProductName(event.target.value)}
                placeholder="Enter product name (e.g., Organic Honey, Black Pepper)"
                required
                className="h-14 w-full border-primary/50 text-base font-medium md:text-lg"
                data-testid="landing-product-input"
              />
              <div className="mt-2 flex justify-center" data-testid="landing-generate-button-wrap">
                <Button type="submit" className="h-12 w-full px-6 md:w-2/3" data-testid="landing-generate-button">
                  Show me Export Opportunities
                </Button>
              </div>
            </div>
          </form>
        </section>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-3" data-testid="landing-value-grid">
          <div className="glass-panel rounded-xl border border-border/70 p-4" data-testid="landing-value-card-1">
            <p className="text-sm font-semibold" data-testid="landing-value-card-1-title">Market Opportunity</p>
            <p className="mt-2 text-sm text-muted-foreground" data-testid="landing-value-card-1-text">
              Discover where global demand is strongest and where your product can scale fastest.
            </p>
          </div>
          <div className="glass-panel rounded-xl border border-border/70 p-4" data-testid="landing-value-card-2">
            <p className="text-sm font-semibold" data-testid="landing-value-card-2-title">Trade Intelligence</p>
            <p className="mt-2 text-sm text-muted-foreground" data-testid="landing-value-card-2-text">
              Get importing countries, buyers, pricing signals, and trade trends in one report.
            </p>
          </div>
          <div className="glass-panel rounded-xl border border-border/70 p-4" data-testid="landing-value-card-3">
            <p className="text-sm font-semibold" data-testid="landing-value-card-3-title">Go-To-Market Guidance</p>
            <p className="mt-2 text-sm text-muted-foreground" data-testid="landing-value-card-3-text">
              Use compliance, risk, and strategy insights to make export decisions with confidence.
            </p>
          </div>
        </section>

        <section className="glass-panel rounded-xl border border-border/70 p-5" data-testid="landing-contact-form-section">
          <h2 className="font-['Outfit'] text-2xl" data-testid="landing-contact-form-title">Talk to our export advisory team</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2" data-testid="landing-contact-grid">
            <form className="grid grid-cols-1 gap-3" onSubmit={handleContactSubmit} data-testid="landing-contact-form">
              <div className="space-y-1" data-testid="landing-contact-name-wrap">
                <p className="text-sm" data-testid="landing-contact-name-label">Name *</p>
                <Input value={contactForm.name} onChange={(event) => updateContactField("name", event.target.value)} required data-testid="landing-contact-name-input" />
              </div>
              <div className="space-y-1" data-testid="landing-contact-company-wrap">
                <p className="text-sm" data-testid="landing-contact-company-label">Company</p>
                <Input value={contactForm.company} onChange={(event) => updateContactField("company", event.target.value)} data-testid="landing-contact-company-input" />
              </div>
              <div className="space-y-1" data-testid="landing-contact-email-wrap">
                <p className="text-sm" data-testid="landing-contact-email-label">Email *</p>
                <Input type="email" value={contactForm.email} onChange={(event) => updateContactField("email", event.target.value)} required data-testid="landing-contact-email-input" />
              </div>
              <div className="space-y-1" data-testid="landing-contact-phone-wrap">
                <p className="text-sm" data-testid="landing-contact-phone-label">Phone Number *</p>
                <Input value={contactForm.phone} onChange={(event) => updateContactField("phone", event.target.value)} required data-testid="landing-contact-phone-input" />
              </div>
              <div className="space-y-1" data-testid="landing-contact-products-wrap">
                <p className="text-sm" data-testid="landing-contact-products-label">Products you want to export *</p>
                <Input value={contactForm.products} onChange={(event) => updateContactField("products", event.target.value)} required data-testid="landing-contact-products-input" />
              </div>
              <div className="space-y-1" data-testid="landing-contact-message-wrap">
                <p className="text-sm" data-testid="landing-contact-message-label">Message</p>
                <Textarea
                  rows={4}
                  value={contactForm.message}
                  onChange={(event) => updateContactField("message", event.target.value)}
                  placeholder="Share your target countries, quantity plans, or timelines."
                  data-testid="landing-contact-message-input"
                />
              </div>
              <div data-testid="landing-contact-submit-wrap">
                <Button type="submit" disabled={submittingContact} className="w-full md:w-1/2" data-testid="landing-contact-submit-button">
                  {submittingContact ? "Submitting..." : "Submit Inquiry"}
                </Button>
              </div>
            </form>

            <div className="overflow-hidden rounded-lg border border-border/70" data-testid="landing-contact-photo-wrap">
              <img
                src="https://images.unsplash.com/photo-1570106413982-7f2897b8d0c5?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NTJ8MHwxfHNlYXJjaHwyfHxnbG9iYWwlMjB0cmFkZSUyMHJvdXRlcyUyMG1hcCUyMGxvZ2lzdGljc3xlbnwwfHx8fDE3NzI4MjU0NDd8MA&ixlib=rb-4.1.0&q=85"
                alt="Global map with trade connections"
                className="h-full min-h-[360px] w-full object-cover object-center"
                data-testid="landing-contact-photo"
              />
            </div>
          </div>
        </section>
      </main>

      <footer className="mt-8 border-t border-border/70 bg-background/70" data-testid="landing-footer">
        <div className="mx-auto w-full max-w-7xl px-6 py-6 text-sm md:px-12" data-testid="landing-footer-content">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between" data-testid="landing-footer-main-row">
            <div data-testid="landing-footer-left">
              <p className="font-semibold" data-testid="landing-footer-company">Altus Edge LLP</p>
              <p className="mt-2 whitespace-pre-line text-muted-foreground" data-testid="landing-footer-address">
                Plot 6, Tajpur Mod, Goyla Gaon
                {"\n"}Najafgarh, New Delhi 110071, INDIA
              </p>
            </div>

            <div className="md:text-right" data-testid="landing-footer-right">
              <p data-testid="landing-footer-email">Email: info@altusconnect.com</p>
              <p className="mt-1" data-testid="landing-footer-phone-us">Phone (US): +1 646 762 5015</p>
              <p className="mt-1" data-testid="landing-footer-phone-in">Phone (India): +91 99583 77053</p>
            </div>
          </div>

          <div className="mt-4 border-t border-border/70 pt-3 text-center text-xs text-muted-foreground" data-testid="landing-footer-tagline-line">
            Enabling exporters with data-backed opportunity mapping and market access strategy.
          </div>
        </div>
      </footer>
    </div>
  );
}
