import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";

export const AppSidebar = ({ user, onLogout }) => {
  const location = useLocation();

  const navItems = [
    { label: "Dashboard", href: "/dashboard", testId: "sidebar-dashboard-link" },
    { label: "Contact Profile", href: "/onboarding", testId: "sidebar-contact-link" },
  ];

  return (
    <aside className="glass-panel sticky top-4 flex h-[calc(100vh-2rem)] w-full flex-col gap-5 rounded-xl border border-border/80 p-5 md:max-w-[260px]" data-testid="app-sidebar">
      <div className="space-y-1" data-testid="sidebar-user-section">
        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground" data-testid="sidebar-label">ExportEdge</p>
        <p className="break-all font-['Outfit'] text-lg font-semibold" data-testid="sidebar-user-email">{user?.email}</p>
      </div>

      <nav className="space-y-2" data-testid="sidebar-navigation">
        {navItems.map((item) => (
          <Link
            key={item.href}
            to={item.href}
            data-testid={item.testId}
            className={`block rounded-md border px-3 py-2 text-sm transition-colors duration-200 ${
              location.pathname === item.href
                ? "border-primary bg-primary/10 text-primary"
                : "border-border/60 text-muted-foreground hover:border-primary/60 hover:text-foreground"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="mt-auto space-y-2" data-testid="sidebar-footer">
        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={onLogout}
          data-testid="sidebar-logout-button"
        >
          Logout
        </Button>
      </div>
    </aside>
  );
};
