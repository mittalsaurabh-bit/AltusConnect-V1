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
          <p className="font-['Outfit'] text-lg font-semibold" data-testid="landing-brand-text">ALTUS CONNECT</p>
        </div>
        <Button asChild variant="outline" data-testid="landing-top-login-button">
          <Link to="/auth" data-testid="landing-top-login-link">Login</Link>
        </Button>
      </header>

      <main className="mx-auto grid min-h-screen max-w-7xl grid-cols-1 gap-8 px-6 py-10 md:grid-cols-12 md:px-12" data-testid="landing-grid">
        <section className="stagger-in md:col-span-7" data-testid="landing-hero-copy">
          <p className="text-xs uppercase tracking-[0.2em] text-primary" data-testid="landing-kicker">Export Intelligence Platform</p>
          <h1 className="mt-4 font-['Outfit'] text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl" data-testid="landing-headline">
            Generate a detailed global export opportunity report from just one product name.
          </h1>
          <p className="mt-6 max-w-xl text-sm text-muted-foreground md:text-base" data-testid="landing-description">
            Guest-first workflow: no login needed to generate the report. Login is optional and helps you save report
            history for future use.
          </p>

          <form className="mt-8 flex flex-col gap-3 md:flex-row" onSubmit={handleStart} data-testid="landing-product-form">
            <Input
              value={productName}
              onChange={(event) => setProductName(event.target.value)}
              placeholder="Enter product name (e.g., Organic Honey, Black Pepper)"
              required
              className="h-12"
              data-testid="landing-product-input"
            />
            <Button type="submit" className="h-12 px-6" data-testid="landing-generate-button">
              Generate Detailed Report
            </Button>
          </form>
        </section>

        <section className="stagger-in md:col-span-5" style={{ animationDelay: "120ms" }} data-testid="landing-hero-visual">
          <div className="glass-panel relative overflow-hidden rounded-xl border border-border/70" data-testid="landing-image-container">
            <img
              src="https://images.unsplash.com/photo-1769144256207-bc4bb75b29db?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzNDR8MHwxfHNlYXJjaHwxfHxnbG9iYWwlMjBsb2dpc3RpY3MlMjBjb250YWluZXIlMjBzaGlwJTIwYWVyaWFsfGVufDB8fHx8MTc3MjgwODgxNXww&ixlib=rb-4.1.0&q=85"
              alt="Global logistics container ship"
              className="h-[420px] w-full object-cover object-center"
              data-testid="landing-hero-image"
            />
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4" data-testid="landing-image-caption-wrap">
              <p className="text-sm font-medium text-white" data-testid="landing-image-caption">Built for exporters, manufacturers, and trade teams.</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
