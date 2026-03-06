import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="trade-root" data-testid="landing-page">
      <main className="mx-auto grid min-h-screen max-w-7xl grid-cols-1 gap-8 px-6 py-10 md:grid-cols-12 md:px-12" data-testid="landing-grid">
        <section className="stagger-in md:col-span-7" data-testid="landing-hero-copy">
          <p className="text-xs uppercase tracking-[0.2em] text-primary" data-testid="landing-kicker">Export Intelligence Platform</p>
          <h1 className="mt-4 font-['Outfit'] text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl" data-testid="landing-headline">
            Turn any product name into a complete export strategy dashboard.
          </h1>
          <p className="mt-6 max-w-xl text-sm text-muted-foreground md:text-base" data-testid="landing-description">
            Recommended app format: a web dashboard. Enter one product name and receive AI-generated market demand,
            top destination countries, compliance requirements, pricing range, and risk analysis.
          </p>
          <div className="mt-8 flex flex-wrap gap-3" data-testid="landing-cta-wrap">
            <Button asChild className="rounded-md" data-testid="landing-get-started-button">
              <Link to="/auth" data-testid="landing-get-started-link">Get Started</Link>
            </Button>
            <Button asChild variant="outline" className="rounded-md" data-testid="landing-login-button">
              <Link to="/auth" data-testid="landing-login-link">Login</Link>
            </Button>
          </div>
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
              <p className="text-sm font-medium text-white" data-testid="landing-image-caption">Built for exporters, founders, and trade teams.</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
