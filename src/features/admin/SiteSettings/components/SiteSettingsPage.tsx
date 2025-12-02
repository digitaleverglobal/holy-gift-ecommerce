"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Loader2,
  Save,
  RotateCcw,
  Code,
  Globe,
  Facebook,
  Chrome,
  Zap,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";

import { toast } from "sonner";
import { useSiteConfig } from "../hooks/use-site-settings-config";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "../../permission/lib/constants";
import { SiteSettingsFormData } from "../types/SiteSettings";

export default function SiteConfigForm() {
  const { config, loading, saving, error, saveConfig, resetConfig } =
    useSiteConfig();
  const [activeTab, setActiveTab] = useState("scripts");

  const form = useForm<SiteSettingsFormData>({
    defaultValues: {
      headerCode: "",
      footerCode: "",
      customCSS: "",
      customJS: "",
      googleAnalytics: { enabled: false, trackingId: "" },
      googleTagManager: { enabled: false, containerId: "" },
      facebookPixel: { enabled: false, pixelId: "" },
      tiktokPixel: { enabled: false, pixelId: "" },
      seo: {
        metaTitle: "",
        metaDescription: "",
        keywords: "",
        ogImage: "",
      },
    },
  });

  // Update form when config is loaded
  useEffect(() => {
    if (config) {
      form.reset({
        headerCode: config.headerCode || "",
        footerCode: config.footerCode || "",
        customCSS: config.customCSS || "",
        customJS: config.customJS || "",
        googleAnalytics: {
          enabled: config.googleAnalytics?.enabled || false,
          trackingId: config.googleAnalytics?.trackingId || "",
        },
        googleTagManager: {
          enabled: config.googleTagManager?.enabled || false,
          containerId: config.googleTagManager?.containerId || "",
        },
        facebookPixel: {
          enabled: config.facebookPixel?.enabled || false,
          pixelId: config.facebookPixel?.pixelId || "",
        },
        tiktokPixel: {
          enabled: config.tiktokPixel?.enabled || false,
          pixelId: config.tiktokPixel?.pixelId || "",
        },
        seo: {
          metaTitle: config.seo?.metaTitle || "",
          metaDescription: config.seo?.metaDescription || "",
          keywords: config.seo?.keywords || "",
          ogImage: config.seo?.ogImage || "",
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
    // if (
    //   confirm(
    //     "Are you sure you want to reset all configurations? This action cannot be undone."
    //   )
    // ) {
    //   const result = await resetConfig();

    //   if (result.success) {
    //     toast.success(result.message || "Configuration reset successfully");
    //   } else {
    //     toast.error(result.error || "Failed to reset configuration");
    //   }
    // }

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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Site Configuration</h1>
          <p className="text-muted-foreground ">
            Manage your site's global settings, tracking codes, and SEO
            configuration.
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
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="space-y-6"
        >
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-3 lg:grid-cols-3">
            <TabsTrigger
              value="scripts"
              className="flex items-center gap-2 cursor-pointer"
            >
              <Code className="h-4 w-4" />
              Scripts & Code
            </TabsTrigger>
            <TabsTrigger
              value="analytics"
              className="flex items-center gap-2 cursor-pointer"
            >
              <Chrome className="h-4 w-4" />
              Analytics
            </TabsTrigger>
            <TabsTrigger
              value="social"
              className="flex items-center gap-2 cursor-pointer"
            >
              <Facebook className="h-4 w-4" />
              Social Media
            </TabsTrigger>
            {/* <TabsTrigger value="seo" className="flex items-center gap-2">
              <Globe className="h-4 w-4" />
              SEO
            </TabsTrigger> */}
          </TabsList>

          <TabsContent value="scripts" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Code className="h-5 w-5" />
                  Custom Scripts & Styles
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="headerCode">Header Code</Label>
                  <Textarea
                    id="headerCode"
                    placeholder="<!-- Scripts to be inserted in <head> section -->"
                    className="min-h-32 font-mono text-sm"
                    {...form.register("headerCode")}
                  />
                  <p className="text-sm text-muted-foreground">
                    Code inserted in the {"<head>"} section of every page.
                    Perfect for meta tags, CSS, or JavaScript.
                  </p>
                </div>

                <Separator />

                <div className="space-y-2">
                  <Label htmlFor="footerCode">Footer Code</Label>
                  <Textarea
                    id="footerCode"
                    placeholder="<!-- Scripts to be inserted before closing </body> tag -->"
                    className="min-h-32 font-mono text-sm"
                    {...form.register("footerCode")}
                  />
                  <p className="text-sm text-muted-foreground">
                    Code inserted before the closing {"</body>"} tag. Ideal for
                    analytics and tracking scripts.
                  </p>
                </div>

                <Separator />

                {/* <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="customCSS">Custom CSS</Label>
                    <Textarea
                      id="customCSS"
                      placeholder="Your custom CSS styles"
                      className="min-h-32 font-mono text-sm"
                      {...form.register("customCSS")}
                    />
                    <p className="text-sm text-muted-foreground">
                      Custom CSS styles applied globally across your site.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="customJS">Custom JavaScript</Label>
                    <Textarea
                      id="customJS"
                      placeholder="// Your custom JavaScript code"
                      className="min-h-32 font-mono text-sm"
                      {...form.register("customJS")}
                    />
                    <p className="text-sm text-muted-foreground">
                      Custom JavaScript code executed on every page load.
                    </p>
                  </div>
                </div> */}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <div className="grid gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Chrome className="h-5 w-5" />
                    Google Analytics
                    <Badge
                      variant={
                        form.watch("googleAnalytics.enabled")
                          ? "default"
                          : "secondary"
                      }
                    >
                      {form.watch("googleAnalytics.enabled")
                        ? "Enabled"
                        : "Disabled"}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="ga-enabled"
                      checked={form.watch("googleAnalytics.enabled")}
                      onCheckedChange={(checked) =>
                        form.setValue("googleAnalytics.enabled", checked)
                      }
                    />
                    <Label htmlFor="ga-enabled">Enable Google Analytics</Label>
                  </div>

                  {form.watch("googleAnalytics.enabled") && (
                    <div className="space-y-2">
                      <Label htmlFor="ga-tracking-id">Tracking ID</Label>
                      <Input
                        id="ga-tracking-id"
                        placeholder="GA_MEASUREMENT_ID (e.g., G-XXXXXXXXXX)"
                        {...form.register("googleAnalytics.trackingId")}
                      />
                      <p className="text-sm text-muted-foreground">
                        Your Google Analytics 4 Measurement ID.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Zap className="h-5 w-5" />
                    Google Tag Manager
                    <Badge
                      variant={
                        form.watch("googleTagManager.enabled")
                          ? "default"
                          : "secondary"
                      }
                    >
                      {form.watch("googleTagManager.enabled")
                        ? "Enabled"
                        : "Disabled"}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="gtm-enabled"
                      checked={form.watch("googleTagManager.enabled")}
                      onCheckedChange={(checked) =>
                        form.setValue("googleTagManager.enabled", checked)
                      }
                    />
                    <Label htmlFor="gtm-enabled">
                      Enable Google Tag Manager
                    </Label>
                  </div>

                  {form.watch("googleTagManager.enabled") && (
                    <div className="space-y-2">
                      <Label htmlFor="gtm-container-id">Container ID</Label>
                      <Input
                        id="gtm-container-id"
                        placeholder="GTM-XXXXXXX"
                        {...form.register("googleTagManager.containerId")}
                      />
                      <p className="text-sm text-muted-foreground">
                        Your Google Tag Manager Container ID.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="social" className="space-y-6">
            <div className="grid gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Facebook className="h-5 w-5" />
                    Facebook Pixel
                    <Badge
                      variant={
                        form.watch("facebookPixel.enabled")
                          ? "default"
                          : "secondary"
                      }
                    >
                      {form.watch("facebookPixel.enabled")
                        ? "Enabled"
                        : "Disabled"}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="fb-enabled"
                      checked={form.watch("facebookPixel.enabled")}
                      onCheckedChange={(checked) =>
                        form.setValue("facebookPixel.enabled", checked)
                      }
                    />
                    <Label htmlFor="fb-enabled">Enable Facebook Pixel</Label>
                  </div>

                  {form.watch("facebookPixel.enabled") && (
                    <div className="space-y-2">
                      <Label htmlFor="fb-pixel-id">Pixel ID</Label>
                      <Input
                        id="fb-pixel-id"
                        placeholder="123456789012345"
                        {...form.register("facebookPixel.pixelId")}
                      />
                      <p className="text-sm text-muted-foreground">
                        Your Facebook Pixel ID for tracking conversions and
                        building audiences.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <div className="h-5 w-5 bg-gradient-to-r from-pink-500 to-violet-500 rounded" />
                    TikTok Pixel
                    <Badge
                      variant={
                        form.watch("tiktokPixel.enabled")
                          ? "default"
                          : "secondary"
                      }
                    >
                      {form.watch("tiktokPixel.enabled")
                        ? "Enabled"
                        : "Disabled"}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="tiktok-enabled"
                      checked={form.watch("tiktokPixel.enabled")}
                      onCheckedChange={(checked) =>
                        form.setValue("tiktokPixel.enabled", checked)
                      }
                    />
                    <Label htmlFor="tiktok-enabled">Enable TikTok Pixel</Label>
                  </div>

                  {form.watch("tiktokPixel.enabled") && (
                    <div className="space-y-2">
                      <Label htmlFor="tiktok-pixel-id">Pixel ID</Label>
                      <Input
                        id="tiktok-pixel-id"
                        placeholder="C1234567890ABCDEFG12345678"
                        {...form.register("tiktokPixel.pixelId")}
                      />
                      <p className="text-sm text-muted-foreground">
                        Your TikTok Pixel ID for tracking conversions and
                        optimizing ad campaigns.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="seo" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="h-5 w-5" />
                  SEO Configuration
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="metaTitle">Default Meta Title</Label>
                    <Input
                      id="metaTitle"
                      placeholder="Your Site Title - Tagline"
                      {...form.register("seo.metaTitle")}
                    />
                    <p className="text-sm text-muted-foreground">
                      The default title tag for pages without a specific title
                      set.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="metaDescription">
                      Default Meta Description
                    </Label>
                    <Textarea
                      id="metaDescription"
                      placeholder="A compelling description of your site and what it offers..."
                      className="resize-none"
                      rows={3}
                      {...form.register("seo.metaDescription")}
                    />
                    <p className="text-sm text-muted-foreground">
                      The default meta description for pages without a specific
                      description set.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="keywords">Default Keywords</Label>
                    <Input
                      id="keywords"
                      placeholder="keyword1, keyword2, keyword3"
                      {...form.register("seo.keywords")}
                    />
                    <p className="text-sm text-muted-foreground">
                      Comma-separated keywords that describe your site content.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="ogImage">Default Open Graph Image</Label>
                    <Input
                      id="ogImage"
                      placeholder="https://example.com/og-image.jpg"
                      type="url"
                      {...form.register("seo.ogImage")}
                    />
                    <p className="text-sm text-muted-foreground">
                      The default image shown when your site is shared on social
                      media.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </form>

      {/* <div className="flex items-center justify-between pt-6 border-t">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <CheckCircle2 className="h-4 w-4 text-green-500" />
          All changes are saved automatically and applied immediately.
        </div>
        <Button
          onClick={form.handleSubmit(onSubmit)}
          disabled={saving}
          size="lg"
          className="min-w-40"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Save className="h-4 w-4 mr-2" />
          )}
          {saving ? "Saving..." : "Save All Changes"}
        </Button>
      </div> */}
    </div>
  );
}
