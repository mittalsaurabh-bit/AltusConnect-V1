import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { useAuth } from "@/context/AuthContext";

export default function AuthPage() {
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState(searchParams.get("mode") === "register" ? "register" : "login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const incomingMode = searchParams.get("mode");
    if (incomingMode === "login" || incomingMode === "register") {
      setMode(incomingMode);
    }
  }, [searchParams]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);

    try {
      await (mode === "login" ? login(email, password) : register(email, password));
      toast.success(mode === "login" ? "Login successful" : "Account created successfully");
      navigate("/dashboard");
    } catch (error) {
      toast.error(error?.response?.data?.detail || "Unable to continue. Please check your details.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="trade-root flex min-h-screen items-center justify-center px-6 py-10" data-testid="auth-page">
      <div className="w-full max-w-md space-y-4" data-testid="auth-page-wrap">
        <Link to="/" className="inline-block" data-testid="auth-logo-home-link">
          <img src="/altus-connect-logo.png" alt="Altus Connect logo" className="h-10 w-auto" data-testid="auth-logo-image" />
        </Link>

        <Card className="glass-panel w-full max-w-md border-border/80" data-testid="auth-card">
        <CardHeader className="space-y-4">
          <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground" data-testid="auth-kicker">Secure Access</p>
          <CardTitle className="font-['Outfit'] text-3xl" data-testid="auth-title">{mode === "login" ? "Login" : "Create account"}</CardTitle>
          <div className="grid grid-cols-2 gap-2" data-testid="auth-mode-toggle-wrap">
            <Button
              type="button"
              variant={mode === "login" ? "default" : "outline"}
              onClick={() => setMode("login")}
              data-testid="auth-login-mode-button"
            >
              Login
            </Button>
            <Button
              type="button"
              variant={mode === "register" ? "default" : "outline"}
              onClick={() => setMode("register")}
              data-testid="auth-register-mode-button"
            >
              Register
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4" data-testid="auth-form">
            <div className="space-y-2" data-testid="auth-email-field-wrap">
              <Label htmlFor="auth-email" data-testid="auth-email-label">Email</Label>
              <Input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                data-testid="auth-email-input"
              />
            </div>
            <div className="space-y-2" data-testid="auth-password-field-wrap">
              <Label htmlFor="auth-password" data-testid="auth-password-label">Password</Label>
              <Input
                id="auth-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                data-testid="auth-password-input"
              />
            </div>
            <Button type="submit" className="w-full" disabled={submitting} data-testid="auth-submit-button">
              {submitting ? "Please wait..." : mode === "login" ? "Login" : "Create Account"}
            </Button>
          </form>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
