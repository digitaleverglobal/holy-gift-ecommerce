"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  ChevronsUpDown,
  Check,
  Printer,
  Save,
  RotateCcw,
  Calculator,
  Plus,
  Trash2,
  User,
  CalendarDays,
  Settings2,
  ClipboardCheck,
} from "lucide-react";
import { formatCurrency } from "../lib/utils";
import { DatePickerWithRange } from "@/components/Shared/DatePickerWithRange";
import type { DateRange } from "react-day-picker";
import { format } from "date-fns";
import { FaSpinner } from "react-icons/fa";
import { cn } from "@/lib/utils";
import type { IAgentConfig, Admin } from "../types/agent.types";

// Steps
const STEPS = [
  { id: 1, label: "Select Agent", icon: User },
  { id: 2, label: "Date & Salary", icon: CalendarDays },
  { id: 3, label: "Config Entries", icon: Settings2 },
  { id: 4, label: "Review & Generate", icon: ClipboardCheck },
];

interface ConfigEntry {
  id: string; // frontend-only unique key
  dateRange: DateRange | undefined;
  configId: string;
  totalOrders: string;
  totalSalesAmount: string;
  returnCount: string;
}

interface EntryResult {
  date_from: string;
  date_to: string;
  config_id: string;
  config_snapshot: IAgentConfig;
  manual_data: {
    total_orders: number;
    total_sales_amount: number;
    return_count: number;
  };
  calculated_result: {
    return_percentage: number;
    incentive_earned: number;
    penalty_deducted: number;
    shipping_deduction: number;
    net_incentive: number;
    breakdown: Array<{
      step: number;
      description: string;
      calculation?: string;
      result: string | number;
    }>;
  };
}

interface CalculatedMultiResult {
  entries: EntryResult[];
  summary: {
    total_incentive_earned: number;
    total_penalty: number;
    total_shipping_deduction: number;
    total_net_incentive: number;
    gross_pay: number;
  };
}

let entryCounter = 0;
function newEntryId() {
  return `entry_${++entryCounter}_${Date.now()}`;
}

export default function ManualIncentiveReport() {
  const router = useRouter();

  // Step state
  const [currentStep, setCurrentStep] = useState(1);

  // Step 1: Agent selection
  const [agents, setAgents] = useState<Admin[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState("");
  const [agentComboOpen, setAgentComboOpen] = useState(false);
  const [agentSearch, setAgentSearch] = useState("");

  // Step 2: Overall date range + basic salary
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [basicSalary, setBasicSalary] = useState("");

  // Step 3: Config entries
  const [configs, setConfigs] = useState<IAgentConfig[]>([]);
  const [loadingConfigs, setLoadingConfigs] = useState(false);
  const [configEntries, setConfigEntries] = useState<ConfigEntry[]>([
    {
      id: newEntryId(),
      dateRange: undefined,
      configId: "",
      totalOrders: "",
      totalSalesAmount: "",
      returnCount: "",
    },
  ]);

  // Step 4
  const [note, setNote] = useState("");
  const [calculatedResult, setCalculatedResult] =
    useState<CalculatedMultiResult | null>(null);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Derived
  const selectedAgent = useMemo(
    () => agents.find((a) => a._id === selectedAgentId),
    [agents, selectedAgentId],
  );

  const filteredAgents = useMemo(() => {
    if (!agentSearch.trim()) return agents;
    const q = agentSearch.toLowerCase();
    return agents.filter(
      (a) =>
        a.name?.toLowerCase().includes(q) || a.email?.toLowerCase().includes(q),
    );
  }, [agents, agentSearch]);

  const getConfig = useCallback(
    (id: string) => configs.find((c) => c._id === id),
    [configs],
  );

  // Fetch agents on mount
  const fetchAgents = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/admins?limit=100");
      const data = await res.json();
      if (data.success && data.data?.users) {
        setAgents(data.data.users);
      }
    } catch {
      toast.error("Failed to load agents");
    }
  }, []);

  useEffect(() => {
    fetchAgents();
  }, [fetchAgents]);

  // Fetch configs when reaching step 3
  const fetchConfigs = useCallback(async () => {
    setLoadingConfigs(true);
    try {
      const res = await fetch(
        "/api/admin/agent-incentive/config?status=active",
      );
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setConfigs(data.data);
      } else if (data.success && data.data?.configs) {
        setConfigs(data.data.configs);
      }
    } catch {
      toast.error("Failed to load configurations");
    } finally {
      setLoadingConfigs(false);
    }
  }, []);

  useEffect(() => {
    if (currentStep === 3 && configs.length === 0) {
      fetchConfigs();
    }
  }, [currentStep, configs.length, fetchConfigs]);

  // Pre-fill basic salary from agent data
  useEffect(() => {
    if (currentStep === 2 && selectedAgent?.basic_salary && !basicSalary) {
      setBasicSalary(String(selectedAgent.basic_salary));
    }
  }, [currentStep, selectedAgent, basicSalary]);

  // ---------- CONFIG ENTRIES MANAGEMENT ----------

  const addEntry = () => {
    setConfigEntries((prev) => [
      ...prev,
      {
        id: newEntryId(),
        dateRange: undefined,
        configId: "",
        totalOrders: "",
        totalSalesAmount: "",
        returnCount: "",
      },
    ]);
  };

  const removeEntry = (id: string) => {
    setConfigEntries((prev) => prev.filter((e) => e.id !== id));
  };

  const updateEntry = (id: string, updates: Partial<ConfigEntry>) => {
    setConfigEntries((prev) =>
      prev.map((e) => (e.id === id ? { ...e, ...updates } : e)),
    );
  };

  // Overlap check
  const hasOverlap = useMemo(() => {
    const ranges = configEntries
      .filter((e) => e.dateRange?.from && e.dateRange?.to)
      .map((e) => ({
        from: e.dateRange!.from!,
        to: e.dateRange!.to!,
        id: e.id,
      }));

    for (let i = 0; i < ranges.length; i++) {
      for (let j = i + 1; j < ranges.length; j++) {
        if (ranges[i].from <= ranges[j].to && ranges[j].from <= ranges[i].to) {
          return { a: ranges[i].id, b: ranges[j].id };
        }
      }
    }
    return null;
  }, [configEntries]);

  // Validation
  const canProceed = (step: number): boolean => {
    switch (step) {
      case 1:
        return !!selectedAgentId;
      case 2:
        return (
          !!dateRange?.from &&
          !!dateRange?.to &&
          basicSalary !== "" &&
          Number(basicSalary) >= 0
        );
      case 3: {
        if (configEntries.length === 0) return false;
        if (hasOverlap) return false;
        return configEntries.every(
          (e) =>
            e.dateRange?.from &&
            e.dateRange?.to &&
            e.configId &&
            e.totalOrders !== "" &&
            Number(e.totalOrders) >= 0 &&
            e.totalSalesAmount !== "" &&
            Number(e.totalSalesAmount) >= 0 &&
            e.returnCount !== "" &&
            Number(e.returnCount) >= 0,
        );
      }
      default:
        return true;
    }
  };

  const handleNext = () => {
    if (currentStep < 4 && canProceed(currentStep)) {
      setCurrentStep((s) => s + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      if (currentStep === 4) {
        setCalculatedResult(null);
      }
      setCurrentStep((s) => s - 1);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const entriesPayload = configEntries.map((e) => ({
        date_from: e.dateRange?.from
          ? format(e.dateRange.from, "yyyy-MM-dd")
          : "",
        date_to: e.dateRange?.to ? format(e.dateRange.to, "yyyy-MM-dd") : "",
        config_id: e.configId,
        total_orders: Number(e.totalOrders),
        total_sales_amount: Number(e.totalSalesAmount),
        return_count: Number(e.returnCount),
      }));

      const res = await fetch(
        "/api/admin/agent-incentive/manual-incentive/calculate",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            entries: entriesPayload,
            basic_salary: Number(basicSalary),
          }),
        },
      );
      const data = await res.json();
      if (data.success) {
        setCalculatedResult(data.data);
        toast.success("Incentive calculated successfully");
      } else {
        toast.error(data.error || "Calculation failed");
      }
    } catch {
      toast.error("Error calculating incentive");
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!calculatedResult || !dateRange?.from || !dateRange?.to) return;
    setSaving(true);
    try {
      const entriesPayload = configEntries.map((e) => ({
        date_from: e.dateRange?.from
          ? format(e.dateRange.from, "yyyy-MM-dd")
          : "",
        date_to: e.dateRange?.to ? format(e.dateRange.to, "yyyy-MM-dd") : "",
        config_id: e.configId,
        total_orders: Number(e.totalOrders),
        total_sales_amount: Number(e.totalSalesAmount),
        return_count: Number(e.returnCount),
      }));

      const res = await fetch("/api/admin/agent-incentive/manual-incentive", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          admin_id: selectedAgentId,
          date_from: format(dateRange.from, "yyyy-MM-dd"),
          date_to: format(dateRange.to, "yyyy-MM-dd"),
          basic_salary: Number(basicSalary),
          entries: entriesPayload,
          note,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Incentive report saved to history");
        setSaved(true);
      } else {
        toast.error(data.error || "Failed to save");
      }
    } catch {
      toast.error("Error saving report");
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = () => {
    if (!calculatedResult || !selectedAgent) return;
    const dateLabel =
      dateRange?.from && dateRange?.to
        ? `${format(dateRange.from, "MMM dd, yyyy")} — ${format(dateRange.to, "MMM dd, yyyy")}`
        : "";

    // Build per-entry sections
    const entrySections = calculatedResult.entries
      .map((entry, idx) => {
        const entryDateLabel = `${format(new Date(entry.date_from), "MMM dd, yyyy")} — ${format(new Date(entry.date_to), "MMM dd, yyyy")}`;
        const breakdownRows = entry.calculated_result.breakdown
          .map(
            (b) => `
          <tr>
            <td style="padding:5px 8px;border-bottom:1px solid #eee;color:#555;font-size:12px;">${b.step}. ${b.description}</td>
            <td style="padding:5px 8px;border-bottom:1px solid #eee;color:#666;font-size:11px;">${b.calculation || ""}</td>
            <td style="padding:5px 8px;border-bottom:1px solid #eee;font-weight:500;text-align:right;font-size:12px;">${b.result}</td>
          </tr>`,
          )
          .join("");

        return `
        <div style="margin-bottom:24px;border:1px solid #e0e0e0;border-radius:8px;padding:16px;">
          <h3 style="font-size:0.95rem;margin:0 0 4px;">Entry ${idx + 1}: ${entry.config_snapshot.config_name} (${entry.config_snapshot.agent_type})</h3>
          <p style="color:#666;font-size:0.8rem;margin:0 0 12px;">${entryDateLabel} &bull; Orders: ${entry.manual_data.total_orders} &bull; Sales: ৳${entry.manual_data.total_sales_amount.toLocaleString()} &bull; Returns: ${entry.manual_data.return_count}</p>
          <table style="width:100%;border-collapse:collapse;"><thead><tr>
            <th style="background:#f8f8f8;padding:6px 8px;text-align:left;font-size:0.75rem;text-transform:uppercase;color:#888;border-bottom:2px solid #e0e0e0">Step</th>
            <th style="background:#f8f8f8;padding:6px 8px;text-align:left;font-size:0.75rem;text-transform:uppercase;color:#888;border-bottom:2px solid #e0e0e0">Calculation</th>
            <th style="background:#f8f8f8;padding:6px 8px;text-align:right;font-size:0.75rem;text-transform:uppercase;color:#888;border-bottom:2px solid #e0e0e0">Result</th>
          </tr></thead><tbody>${breakdownRows}</tbody></table>
          <div style="text-align:right;margin-top:8px;font-weight:600;font-size:0.9rem;">Net Incentive: ${formatCurrency(entry.calculated_result.net_incentive)}</div>
        </div>`;
      })
      .join("");

    const summary = calculatedResult.summary;
    const win = window.open("", "_blank");
    if (!win) {
      toast.error("Please allow popups to print");
      return;
    }
    win.document.write(`<!DOCTYPE html><html><head>
      <title>Manual Incentive - ${selectedAgent.name}</title>
      <style>
        body{font-family:system-ui,sans-serif;padding:32px;color:#111;max-width:850px;margin:0 auto}
        h1{font-size:1.3rem;margin-bottom:4px}
        .meta{color:#666;font-size:0.85rem;margin-bottom:20px}
        .summary{background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:16px;margin-top:20px}
        .summary h3{margin:0 0 12px;font-size:1rem}
        .summary-row{display:flex;justify-content:space-between;padding:4px 0;font-size:0.9rem}
        .summary-row.total{border-top:2px solid #16a34a;padding-top:8px;margin-top:8px;font-size:1.1rem;font-weight:700}
        @media print{body{padding:16px}}
      </style>
    </head><body>
      <h1>Manual Incentive Report</h1>
      <p class="meta">${selectedAgent.name} &bull; ${dateLabel} &bull; ${calculatedResult.entries.length} config${calculatedResult.entries.length > 1 ? "s" : ""} &bull; Basic Salary: ${formatCurrency(Number(basicSalary))}</p>
      ${entrySections}
      <div class="summary">
        <h3>Combined Summary</h3>
        <div class="summary-row"><span>Total Incentive Earned</span><span>${formatCurrency(summary.total_incentive_earned)}</span></div>
        <div class="summary-row"><span>Total Penalty</span><span>-${formatCurrency(summary.total_penalty)}</span></div>
        <div class="summary-row"><span>Total Shipping Deduction</span><span>-${formatCurrency(summary.total_shipping_deduction)}</span></div>
        <div class="summary-row"><span>Total Net Incentive</span><span>${formatCurrency(summary.total_net_incentive)}</span></div>
        <div class="summary-row"><span>Basic Salary</span><span>${formatCurrency(Number(basicSalary))}</span></div>
        <div class="summary-row total"><span>Gross Pay</span><span>${formatCurrency(summary.gross_pay)}</span></div>
      </div>
      ${note ? `<p style="margin-top:16px;color:#666;font-size:0.85rem"><strong>Note:</strong> ${note}</p>` : ""}
    </body></html>`);
    win.document.close();
    win.focus();
    win.print();
    win.close();
  };

  const handleReset = () => {
    setCurrentStep(1);
    setSelectedAgentId("");
    setDateRange(undefined);
    setBasicSalary("");
    setConfigEntries([
      {
        id: newEntryId(),
        dateRange: undefined,
        configId: "",
        totalOrders: "",
        totalSalesAmount: "",
        returnCount: "",
      },
    ]);
    setNote("");
    setCalculatedResult(null);
    setSaved(false);
    setAgentSearch("");
  };

  // ---------- RENDER ----------

  const renderStepIndicator = () => (
    <div className="relative">
      {/* Connector line behind circles */}
      <div className="absolute top-5 left-0 right-0 hidden sm:block">
        <div className="mx-auto flex max-w-[85%]">
          {STEPS.slice(0, -1).map((step) => (
            <div key={`line-${step.id}`} className="flex-1 px-6">
              <div
                className={cn(
                  "h-[2px] w-full rounded-full transition-all duration-500",
                  currentStep > step.id ? "bg-emerald-500" : "bg-gray-200",
                )}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Step circles */}
      <div className="relative z-10 flex justify-between">
        {STEPS.map((step) => {
          const StepIcon = step.icon;
          const isCompleted = currentStep > step.id;
          const isActive = currentStep === step.id;
          const isPending = currentStep < step.id;

          return (
            <div
              key={step.id}
              className="flex flex-col items-center gap-2 flex-1"
            >
              <div
                className={cn(
                  "relative flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all duration-300",
                  isCompleted &&
                    "border-emerald-500 bg-emerald-500 text-white shadow-md shadow-emerald-200",
                  isActive &&
                    "border-emerald-500 bg-white text-emerald-600 shadow-lg shadow-emerald-100 ring-4 ring-emerald-50",
                  isPending && "border-gray-200 bg-gray-50 text-gray-400",
                )}
              >
                {isCompleted ? (
                  <Check className="h-4.5 w-4.5" strokeWidth={2.5} />
                ) : (
                  <StepIcon className="h-4.5 w-4.5" />
                )}
              </div>
              <div className="flex flex-col items-center">
                <span
                  className={cn(
                    "text-[11px] font-semibold uppercase tracking-wider hidden sm:block",
                    isCompleted && "text-emerald-600",
                    isActive && "text-emerald-700",
                    isPending && "text-gray-400",
                  )}
                >
                  Step {step.id}
                </span>
                <span
                  className={cn(
                    "text-xs mt-0.5 whitespace-nowrap hidden sm:block",
                    isCompleted && "text-emerald-600/80 font-medium",
                    isActive && "text-gray-800 font-semibold",
                    isPending && "text-gray-400",
                  )}
                >
                  {step.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderStep1 = () => (
    <div className="max-w-md mx-auto space-y-4">
      <div className="space-y-2">
        <Label className="text-sm font-medium">Select Agent</Label>
        <Popover open={agentComboOpen} onOpenChange={setAgentComboOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              className="w-full justify-between font-normal"
            >
              <span className="truncate">
                {selectedAgent
                  ? `${selectedAgent.name} (${selectedAgent.email || ""})`
                  : "Choose an agent..."}
              </span>
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            className="w-[var(--radix-popover-trigger-width)] p-0"
            align="start"
          >
            <Command shouldFilter={false}>
              <CommandInput
                placeholder="Search agent..."
                value={agentSearch}
                onValueChange={setAgentSearch}
              />
              <CommandList>
                <CommandEmpty>No agent found.</CommandEmpty>
                <CommandGroup>
                  {filteredAgents.map((a) => (
                    <CommandItem
                      key={a._id}
                      value={a._id}
                      onSelect={() => {
                        setSelectedAgentId(a._id);
                        setAgentComboOpen(false);
                        setAgentSearch("");
                      }}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          selectedAgentId === a._id
                            ? "opacity-100"
                            : "opacity-0",
                        )}
                      />
                      <div className="flex flex-col">
                        <span>{a.name}</span>
                        {a.email && (
                          <span className="text-xs text-muted-foreground">
                            {a.email}
                          </span>
                        )}
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>
      {selectedAgent && (
        <div className="rounded-lg border p-3 bg-muted/30 text-sm space-y-1">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Basic Salary</span>
            <span className="font-medium">
              {formatCurrency(selectedAgent.basic_salary || 0)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Current Role</span>
            <span className="font-medium">
              {selectedAgent.current_agent_type || "Not Assigned"}
            </span>
          </div>
        </div>
      )}
    </div>
  );

  const renderStep2 = () => (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="space-y-2">
        <Label className="text-sm font-medium">Overall Report Date Range</Label>
        <DatePickerWithRange date={dateRange} setDate={setDateRange} />
        {dateRange?.from && dateRange?.to && (
          <p className="text-sm text-muted-foreground">
            {format(dateRange.from, "MMM dd, yyyy")} —{" "}
            {format(dateRange.to, "MMM dd, yyyy")}
          </p>
        )}
      </div>
      <div className="space-y-2">
        <Label className="text-sm font-medium">
          Basic Salary (full month) *
        </Label>
        <Input
          type="number"
          min={0}
          step="0.01"
          value={basicSalary}
          onChange={(e) => setBasicSalary(e.target.value)}
          placeholder="e.g. 15000"
        />
        <p className="text-xs text-muted-foreground">
          This is the full monthly basic salary — not pro-rated per config
          entry.
        </p>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium">Config Entries</p>
          <p className="text-xs text-muted-foreground">
            Add one entry for each config/role period. Date ranges must not
            overlap.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={addEntry}>
          <Plus className="h-4 w-4 mr-1" />
          Add Entry
        </Button>
      </div>

      {hasOverlap && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          Date ranges overlap between entries. Please fix before proceeding.
        </div>
      )}

      {loadingConfigs ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
          <FaSpinner className="animate-spin" /> Loading configs...
        </div>
      ) : (
        <div className="space-y-4">
          {configEntries.map((entry, idx) => {
            const entryConfig = getConfig(entry.configId);
            const isOverlapping =
              hasOverlap &&
              (hasOverlap.a === entry.id || hasOverlap.b === entry.id);

            return (
              <div
                key={entry.id}
                className={cn(
                  "rounded-lg border p-4 space-y-3",
                  isOverlapping ? "border-red-300 bg-red-50/50" : "bg-muted/20",
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-muted-foreground">
                      Entry {idx + 1}
                    </span>
                    {entryConfig && (
                      <span
                        className={cn(
                          "px-1.5 py-0.5 rounded text-xs font-medium",
                          entryConfig.agent_type === "CS"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-purple-100 text-purple-700",
                        )}
                      >
                        {entryConfig.agent_type}
                      </span>
                    )}
                  </div>
                  {configEntries.length > 1 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-500 hover:text-red-700 h-7 w-7 p-0"
                      onClick={() => removeEntry(entry.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>

                {/* Date range for this entry */}
                <div className="space-y-1">
                  <Label className="text-xs">Date Range *</Label>
                  <DatePickerWithRange
                    date={entry.dateRange}
                    setDate={(dr) => updateEntry(entry.id, { dateRange: dr })}
                  />
                </div>

                {/* Config selector */}
                <div className="space-y-1">
                  <Label className="text-xs">Configuration (CS/TS) *</Label>
                  <Select
                    value={entry.configId}
                    onValueChange={(v) =>
                      updateEntry(entry.id, { configId: v })
                    }
                  >
                    <SelectTrigger className="w-full h-9 text-sm">
                      <SelectValue placeholder="Choose config..." />
                    </SelectTrigger>
                    <SelectContent>
                      {configs.map((c) => (
                        <SelectItem key={c._id} value={c._id}>
                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                "px-1.5 py-0.5 rounded text-xs font-medium",
                                c.agent_type === "CS"
                                  ? "bg-blue-100 text-blue-700"
                                  : "bg-purple-100 text-purple-700",
                              )}
                            >
                              {c.agent_type}
                            </span>
                            <span>{c.config_name}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Config summary */}
                {entryConfig && (
                  <div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground bg-white/60 rounded p-2">
                    <div>
                      Target:{" "}
                      <span className="font-medium text-foreground">
                        {entryConfig.monthly_target.confirmed_orders || "—"}{" "}
                        orders
                      </span>
                    </div>
                    <div>
                      Incentive:{" "}
                      <span className="font-medium text-foreground">
                        {entryConfig.incentive.type === "percentage"
                          ? `${entryConfig.incentive.value}%`
                          : `৳${entryConfig.incentive.value}/order`}
                      </span>
                    </div>
                    <div>
                      Return limit:{" "}
                      <span className="font-medium text-foreground">
                        {entryConfig.return_limit.max_percentage}%
                      </span>
                    </div>
                  </div>
                )}

                {/* Manual data inputs */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Confirmed Orders *</Label>
                    <Input
                      type="number"
                      min={0}
                      className="h-9 text-sm"
                      value={entry.totalOrders}
                      onChange={(e) =>
                        updateEntry(entry.id, { totalOrders: e.target.value })
                      }
                      placeholder="e.g. 120"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Sales Amount *</Label>
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      className="h-9 text-sm"
                      value={entry.totalSalesAmount}
                      onChange={(e) =>
                        updateEntry(entry.id, {
                          totalSalesAmount: e.target.value,
                        })
                      }
                      placeholder="e.g. 150000"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Return Count *</Label>
                    <Input
                      type="number"
                      min={0}
                      className="h-9 text-sm"
                      value={entry.returnCount}
                      onChange={(e) =>
                        updateEntry(entry.id, { returnCount: e.target.value })
                      }
                      placeholder="e.g. 10"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {configEntries.length > 0 && !loadingConfigs && (
        <Button
          variant="outline"
          size="sm"
          className="w-full border-dashed"
          onClick={addEntry}
        >
          <Plus className="h-4 w-4 mr-1" />
          Add Another Config Entry
        </Button>
      )}
    </div>
  );

  const renderStep4 = () => (
    <div className="space-y-5">
      {/* Overview */}
      <div className="rounded-lg border p-4 bg-muted/30 text-sm space-y-2">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Agent</span>
          <span className="font-medium">{selectedAgent?.name}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Overall Date Range</span>
          <span className="font-medium">
            {dateRange?.from && dateRange?.to
              ? `${format(dateRange.from, "MMM dd")} — ${format(dateRange.to, "MMM dd, yyyy")}`
              : "—"}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Basic Salary</span>
          <span className="font-medium">
            {formatCurrency(Number(basicSalary))}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Config Entries</span>
          <span className="font-medium">{configEntries.length}</span>
        </div>
      </div>

      {/* Per-entry summary */}
      <div className="space-y-2">
        {configEntries.map((entry, idx) => {
          const cfg = getConfig(entry.configId);
          return (
            <div
              key={entry.id}
              className="rounded border p-3 text-sm bg-white flex items-center justify-between"
            >
              <div className="space-y-0.5">
                <div className="font-medium flex items-center gap-1.5">
                  <span className="text-muted-foreground">#{idx + 1}</span>
                  {cfg && (
                    <span
                      className={cn(
                        "px-1.5 py-0.5 rounded text-xs font-medium",
                        cfg.agent_type === "CS"
                          ? "bg-blue-100 text-blue-700"
                          : "bg-purple-100 text-purple-700",
                      )}
                    >
                      {cfg.agent_type}
                    </span>
                  )}
                  {cfg?.config_name}
                </div>
                <div className="text-xs text-muted-foreground">
                  {entry.dateRange?.from && entry.dateRange?.to
                    ? `${format(entry.dateRange.from, "MMM dd")} — ${format(entry.dateRange.to, "MMM dd, yyyy")}`
                    : "—"}
                </div>
              </div>
              <div className="text-xs text-right text-muted-foreground">
                <div>Orders: {entry.totalOrders}</div>
                <div>
                  Sales: {formatCurrency(Number(entry.totalSalesAmount))}
                </div>
                <div>Returns: {entry.returnCount}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Note */}
      <div className="space-y-2">
        <Label>Note (optional)</Label>
        <Textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Any additional notes..."
          maxLength={500}
          rows={2}
        />
      </div>

      <div className=" flex items-center justify-center">
        {/* Generate button */}
        {!calculatedResult && (
          <Button
            onClick={handleGenerate}
            disabled={generating}
            className="w-fit mx-auto bg-emerald-600 hover:bg-emerald-700 text-white"
            size="lg"
          >
            {generating ? (
              <FaSpinner className="h-4 w-4 animate-spin " />
            ) : (
              <Calculator className="h-4 w-4 " />
            )}
            Generate Incentive Report
          </Button>
        )}
      </div>

      {/* Calculation results */}
      {calculatedResult && (
        <>
          {/* Per-entry breakdowns */}
          {calculatedResult.entries.map((entry, idx) => (
            <div key={idx} className="rounded-lg border p-4 bg-white">
              <h3 className="font-semibold mb-1 text-sm flex items-center gap-2">
                <span>Entry {idx + 1}:</span>
                <span
                  className={cn(
                    "px-1.5 py-0.5 rounded text-xs font-medium",
                    entry.config_snapshot.agent_type === "CS"
                      ? "bg-blue-100 text-blue-700"
                      : "bg-purple-100 text-purple-700",
                  )}
                >
                  {entry.config_snapshot.agent_type}
                </span>
                <span>{entry.config_snapshot.config_name}</span>
              </h3>
              <p className="text-xs text-muted-foreground mb-3">
                {format(new Date(entry.date_from), "MMM dd")} —{" "}
                {format(new Date(entry.date_to), "MMM dd, yyyy")} | Orders:{" "}
                {entry.manual_data.total_orders} | Sales:{" "}
                {formatCurrency(entry.manual_data.total_sales_amount)} |
                Returns: {entry.manual_data.return_count}
              </p>
              <div className="space-y-1.5 text-sm">
                {entry.calculated_result.breakdown.map((b, bIdx) => (
                  <div
                    key={bIdx}
                    className="flex justify-between items-start gap-2 py-1 border-b border-dashed last:border-0"
                  >
                    <div className="flex-1">
                      <div className="font-medium text-foreground text-xs">
                        {b.step}. {b.description}
                      </div>
                      {b.calculation && (
                        <div className="text-muted-foreground/80 text-xs mt-0.5">
                          {b.calculation}
                        </div>
                      )}
                    </div>
                    <div className="font-mono text-right whitespace-nowrap font-medium text-xs">
                      {b.result}
                    </div>
                  </div>
                ))}
              </div>
              <div className="text-right mt-2 pt-2 border-t text-sm font-semibold">
                Net Incentive:{" "}
                {formatCurrency(entry.calculated_result.net_incentive)}
              </div>
            </div>
          ))}

          {/* Combined summary card */}
          <div className="rounded-lg border-2 border-emerald-200 p-4 bg-emerald-50/50">
            <h3 className="font-semibold mb-3 text-sm">Combined Summary</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Total Incentive Earned
                </span>
                <span className="font-medium text-green-600">
                  +
                  {formatCurrency(
                    calculatedResult.summary.total_incentive_earned,
                  )}
                </span>
              </div>
              {calculatedResult.summary.total_penalty > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Penalty</span>
                  <span className="font-medium text-red-600">
                    -{formatCurrency(calculatedResult.summary.total_penalty)}
                  </span>
                </div>
              )}
              {calculatedResult.summary.total_shipping_deduction > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    Total Shipping Deduction
                  </span>
                  <span className="font-medium text-red-600">
                    -
                    {formatCurrency(
                      calculatedResult.summary.total_shipping_deduction,
                    )}
                  </span>
                </div>
              )}
              <div className="flex justify-between border-t pt-2">
                <span className="text-muted-foreground">
                  Total Net Incentive
                </span>
                <span className="font-semibold">
                  {formatCurrency(calculatedResult.summary.total_net_incentive)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Basic Salary</span>
                <span className="font-medium">
                  {formatCurrency(Number(basicSalary))}
                </span>
              </div>
              <div className="flex justify-between border-t-2 border-emerald-300 pt-2">
                <span className="font-bold text-base">Gross Pay</span>
                <span className="font-bold text-base text-emerald-700">
                  {formatCurrency(calculatedResult.summary.gross_pay)}
                </span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-2">
            <Button
              variant="default"
              onClick={handlePrint}
              className="flex-1 min-w-[120px]"
            >
              <Printer className="h-4 w-4 " />
              Print / PDF
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving || saved}
              className="flex-1 min-w-[120px] bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {saving ? (
                <FaSpinner className="h-4 w-4 animate-spin " />
              ) : (
                <Save className="h-4 w-4 " />
              )}
              {saved ? "Saved ✓" : "Save to History"}
            </Button>
            <Button
              variant="destructive"
              onClick={handleReset}
              className="flex-1 min-w-[120px] "
            >
              <RotateCcw className="h-4 w-4 " />
              Reset
            </Button>
          </div>

          {saved && (
            <div className="text-center">
              <Button
                variant="link"
                onClick={() =>
                  router.push("/admin/agent-incentive/reports/manual/history")
                }
                className="text-emerald-700"
              >
                View Saved History →
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );

  return (
    <div className="space-y-4 ">
      <div className="flex items-center gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">
            Manual Incentive Report
          </h1>
          <p className="text-gray-500 text-sm">
            Create incentive calculation with multiple configs per date range
          </p>
        </div>
      </div>

      <Card className="bg-gradient-to-br from-emerald-50 to-white shadow-none">
        <CardHeader className="pb-4">{renderStepIndicator()}</CardHeader>
        <CardContent className="space-y-6">
          {currentStep === 1 && renderStep1()}
          {currentStep === 2 && renderStep2()}
          {currentStep === 3 && renderStep3()}
          {currentStep === 4 && renderStep4()}

          {/* Navigation buttons (not shown on step 4 if result generated) */}
          {!(currentStep === 4 && calculatedResult) && (
            <div className="flex justify-between pt-2">
              <Button
                variant="outline"
                onClick={handleBack}
                disabled={currentStep === 1}
              >
                <ArrowLeft className="h-4 w-4 mr-1" />
                Back
              </Button>
              {currentStep < 4 && (
                <Button
                  onClick={handleNext}
                  disabled={!canProceed(currentStep)}
                >
                  Next
                  <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
