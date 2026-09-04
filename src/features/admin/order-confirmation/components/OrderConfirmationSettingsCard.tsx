"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

export function OrderConfirmationSettingsCard() {
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [language, setLanguage] = useState<"bn" | "en">("bn");

  useEffect(() => {
    fetch("/api/admin/order-confirmation-settings")
      .then((response) => response.json())
      .then((json) => {
        if (json.success) {
          setEnabled(Boolean(json.data.enabled));
          setLanguage(json.data.success_page_language === "en" ? "en" : "bn");
        }
      })
      .catch(() => toast.error("Could not load order confirmation settings"))
      .finally(() => setLoading(false));
  }, []);

  async function update(next: boolean) {
    const previous = enabled;
    setEnabled(next);
    setSaving(true);
    try {
      const response = await fetch("/api/admin/order-confirmation-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: next }),
      });
      const json = await response.json();
      if (!response.ok || !json.success)
        throw new Error(json.message || "Update failed");
      toast.success(
        next
          ? "Customer OTP confirmation enabled"
          : "Customer OTP confirmation disabled",
      );
    } catch (error) {
      setEnabled(previous);
      toast.error(
        error instanceof Error ? error.message : "Could not update setting",
      );
    } finally {
      setSaving(false);
    }
  }

  async function updateLanguage(next: "bn" | "en") {
    const previous = language;
    setLanguage(next);
    setSaving(true);
    try {
      const response = await fetch("/api/admin/order-confirmation-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled, success_page_language: next }),
      });
      const json = await response.json();
      if (!response.ok || !json.success)
        throw new Error(json.message || "Update failed");
      toast.success(
        next === "bn"
          ? "Order success page language set to Bangla"
          : "Order success page language set to English",
      );
    } catch (error) {
      setLanguage(previous);
      toast.error(
        error instanceof Error ? error.message : "Could not update language",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5" />
          Customer Order Confirmation
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center justify-between gap-6">
          <div>
            <Label htmlFor="customer-order-confirmation">
              Allow confirmation by OTP
            </Label>
            <p className="mt-1 text-sm text-muted-foreground">
              Customers can instantly confirm eligible pending orders using the
              order mobile number.
            </p>
          </div>
          {loading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <Switch
              id="customer-order-confirmation"
              checked={enabled}
              disabled={saving}
              onCheckedChange={update}
            />
          )}
        </div>
        <div className="flex flex-col justify-between gap-3 border-t pt-5 sm:flex-row sm:items-center">
          <div>
            <Label>Order Success Page Language</Label>
            <p className="mt-1 text-sm text-muted-foreground">
              Choose the language customers see after placing an order.
            </p>
          </div>
          <Select
            value={language}
            disabled={loading || saving}
            onValueChange={(value) => void updateLanguage(value as "bn" | "en")}
          >
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="bn">বাংলা</SelectItem>
              <SelectItem value="en">English</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  );
}
