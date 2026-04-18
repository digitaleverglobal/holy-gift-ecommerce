"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Phone, MessageSquare, Save, Key } from "lucide-react";
import type { IVRConfig } from "../types/ivr.types";

interface IVRConfigFormProps {
  initialConfig: IVRConfig;
}

export function IVRConfigForm({ initialConfig }: IVRConfigFormProps) {
  const [config, setConfig] = useState<IVRConfig>(initialConfig);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const response = await fetch("/api/admin/ivr/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });

      const data = await response.json();

      if (data.success) {
        toast.success("IVR configuration saved successfully");
      } else {
        toast.error(data.error?.message || "Failed to save configuration");
      }
    } catch (error) {
      toast.error("Failed to save configuration");
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestCall = async () => {
    if (!config.api_key || !config.sender_number) {
      toast.error("Please configure API key and sender number first");
      return;
    }

    toast.info("Test call feature will be implemented soon");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            IVR Configuration
          </h2>
          <p className="text-muted-foreground">
            Configure your Interactive Voice Response system for automated order
            confirmation calls.
          </p>
        </div>
      </div>

      {/* API Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="h-5 w-5" />
            API Configuration
          </CardTitle>
          <CardDescription>
            Enter your IVR service provider credentials
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
              <Label htmlFor="enabled">Enable IVR Service</Label>
              <p className="text-sm text-muted-foreground">
                Allow sending automated voice calls for order confirmation
              </p>
            </div>
            <Switch
              id="enabled"
              checked={config.enabled}
              onCheckedChange={(checked) =>
                setConfig({ ...config, enabled: checked })
              }
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="api_key">API Key</Label>
              <Input
                id="api_key"
                type="password"
                value={config.api_key}
                onChange={(e) =>
                  setConfig({ ...config, api_key: e.target.value })
                }
                placeholder="Enter your IVR API key"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="sender_number">Sender Number</Label>
              <Input
                id="sender_number"
                value={config.sender_number}
                onChange={(e) =>
                  setConfig({ ...config, sender_number: e.target.value })
                }
                placeholder="e.g., 09617615914"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="default_language">Default Language</Label>
            <Select
              value={config.default_language}
              onValueChange={(value: "bn" | "en") =>
                setConfig({ ...config, default_language: value })
              }
            >
              <SelectTrigger id="default_language">
                <SelectValue placeholder="Select language" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="bn">Bengali (বাংলা)</SelectItem>
                <SelectItem value="en">English</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Bengali Template */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Bengali Text Template
          </CardTitle>
          <CardDescription>
            Customize the message played during IVR calls in Bengali
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="confirm_text_bn">Confirmation Message (Bengali)</Label>
            <Textarea
              id="confirm_text_bn"
              value={config.confirm_text_bn}
              onChange={(e) =>
                setConfig({ ...config, confirm_text_bn: e.target.value })
              }
              rows={4}
              placeholder="আসসালামু আলাইকুম..."
              className="font-bengali"
            />
            <p className="text-xs text-muted-foreground">
              Available variables: {`{customer_name}`}, {`{invoice_id}`}, {`{order_amount}`}
            </p>
          </div>

          <div className="rounded-lg bg-muted p-4">
            <p className="text-sm font-medium mb-2">Preview:</p>
            <p className="text-sm font-bengali">
              {config.confirm_text_bn
                .replace("{customer_name}", "রহিম উদ্দিন")
                .replace("{invoice_id}", "HG-12345")
                .replace("{order_amount}", "১২৫০")}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* English Template */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            English Text Template
          </CardTitle>
          <CardDescription>
            Customize the message played during IVR calls in English
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="confirm_text_en">Confirmation Message (English)</Label>
            <Textarea
              id="confirm_text_en"
              value={config.confirm_text_en}
              onChange={(e) =>
                setConfig({ ...config, confirm_text_en: e.target.value })
              }
              rows={4}
              placeholder="Dear customer..."
            />
            <p className="text-xs text-muted-foreground">
              Available variables: {`{customer_name}`}, {`{invoice_id}`}, {`{order_amount}`}
            </p>
          </div>

          <div className="rounded-lg bg-muted p-4">
            <p className="text-sm font-medium mb-2">Preview:</p>
            <p className="text-sm">
              {config.confirm_text_en
                .replace("{customer_name}", "John Doe")
                .replace("{invoice_id}", "HG-12345")
                .replace("{order_amount}", "1250")}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex items-center justify-end gap-4">
        <Button
          type="button"
          variant="outline"
          onClick={handleTestCall}
          disabled={!config.enabled || !config.api_key}
        >
          <Phone className="h-4 w-4 mr-2" />
          Test Call
        </Button>
        <Button onClick={handleSave} disabled={isSaving}>
          <Save className="h-4 w-4 mr-2" />
          {isSaving ? "Saving..." : "Save Configuration"}
        </Button>
      </div>
    </div>
  );
}
