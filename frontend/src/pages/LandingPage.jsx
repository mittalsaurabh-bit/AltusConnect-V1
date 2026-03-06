import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function LandingPage() {
  const [productName, setProductName] = useState("");
  const navigate = useNavigate();

  const handleStart = (event) => {
    event.preventDefault();
    const trimmed = productName.trim();
    if (!trimmed) {
      return;
    }
    navigate(`/dashboard?product=${encodeURIComponent(trimmed)}`);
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
        <section className="stagger-in space-y-6" data-testid="landing-hero-copy">
          <p className="text-xs uppercase tracking-[0.2em] text-primary" data-testid="landing-kicker">Export Intelligence Platform</p>
          <h1 className="mt-4 font-['Outfit'] text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl" data-testid="landing-headline">
            Generate a detailed global export opportunity report from just one product name.
          </h1>
          <p className="max-w-3xl text-sm text-muted-foreground md:text-base" data-testid="landing-description">
            Guest-first workflow: no login needed to generate the report. Login is optional and helps you save report
            history for future use.
          </p>

          <form className="glass-panel mt-8 w-full rounded-xl border border-border/70 p-5" onSubmit={handleStart} data-testid="landing-product-form">
            <Input
              value={productName}
              onChange={(event) => setProductName(event.target.value)}
              placeholder="Enter product name (e.g., Organic Honey, Black Pepper)"
              required
              className="h-12 w-full"
              data-testid="landing-product-input"
            />
            <Button type="submit" className="mt-3 h-12 w-full px-6" data-testid="landing-generate-button">
              Generate Detailed Report
            </Button>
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
      </main>
    </div>
  );
}
