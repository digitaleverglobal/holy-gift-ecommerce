"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Settings,
  Clock,
  Coffee,
  AlertTriangle,
  Calendar,
  Save,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

interface HRSettingsProps {
  initialSettings: any;
}

const numericFields = [
  "max_break_time",
  "max_breaks_per_day",
  "min_work_duration",
  "idle_threshold_minutes",
  "heartbeat_interval_seconds",
  "warning_threshold_break",
  "warning_threshold_idle",
  "late_grace_minutes",
  "early_leave_grace_minutes",
] as const;

function validationMessage(settings: any) {
  if (numericFields.some((field) => !Number.isFinite(settings[field])))
    return "Every numeric setting must contain a valid number.";
  if (!settings.working_days?.length) return "Select at least one working day.";
  if (!settings.timezone?.trim()) return "Timezone is required.";
  try {
    new Intl.DateTimeFormat("en", { timeZone: settings.timezone });
  } catch {
    return "Enter a valid IANA timezone, such as Asia/Dhaka.";
  }
  if (settings.work_start_time >= settings.work_end_time)
    return "Work end time must be after work start time.";
  if (
    settings.enable_idle_detection &&
    settings.warning_threshold_idle > settings.idle_threshold_minutes
  )
    return "Idle warning must occur before the automatic idle threshold.";
  return null;
}

export function HRSettingsPage({ initialSettings }: HRSettingsProps) {
  const [settings, setSettings] = useState(initialSettings || {});
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Fetch settings if not provided
  useEffect(() => {
    if (!initialSettings) {
      fetchSettings();
    }
  }, [initialSettings]);

  const fetchSettings = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/admin/hr/settings");
      const data = await response.json();
      if (data.success || data) {
        setSettings(data.data || data);
      }
    } catch (error) {
      console.error("Failed to fetch HR settings:", error);
      toast.error("Failed to load HR settings");
    } finally {
      setIsLoading(false);
    }
  };

  const saveSettings = async () => {
    const invalid = validationMessage(settings);
    if (invalid) {
      toast.error(invalid);
      return;
    }
    setIsSaving(true);
    try {
      const response = await fetch("/api/admin/hr/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });

      const data = await response.json();
      if (data.success) {
        setSettings(data.data);
        toast.success("Attendance settings saved successfully");
      } else {
        const details = Array.isArray(data.error?.details)
          ? data.error.details
              .map((item: { field?: string; message?: string }) =>
                item.field ? `${item.field}: ${item.message}` : item.message,
              )
              .filter(Boolean)
              .join(", ")
          : null;
        throw new Error(
          details ||
            data.error?.message ||
            data.message ||
            "Failed to save settings",
        );
      }
    } catch (error) {
      console.error("Failed to save HR settings:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to save settings",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const updateSetting = (key: string, value: any) => {
    setSettings((prev: any) => ({ ...prev, [key]: value }));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight flex items-center gap-2">
            <Settings className="h-6 w-6" />
            HR Settings
          </h1>
          <p className="text-muted-foreground">
            Configure time tracking, break limits, and attendance rules
          </p>
        </div>
        <Button
          onClick={saveSettings}
          disabled={isSaving}
          className="cursor-pointer"
        >
          {isSaving ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Save Settings
            </>
          )}
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Company time
            </CardTitle>
            <CardDescription>
              The timezone controls attendance dates and working-hour rules.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="timezone">IANA timezone</Label>
              <Input
                id="timezone"
                value={settings.timezone || "Asia/Dhaka"}
                onChange={(e) => updateSetting("timezone", e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                For example: Asia/Dhaka
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="heartbeat_interval_seconds">
                Activity sync interval (seconds)
              </Label>
              <Input
                id="heartbeat_interval_seconds"
                type="number"
                min={15}
                max={300}
                value={settings.heartbeat_interval_seconds || 30}
                onChange={(e) =>
                  updateSetting(
                    "heartbeat_interval_seconds",
                    Number(e.target.value),
                  )
                }
              />
            </div>
          </CardContent>
        </Card>
        {/* Break Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Coffee className="h-5 w-5" />
              Break Settings
            </CardTitle>
            <CardDescription>
              Configure break time limits and rules
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="max_break_time">Max Break Time (minutes)</Label>
              <Input
                id="max_break_time"
                type="number"
                value={settings.max_break_time ?? 30}
                onChange={(e) =>
                  updateSetting("max_break_time", parseInt(e.target.value))
                }
                min={0}
                max={120}
              />
              <p className="text-xs text-muted-foreground">
                Maximum break time per session
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="max_breaks_per_day">Max Breaks Per Day</Label>
              <Input
                id="max_breaks_per_day"
                type="number"
                value={settings.max_breaks_per_day ?? 3}
                onChange={(e) =>
                  updateSetting("max_breaks_per_day", parseInt(e.target.value))
                }
                min={1}
                max={10}
              />
              <p className="text-xs text-muted-foreground">
                Maximum number of breaks allowed per day
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="min_work_duration">
                Min Work Duration (minutes)
              </Label>
              <Input
                id="min_work_duration"
                type="number"
                value={settings.min_work_duration ?? 480}
                onChange={(e) =>
                  updateSetting("min_work_duration", parseInt(e.target.value))
                }
                min={0}
              />
              <p className="text-xs text-muted-foreground">
                Minimum work duration for full day credit (e.g., 480 = 8 hours)
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Idle Detection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Idle Detection
            </CardTitle>
            <CardDescription>
              Configure inactivity detection and auto-pause
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label htmlFor="enable_idle_detection">
                  Enable Idle Detection
                </Label>
                <p className="text-xs text-muted-foreground">
                  Auto-pause session when inactive
                </p>
              </div>
              <Switch
                id="enable_idle_detection"
                checked={settings.enable_idle_detection ?? true}
                onCheckedChange={(checked) =>
                  updateSetting("enable_idle_detection", checked)
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="idle_threshold_minutes">
                Idle Threshold (minutes)
              </Label>
              <Input
                id="idle_threshold_minutes"
                type="number"
                value={settings.idle_threshold_minutes || 5}
                onChange={(e) =>
                  updateSetting(
                    "idle_threshold_minutes",
                    parseInt(e.target.value),
                  )
                }
                min={1}
                max={30}
                disabled={!settings.enable_idle_detection}
              />
              <p className="text-xs text-muted-foreground">
                Minutes of inactivity before auto-pause
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="warning_threshold_idle">
                Idle Warning (minutes)
              </Label>
              <Input
                id="warning_threshold_idle"
                type="number"
                value={settings.warning_threshold_idle || 3}
                onChange={(e) =>
                  updateSetting(
                    "warning_threshold_idle",
                    parseInt(e.target.value),
                  )
                }
                min={1}
                max={15}
                disabled={!settings.enable_idle_detection}
              />
              <p className="text-xs text-muted-foreground">
                Show warning after X minutes of inactivity
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Working Hours */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Working Hours
            </CardTitle>
            <CardDescription>
              Configure standard working hours and days
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="work_start_time">Start Time</Label>
                <Input
                  id="work_start_time"
                  type="time"
                  value={settings.work_start_time || "09:00"}
                  onChange={(e) =>
                    updateSetting("work_start_time", e.target.value)
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="work_end_time">End Time</Label>
                <Input
                  id="work_end_time"
                  type="time"
                  value={settings.work_end_time || "18:00"}
                  onChange={(e) =>
                    updateSetting("work_end_time", e.target.value)
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Working Days</Label>
              <div className="flex flex-wrap gap-2">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
                  (day, index) => {
                    const dayValue = index + 1;
                    const isSelected =
                      settings.working_days?.includes(dayValue);
                    return (
                      <Button
                        key={day}
                        type="button"
                        variant={isSelected ? "default" : "outline"}
                        size="sm"
                        onClick={() => {
                          const newDays = isSelected
                            ? settings.working_days.filter(
                                (d: number) => d !== dayValue,
                              )
                            : [...(settings.working_days || []), dayValue];
                          updateSetting("working_days", newDays);
                        }}
                        className="cursor-pointer"
                      >
                        {day}
                      </Button>
                    );
                  },
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Grace Periods */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Grace Periods
            </CardTitle>
            <CardDescription>
              Configure grace periods for late arrival and early departure
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="late_grace_minutes">
                Late Arrival Grace (minutes)
              </Label>
              <Input
                id="late_grace_minutes"
                type="number"
                value={settings.late_grace_minutes ?? 15}
                onChange={(e) =>
                  updateSetting("late_grace_minutes", parseInt(e.target.value))
                }
                min={0}
                max={60}
              />
              <p className="text-xs text-muted-foreground">
                Grace period before marking as late
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="early_leave_grace_minutes">
                Early Departure Grace (minutes)
              </Label>
              <Input
                id="early_leave_grace_minutes"
                type="number"
                value={settings.early_leave_grace_minutes ?? 15}
                onChange={(e) =>
                  updateSetting(
                    "early_leave_grace_minutes",
                    parseInt(e.target.value),
                  )
                }
                min={0}
                max={60}
              />
              <p className="text-xs text-muted-foreground">
                Grace period before marking as early leave
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Notifications */}
      <Card>
        <CardHeader>
          <CardTitle>Notifications & Warnings</CardTitle>
          <CardDescription>
            Configure employee notifications for breaks and idle time
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="enable_break_warnings">Break Time Warnings</Label>
              <p className="text-xs text-muted-foreground">
                Warn employees when break time is about to exceed limit
              </p>
            </div>
            <Switch
              id="enable_break_warnings"
              checked={settings.enable_break_warnings ?? true}
              onCheckedChange={(checked) =>
                updateSetting("enable_break_warnings", checked)
              }
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="enable_idle_warnings">Idle Time Warnings</Label>
              <p className="text-xs text-muted-foreground">
                Warn employees when they've been inactive
              </p>
            </div>
            <Switch
              id="enable_idle_warnings"
              checked={settings.enable_idle_warnings ?? true}
              onCheckedChange={(checked) =>
                updateSetting("enable_idle_warnings", checked)
              }
            />
          </div>

          {settings.enable_break_warnings && (
            <div className="space-y-2 pl-4 border-l-2 border-muted">
              <Label htmlFor="warning_threshold_break">
                Break Warning Threshold (%)
              </Label>
              <Input
                id="warning_threshold_break"
                type="number"
                value={settings.warning_threshold_break || 80}
                onChange={(e) =>
                  updateSetting(
                    "warning_threshold_break",
                    parseInt(e.target.value),
                  )
                }
                min={50}
                max={100}
              />
              <p className="text-xs text-muted-foreground">
                Show warning when X% of break time has been used
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
