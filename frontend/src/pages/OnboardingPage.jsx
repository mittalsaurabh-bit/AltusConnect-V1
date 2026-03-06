import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { useAuth } from "@/context/AuthContext";

export default function OnboardingPage() {
  const { user, saveContact } = useAuth();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: user?.contact_details?.name || "",
    designation: user?.contact_details?.designation || "",
    email: user?.contact_details?.email || user?.email || "",
    phone: user?.contact_details?.phone || "",
    company_name: user?.contact_details?.company_name || "",
    website: user?.contact_details?.website || "",
  });

  const updateField = (key, value) => setForm((previous) => ({ ...previous, [key]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);

    try {
      await saveContact(form);
      toast.success("Contact profile saved");
      navigate("/dashboard");
    } catch (error) {
      toast.error(error?.response?.data?.detail || "Unable to save contact details");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="trade-root min-h-screen px-6 py-10" data-testid="onboarding-page">
      <div className="mx-auto max-w-4xl" data-testid="onboarding-container">
        <Card className="glass-panel border-border/80" data-testid="onboarding-card">
          <CardHeader>
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground" data-testid="onboarding-kicker">Contact Profile</p>
            <CardTitle className="font-['Outfit'] text-3xl" data-testid="onboarding-title">Add your business contact details</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="grid grid-cols-1 gap-4 md:grid-cols-2" onSubmit={handleSubmit} data-testid="onboarding-form">
              <div className="space-y-2" data-testid="onboarding-name-wrap">
                <Label htmlFor="name" data-testid="onboarding-name-label">Name</Label>
                <Input id="name" value={form.name} onChange={(e) => updateField("name", e.target.value)} required data-testid="onboarding-name-input" />
              </div>
              <div className="space-y-2" data-testid="onboarding-designation-wrap">
                <Label htmlFor="designation" data-testid="onboarding-designation-label">Designation</Label>
                <Input id="designation" value={form.designation} onChange={(e) => updateField("designation", e.target.value)} required data-testid="onboarding-designation-input" />
              </div>
              <div className="space-y-2" data-testid="onboarding-email-wrap">
                <Label htmlFor="contact-email" data-testid="onboarding-email-label">Contact Email</Label>
                <Input id="contact-email" type="email" value={form.email} onChange={(e) => updateField("email", e.target.value)} required data-testid="onboarding-email-input" />
              </div>
              <div className="space-y-2" data-testid="onboarding-phone-wrap">
                <Label htmlFor="phone" data-testid="onboarding-phone-label">Phone</Label>
                <Input id="phone" value={form.phone} onChange={(e) => updateField("phone", e.target.value)} required data-testid="onboarding-phone-input" />
              </div>
              <div className="space-y-2" data-testid="onboarding-company-wrap">
                <Label htmlFor="company" data-testid="onboarding-company-label">Company Name</Label>
                <Input id="company" value={form.company_name} onChange={(e) => updateField("company_name", e.target.value)} required data-testid="onboarding-company-input" />
              </div>
              <div className="space-y-2" data-testid="onboarding-website-wrap">
                <Label htmlFor="website" data-testid="onboarding-website-label">Website</Label>
                <Input id="website" value={form.website} onChange={(e) => updateField("website", e.target.value)} required data-testid="onboarding-website-input" />
              </div>
              <div className="md:col-span-2" data-testid="onboarding-submit-wrap">
                <Button type="submit" className="w-full" disabled={saving} data-testid="onboarding-submit-button">
                  {saving ? "Saving details..." : "Save and Continue"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
