"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Shield, ShieldAlert, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import DataRetentionCard from "@/features/admin/data-retention/components/DataRetentionCard";

export default function SecuritySettingsPage() {
  const [safeMode, setSafeMode] = useState(false);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);

  // Fetch current safe mode status on mount
  useEffect(() => {
    const fetchSafeModeStatus = async () => {
      try {
        const response = await fetch("/api/admin/security-settings/safe-mode");
        const result = await response.json();
        if (result.success) {
          setSafeMode(result.data.safeMode);
        }
      } catch (error) {
        console.error("Failed to fetch safe mode status:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchSafeModeStatus();
  }, []);

  const handleToggle = async () => {
    if (!password) {
      toast.error("Please enter your password");
      return;
    }

    setToggling(true);
    try {
      const response = await fetch("/api/admin/security-settings/safe-mode", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ safeMode: !safeMode, password }),
      });

      const result = await response.json();

      if (result.success) {
        setSafeMode(!safeMode);
        setPassword("");
        toast.success(result.message || `Safe mode ${!safeMode ? "enabled" : "disabled"} successfully`);
      } else {
        // Extract error message from object or use default
        const errorMessage = typeof result.error === "string"
          ? result.error
          : result.error?.message || "Failed to toggle safe mode";
        toast.error(errorMessage);
      }
    } catch (error) {
      console.error("Error toggling safe mode:", error);
      toast.error("Failed to toggle safe mode");
    } finally {
      setToggling(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading security settings...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Security Settings</h1>
          <p className="text-muted-foreground">
            Manage system-wide security settings. Only accessible to MasterAdmin.
          </p>
        </div>
      </div>

      <Card className={safeMode ? "border-destructive/50" : ""}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {safeMode ? (
              <ShieldAlert className="h-5 w-5 text-destructive" />
            ) : (
              <Shield className="h-5 w-5 text-green-600" />
            )}
            Safe Mode
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between p-4 rounded-lg border bg-muted/50">
            <div className="space-y-0.5">
              <Label className="text-base font-semibold">
                {safeMode ? "Safe Mode is ENABLED" : "Safe Mode is DISABLED"}
              </Label>
              <p className="text-sm text-muted-foreground">
                {safeMode
                  ? "All GET API endpoints are currently returning empty data. No data can be exported or viewed."
                  : "Enable safe mode to block all GET API data retrieval system-wide."}
              </p>
            </div>
            <Switch checked={safeMode} onCheckedChange={() => {}} disabled />
          </div>

          <Alert variant={safeMode ? "destructive" : "default"}>
            {safeMode ? (
              <ShieldAlert className="h-4 w-4" />
            ) : (
              <ShieldCheck className="h-4 w-4" />
            )}
            <AlertDescription>
              {safeMode
                ? "Safe Mode is currently active. All dashboard data, orders, customers, and products are hidden until disabled."
                : "Safe Mode is currently disabled. All data is accessible as normal."}
            </AlertDescription>
          </Alert>

          <div className="space-y-2">
            <Label htmlFor="toggle-password" className="text-sm font-medium">
              Your Password
            </Label>
            <Input
              id="toggle-password"
              type="password"
              placeholder="Enter your password to toggle safe mode"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={toggling}
            />
            <p className="text-xs text-muted-foreground">
              Password verification required to toggle safe mode
            </p>
          </div>

          <div className="flex gap-3">
            {safeMode ? (
              <Button
                onClick={handleToggle}
                disabled={toggling || !password}
                variant="destructive"
                className="min-w-32"
              >
                {toggling ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Shield className="h-4 w-4 mr-2" />
                )}
                {toggling ? "Disabling..." : "Disable Safe Mode"}
              </Button>
            ) : (
              <Button
                onClick={handleToggle}
                disabled={toggling || !password}
                variant="default"
                className="min-w-32"
              >
                {toggling ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <ShieldAlert className="h-4 w-4 mr-2" />
                )}
                {toggling ? "Enabling..." : "Enable Safe Mode"}
              </Button>
            )}
          </div>

          <div className="rounded-lg border p-4 bg-amber-50 dark:bg-amber-950/20">
            <h4 className="text-sm font-semibold text-amber-900 dark:text-amber-100 mb-2">
              What is Safe Mode?
            </h4>
            <p className="text-sm text-amber-800 dark:text-amber-200 mb-3">
              Safe Mode is a security feature designed to prevent data exfiltration when an employee&apos;s
              computer is stolen or compromised. When enabled, all GET API endpoints return empty data,
              preventing unauthorized users from exporting or viewing any sensitive information.
            </p>
            <h4 className="text-sm font-semibold text-amber-900 dark:text-amber-100 mb-2">
              Important Notes:
            </h4>
            <ul className="text-sm text-amber-800 dark:text-amber-200 space-y-1 list-disc list-inside">
              <li>Safe Mode affects ALL users including MasterAdmin</li>
              <li>Data is silently hidden - no errors are shown</li>
              <li>Changes take effect immediately across all admin sessions</li>
              <li>Toggle requires your MasterAdmin password for security</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      <DataRetentionCard />
    </div>
  );
}
