"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Save, RotateCcw, AlertTriangle, Tag } from "lucide-react";

import { toast } from "sonner";
import { useSiteConfig } from "../hooks/use-site-settings-config";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "../../permission/lib/constants";
import { SiteSettingsFormData } from "../types/SiteSettings";

export default function SiteConfigForm() {
  const { config, loading, saving, error, saveConfig, resetConfig } =
    useSiteConfig();

  const form = useForm<SiteSettingsFormData>({
    defaultValues: {
      googleTagManager: { enabled: false, containerId: "" },
    },
  });

  // Update form when config is loaded
  useEffect(() => {
    if (config) {
      form.reset({
        googleTagManager: {
          enabled: config.googleTagManager?.enabled || false,
          containerId: config.googleTagManager?.containerId || "",
        },
      });
    }
  }, [config, form]);

  const onSubmit = async (data: SiteSettingsFormData) => {
    console.log("Submitting data:", data);
    const result = await saveConfig(data);

    if (result.success) {
      toast.success(result.message || "Configuration saved successfully");
    } else {
      toast.error(result.error || "Failed to save configuration");
    }
  };

  const handleReset = async () => {
    const result = await resetConfig();

    if (result.success) {
      toast.success(result.message || "Configuration reset successfully");
    } else {
      toast.error(result.error || "Failed to reset configuration");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading configuration...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Site Configuration</h1>
          <p className="text-muted-foreground">
            Manage your Google Tag Manager integration for tracking and
            analytics.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={handleReset}
            disabled={saving}
            className="text-destructive hover:text-destructive"
          >
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset All
          </Button>

          <StrictUserPermissionsWrapper
            permission={PERMISSIONS.SETTINGS.INVOICE}
          >
            <Button
              onClick={form.handleSubmit(onSubmit)}
              disabled={saving}
              className="min-w-32"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </StrictUserPermissionsWrapper>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={form.handleSubmit(onSubmit)}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Tag className="h-5 w-5" />
              Google Tag Manager
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between p-4 rounded-lg border bg-muted/50">
              <div className="space-y-0.5">
                <Label className="text-base font-semibold">
                  Enable Google Tag Manager
                </Label>
                <p className="text-sm text-muted-foreground">
                  Activate Google Tag Manager integration for your site
                </p>
              </div>
              <Switch
                checked={form.watch("googleTagManager.enabled")}
                onCheckedChange={(checked) =>
                  form.setValue("googleTagManager.enabled", checked)
                }
              />
            </div>

            {form.watch("googleTagManager.enabled") && (
              <div className="space-y-2 animate-in fade-in-50 duration-300">
                <Label
                  htmlFor="gtm-container-id"
                  className="text-sm font-medium"
                >
                  Container ID
                </Label>
                <Input
                  id="gtm-container-id"
                  placeholder="GTM-XXXXXXX"
                  {...form.register("googleTagManager.containerId")}
                  className="font-mono"
                />
                <p className="text-xs text-muted-foreground">
                  Enter your Google Tag Manager Container ID (usually starts
                  with GTM-)
                </p>
              </div>
            )}

            <div className="rounded-lg border p-4 bg-blue-50 dark:bg-blue-950/20">
              <h4 className="text-sm font-semibold text-blue-900 dark:text-blue-100 mb-2">
                How to find your Container ID:
              </h4>
              <ol className="text-sm text-blue-800 dark:text-blue-200 space-y-1 list-decimal list-inside">
                <li>Go to your Google Tag Manager account</li>
                <li>Select your container</li>
                <li>Find the Container ID at the top (format: GTM-XXXXXXX)</li>
                <li>Copy and paste it into the field above</li>
              </ol>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
