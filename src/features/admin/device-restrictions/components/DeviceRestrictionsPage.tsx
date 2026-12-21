"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Monitor, Smartphone, Tablet } from "lucide-react";
import { toast } from "sonner";

type DeviceState = { mobile: boolean; tablet: boolean };

export default function DeviceRestrictionsPage() {
  const [saved, setSaved] = useState<DeviceState>({ mobile: true, tablet: true });
  const [draft, setDraft] = useState<DeviceState>({ mobile: true, tablet: true });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("/api/admin/system-settings/device-restrictions");
        const json = await res.json();
        if (json.success) {
          const state = { mobile: json.data.mobile, tablet: json.data.tablet };
          setSaved(state);
          setDraft(state);
        } else {
          toast.error(json.error?.message || json.message || "Failed to load device settings");
        }
      } catch (error) {
        console.error("Failed to load device settings:", error);
        toast.error("Failed to load device settings");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const dirty = draft.mobile !== saved.mobile || draft.tablet !== saved.tablet;

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/system-settings/device-restrictions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const json = await res.json();
      if (json.success) {
        const state = { mobile: json.data.mobile, tablet: json.data.tablet };
        setSaved(state);
        setDraft(state);
        toast.success("Device settings saved");
      } else {
        toast.error(
          typeof json.error === "string" ? json.error : json.error?.message || json.message || "Failed to save",
        );
      }
    } catch (error) {
      console.error("Failed to save device settings:", error);
      toast.error("Failed to save device settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading device settings...</span>
      </div>
    );
  }

  const rows = [
    {
      key: "mobile" as const,
      title: "Mobile phones",
      description: "Block admin login from phones, including phones in Desktop-site mode.",
      icon: Smartphone,
    },
    {
      key: "tablet" as const,
      title: "Tablets",
      description: "Block admin login from tablets, including iPad in Desktop-site mode.",
      icon: Tablet,
    },
  ];

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-semibold">Device Settings</h1>
        <p className="text-sm text-muted-foreground">
          Choose which devices may log in to the admin panel.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Monitor className="h-5 w-5" />
            Desktop &amp; Laptop
          </CardTitle>
          <CardDescription>Always allowed. This cannot be turned off.</CardDescription>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Blocked devices</CardTitle>
          <CardDescription>
            When a switch is on, that device type cannot log in. Admins on a blocked device see a message
            telling them to use a computer.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {rows.map(({ key, title, description, icon: Icon }) => (
            <div
              key={key}
              className="flex items-center justify-between gap-4 rounded-lg border p-4"
            >
              <div className="flex items-start gap-3">
                <Icon className="h-5 w-5 mt-0.5 text-muted-foreground" />
                <div>
                  <Label htmlFor={`device-${key}`} className="text-base font-medium">
                    {title}
                  </Label>
                  <p className="text-sm text-muted-foreground">{description}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">
                  {draft[key] ? "Blocked" : "Allowed"}
                </span>
                <Switch
                  id={`device-${key}`}
                  checked={draft[key]}
                  onCheckedChange={(checked) => setDraft((prev) => ({ ...prev, [key]: checked }))}
                  disabled={saving}
                />
              </div>
            </div>
          ))}

          <Alert>
            <AlertDescription>
              Changes apply to the next login attempt. Existing sessions are not logged out.
            </AlertDescription>
          </Alert>

          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setDraft(saved)}
              disabled={!dirty || saving}
            >
              Reset
            </Button>
            <Button onClick={handleSave} disabled={!dirty || saving}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Save
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
