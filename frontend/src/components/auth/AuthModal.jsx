import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { useAuth } from "@/context/AuthContext";

export const AuthModal = ({ open, onOpenChange, onSuccess }) => {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { login, register } = useAuth();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);

    try {
      if (mode === "login") {
        await login(email, password);
        toast.success("Logged in successfully. New reports will now be saved.");
      } else {
        await register(email, password);
        toast.success("Account created. New reports will now be saved.");
      }
      onOpenChange(false);
      onSuccess?.();
      setEmail("");
      setPassword("");
    } catch (error) {
      toast.error(error?.response?.data?.detail || "Unable to authenticate");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-panel border-border/80" data-testid="auth-modal-content">
        <DialogHeader>
          <DialogTitle className="font-['Outfit'] text-2xl" data-testid="auth-modal-title">
            {mode === "login" ? "Login to Save Reports" : "Create Account"}
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-2" data-testid="auth-modal-mode-wrap">
          <Button
            type="button"
            variant={mode === "login" ? "default" : "outline"}
            onClick={() => setMode("login")}
            data-testid="auth-modal-login-button"
          >
            Login
          </Button>
          <Button
            type="button"
            variant={mode === "register" ? "default" : "outline"}
            onClick={() => setMode("register")}
            data-testid="auth-modal-register-button"
          >
            Register
          </Button>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit} data-testid="auth-modal-form">
          <div className="space-y-2" data-testid="auth-modal-email-wrap">
            <Label htmlFor="auth-modal-email" data-testid="auth-modal-email-label">Email</Label>
            <Input
              id="auth-modal-email"
              type="email"
              value={email}
              required
              onChange={(event) => setEmail(event.target.value)}
              data-testid="auth-modal-email-input"
            />
          </div>
          <div className="space-y-2" data-testid="auth-modal-password-wrap">
            <Label htmlFor="auth-modal-password" data-testid="auth-modal-password-label">Password</Label>
            <Input
              id="auth-modal-password"
              type="password"
              value={password}
              minLength={8}
              required
              onChange={(event) => setPassword(event.target.value)}
              data-testid="auth-modal-password-input"
            />
          </div>
          <Button type="submit" disabled={submitting} className="w-full" data-testid="auth-modal-submit-button">
            {submitting ? "Please wait..." : mode === "login" ? "Login" : "Create Account"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};
