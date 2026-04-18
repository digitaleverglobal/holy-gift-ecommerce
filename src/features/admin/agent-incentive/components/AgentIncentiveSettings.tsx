"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "sonner";
import { Trash2, Info } from "lucide-react";
import { agentConfigSchema } from "../lib/validations";
import { formatCurrency } from "../lib/utils";
import Pagination from "@/components/Shared/Pagination";
import { Skeleton } from "@/components/ui/skeleton";
import CalculationGuideModal from "./CalculationGuideModal";
import type { IAgentConfig } from "../types/agent.types";
import { FaSpinner } from "react-icons/fa";

interface Admin {
  _id: string;
  name: string;
  email: string;
  current_agent_type?: "CS" | "TS";
  agent_status?: "active" | "inactive";
  basic_salary?: number;
  current_config?: {
    _id: string;
    config_name: string;
    agent_type: string;
  } | null;
}

export default function AgentIncentiveSettings() {
  const [activeTab, setActiveTab] = useState("cs-config");
  const [loading, setLoading] = useState(false);
  const [csConfigs, setCsConfigs] = useState<IAgentConfig[]>([]);
  const [tsConfigs, setTsConfigs] = useState<IAgentConfig[]>([]);
  const [agents, setAgents] = useState<Admin[]>([]);

  // Agent Roles table pagination
  const [agentsPage, setAgentsPage] = useState(1);
  const [agentsPageSize, setAgentsPageSize] = useState(10);
<<<<<<< HEAD
  const AGENTS_PAGE_SIZE_OPTIONS = [10, 20, 50];
  const agentsTotalPages = Math.max(
    1,
    Math.ceil(agents.length / agentsPageSize),
  );
  useEffect(() => {
    if (agents.length > 0 && agentsPage > agentsTotalPages) {
      setAgentsPage(1);
    }
  }, [agents.length, agentsPage, agentsTotalPages]);
=======
  const [agentSearch, setAgentSearch] = useState("");
  const AGENTS_PAGE_SIZE_OPTIONS = [10, 20, 50];

  const filteredAgents = agents.filter((agent) => {
    if (!agentSearch.trim()) return true;
    const q = agentSearch.toLowerCase();
    return (
      agent.name?.toLowerCase().includes(q) ||
      agent.email?.toLowerCase().includes(q)
    );
  });

  const agentsTotalPages = Math.max(
    1,
    Math.ceil(filteredAgents.length / agentsPageSize),
  );
  useEffect(() => {
    setAgentsPage(1);
  }, [agentSearch]);
  useEffect(() => {
    if (filteredAgents.length > 0 && agentsPage > agentsTotalPages) {
      setAgentsPage(1);
    }
  }, [filteredAgents.length, agentsPage, agentsTotalPages]);
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f

  // Dialog state for config selection
  const [isConfigDialogOpen, setIsConfigDialogOpen] = useState(false);
  const [selectedAgentId, setSelectedAgentId] = useState<string>("");
  const [selectedAgentType, setSelectedAgentType] = useState<"CS" | "TS">("CS");
  const [availableConfigs, setAvailableConfigs] = useState<IAgentConfig[]>([]);
  const [selectedConfigId, setSelectedConfigId] = useState<string>("");
  const [loadingConfigs, setLoadingConfigs] = useState(false);

  // Calculation guide modal state
  const [isCalcGuideOpen, setIsCalcGuideOpen] = useState(false);

  // Form validation errors
  const [csErrors, setCsErrors] = useState<Record<string, string>>({});
  const [tsErrors, setTsErrors] = useState<Record<string, string>>({});

  // CS Form State
  const [csFormData, setCsFormData] = useState({
    config_name: "",
    incentive_type: "percentage" as "percentage" | "flat",
    incentive_value: "",
    target_orders: "",
    target_sales_amount: "",
    shipping_deduction: "",
    return_limit: "",
    penalty_per_parcel: "",
  });

  // TS Form State
  const [tsFormData, setTsFormData] = useState({
    config_name: "",
    incentive_type: "percentage" as "percentage" | "flat",
    incentive_value: "",
    target_orders: "",
    target_sales_amount: "",
    shipping_deduction: "",
    return_limit: "",
    penalty_per_parcel: "",
  });

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    await Promise.all([fetchCSConfigs(), fetchTSConfigs(), fetchAgents()]);
  };

  const fetchCSConfigs = async () => {
    try {
      const res = await fetch(
        "/api/admin/agent-incentive/config?agent_type=CS",
      );
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setCsConfigs(data.data);
      }
    } catch (error) {
      console.error("Error fetching CS configs:", error);
    }
  };

  const fetchTSConfigs = async () => {
    try {
      const res = await fetch(
        "/api/admin/agent-incentive/config?agent_type=TS",
      );
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setTsConfigs(data.data);
      }
    } catch (error) {
      console.error("Error fetching TS configs:", error);
    }
  };

  const fetchAgents = async () => {
    try {
      const res = await fetch("/api/admin/admins?limit=100");
      const response = await res.json();
      if (
        response.success &&
        response.data &&
        Array.isArray(response.data.users)
      ) {
        // Fetch role history with config for each agent
        const agentsWithConfig = await Promise.all(
          response.data.users.map(async (agent: Admin) => {
            if (agent.current_agent_type) {
              try {
                const roleRes = await fetch(
                  `/api/admin/agent-incentive/role?admin_id=${agent._id}`,
                );
                const roleData = await roleRes.json();
                if (roleData.success && roleData.data?.config_id) {
                  agent.current_config = {
                    _id: roleData.data.config_id._id,
                    config_name: roleData.data.config_id.config_name,
                    agent_type: roleData.data.config_id.agent_type,
                  };
                }
              } catch (error) {
                console.error(
                  `Error fetching config for agent ${agent._id}:`,
                  error,
                );
              }
            }
            return agent;
          }),
        );
        setAgents(agentsWithConfig);
      }
    } catch (error) {
      console.error("Error fetching agents:", error);
    }
  };

  const handleCreateCSConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setCsErrors({});

    // Zod validation
    const result = agentConfigSchema.safeParse(csFormData);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        const key = issue.path[0] as string;
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      });
      setCsErrors(fieldErrors);
      toast.error("Form has errors, please fill all fields correctly");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/admin/agent-incentive/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          config_name: csFormData.config_name,
          agent_type: "CS",
          monthly_target: {
            confirmed_orders: parseInt(csFormData.target_orders) || 0,
            sales_amount: parseFloat(csFormData.target_sales_amount) || 0,
          },
          incentive: {
            type: csFormData.incentive_type,
            value: parseFloat(csFormData.incentive_value),
          },
          return_limit: {
            max_percentage: parseFloat(csFormData.return_limit) || 10,
            penalty_per_parcel: parseFloat(csFormData.penalty_per_parcel) || 0,
          },
          shipping_deduction_per_order:
            parseFloat(csFormData.shipping_deduction) || 0,
          status: "active",
        }),
      });

      const data = await res.json();
      if (data.success) {
        toast.success("CS configuration created successfully");
        setCsFormData({
          config_name: "",
          incentive_type: "percentage",
          incentive_value: "",
          target_orders: "",
          target_sales_amount: "",
          shipping_deduction: "",
          return_limit: "",
          penalty_per_parcel: "",
        });
        fetchCSConfigs();
      } else {
        toast.error(data.error || "Failed to create configuration");
      }
    } catch (error) {
      toast.error("Error creating configuration");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTSConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setTsErrors({});

    // Zod validation
    const result = agentConfigSchema.safeParse(tsFormData);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        const key = issue.path[0] as string;
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      });
      setTsErrors(fieldErrors);
      toast.error("Form has errors, please fill all fields correctly");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/admin/agent-incentive/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          config_name: tsFormData.config_name,
          agent_type: "TS",
          monthly_target: {
            confirmed_orders: parseInt(tsFormData.target_orders) || 0,
            sales_amount: parseFloat(tsFormData.target_sales_amount) || 0,
          },
          incentive: {
            type: tsFormData.incentive_type,
            value: parseFloat(tsFormData.incentive_value),
          },
          return_limit: {
            max_percentage: parseFloat(tsFormData.return_limit) || 10,
            penalty_per_parcel: parseFloat(tsFormData.penalty_per_parcel) || 0,
          },
          shipping_deduction_per_order:
            parseFloat(tsFormData.shipping_deduction) || 0,
          status: "active",
        }),
      });

      const data = await res.json();
      if (data.success) {
        toast.success("TS configuration created successfully");
        setTsFormData({
          config_name: "",
          incentive_type: "percentage",
          incentive_value: "",
          target_orders: "",
          target_sales_amount: "",
          shipping_deduction: "",
          return_limit: "",
          penalty_per_parcel: "",
        });
        fetchTSConfigs();
      } else {
        toast.error(data.error || "Failed to create configuration");
      }
    } catch (error) {
      toast.error("Error creating configuration");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteConfig = async (configId: string) => {
    if (!confirm("Are you sure you want to delete this configuration?")) {
      return;
    }

    try {
      const res = await fetch(
        `/api/admin/agent-incentive/config?config_id=${configId}`,
        {
          method: "DELETE",
        },
      );

      const data = await res.json();
      if (data.success) {
        toast.success("Configuration deleted successfully");
        fetchAllData();
      } else {
        toast.error(data.error || "Failed to delete configuration");
      }
    } catch (error) {
      toast.error("Error deleting configuration");
      console.error(error);
    }
  };

  const handleAssignRole = async (adminId: string, agentType: "CS" | "TS") => {
    // Check if agent has salary set
    const agent = agents.find((a) => a._id === adminId);
    if (!agent?.basic_salary || agent.basic_salary === 0) {
      toast.error("Please add agent salary first");
      return;
    }

    // Set dialog state and fetch active configs for this agent type
    setSelectedAgentId(adminId);
    setSelectedAgentType(agentType);
    setSelectedConfigId("");
    setIsConfigDialogOpen(true);

    // Fetch active configs
    setLoadingConfigs(true);
    try {
      const res = await fetch(
        `/api/admin/agent-incentive/config?agent_type=${agentType}`,
      );
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        const activeConfigs = data.data.filter(
          (config: IAgentConfig) => config.status === "active",
        );
        setAvailableConfigs(activeConfigs);

        // Auto-select first config if only one exists
        if (activeConfigs.length === 1) {
          setSelectedConfigId(activeConfigs[0]._id);
        }
      } else {
        toast.error("Failed to load configurations");
        setIsConfigDialogOpen(false);
      }
    } catch (error) {
      toast.error("Error loading configurations");
      console.error(error);
      setIsConfigDialogOpen(false);
    } finally {
      setLoadingConfigs(false);
    }
  };

  const confirmAssignRole = async () => {
    if (!selectedConfigId) {
      toast.error("Please select a configuration");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/admin/agent-incentive/role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          admin_id: selectedAgentId,
          agent_type: selectedAgentType,
          config_id: selectedConfigId,
        }),
      });

      const data = await res.json();
      if (data.success) {
        toast.success(`Role assigned successfully`);
        setIsConfigDialogOpen(false);
        fetchAgents();
      } else {
        toast.error(data.error || "Failed to assign role");
      }
    } catch (error) {
      toast.error("Error assigning role");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleUnassignRole = async (adminId: string) => {
    if (!confirm("Are you sure you want to unassign this agent?")) {
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/agent-incentive/role?admin_id=${adminId}`,
        {
          method: "DELETE",
        },
      );

      const data = await res.json();
      if (data.success) {
        toast.success("Agent unassigned successfully");
        fetchAgents();
      } else {
        toast.error(data.error || "Failed to unassign agent");
      }
    } catch (error) {
      toast.error("Error unassigning agent");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="">
      <div className="mb-4">
        <h1 className="text-2xl font-semibold">Agent Incentive Settings</h1>
        <p className="text-gray-600 mt-1">
          Manage agent configurations and role assignments
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid md:w-1/2 md:mx-auto md:mb-2 grid-cols-3">
          <TabsTrigger
            className="cursor-pointer data-[state=active]:bg-emerald-500 data-[state=active]:text-white"
            value="cs-config"
          >
            CS Configuration
          </TabsTrigger>
          <TabsTrigger
            className="cursor-pointer data-[state=active]:bg-emerald-500 data-[state=active]:text-white"
            value="ts-config"
          >
            TS Configuration
          </TabsTrigger>
          <TabsTrigger
            className="cursor-pointer data-[state=active]:bg-emerald-500 data-[state=active]:text-white"
            value="agent-roles"
          >
            Agent Roles
          </TabsTrigger>
        </TabsList>

        {/* CS Configuration Tab */}
        <TabsContent value="cs-config" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <CardTitle>Create CS Configuration</CardTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsCalcGuideOpen(true)}
                className="gap-2"
              >
                <Info className="h-4 w-4" />
                See Calculation Breakdown
              </Button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateCSConfig} className="space-y-4">
<<<<<<< HEAD
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-md text-sm text-amber-800">
                  <strong>Note:</strong> Target Orders অথবা Target Sales Amount
                  — যেকোনো একটি সেট করুন। যদি Target Orders দেওয়া হয়, সেটি
                  priority পাবে।
=======
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-md text-sm text-blue-800">
                  <strong>Note:</strong> Target Orders এবং Target Sales Amount উভয়ই optional। যদি কোনোটি সেট না করা হয়, তাহলে CS set করার পর থেকে সমস্ত confirmed orders-এর উপর incentive calculate হবে। যদি Target Orders দেওয়া হয়, সেটি priority পাবে।
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 ">
                  <div className="space-y-2 md:col-span-2 lg:col-span-3">
                    <Label htmlFor="cs-config-name">Configuration Name *</Label>
                    <Input
                      id="cs-config-name"
                      placeholder="e.g., Standard CS Plan"
                      value={csFormData.config_name}
                      onChange={(e) =>
                        setCsFormData({
                          ...csFormData,
                          config_name: e.target.value,
                        })
                      }
                    />
                    {csErrors.config_name && (
                      <p className="text-sm text-red-500">
                        {csErrors.config_name}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="cs-target-orders">Target Orders</Label>
                    <Input
                      id="cs-target-orders"
                      type="number"
                      placeholder="e.g., 100"
                      value={csFormData.target_orders}
                      onChange={(e) =>
                        setCsFormData({
                          ...csFormData,
                          target_orders: e.target.value,
                          target_sales_amount: e.target.value
                            ? ""
                            : csFormData.target_sales_amount,
                        })
                      }
                    />
                    {csErrors.target_orders && (
                      <p className="text-sm text-red-500">
                        {csErrors.target_orders}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="cs-target-sales">
                      Target Sales Amount (৳)
                    </Label>
                    <Input
                      id="cs-target-sales"
                      type="number"
                      placeholder="e.g., 20000"
                      value={csFormData.target_sales_amount}
                      onChange={(e) =>
                        setCsFormData({
                          ...csFormData,
                          target_sales_amount: e.target.value,
                          target_orders: e.target.value
                            ? ""
                            : csFormData.target_orders,
                        })
                      }
                      disabled={!!csFormData.target_orders}
                    />
                    {csErrors.target_sales_amount && (
                      <p className="text-sm text-red-500">
                        {csErrors.target_sales_amount}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="cs-incentive-type">Incentive Type *</Label>
                    <Select
                      value={csFormData.incentive_type}
                      onValueChange={(value: "percentage" | "flat") =>
                        setCsFormData({ ...csFormData, incentive_type: value })
                      }
                    >
                      <SelectTrigger id="cs-incentive-type" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="percentage">
                          Percentage (%)
                        </SelectItem>
                        <SelectItem value="flat">Flat Amount (৳)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="cs-incentive-value">
                      Incentive Value *{" "}
                      {csFormData.incentive_type === "percentage"
                        ? "(%)"
                        : "(৳)"}
                    </Label>
                    <Input
                      id="cs-incentive-value"
                      type="number"
                      step="0.01"
                      placeholder={
                        csFormData.incentive_type === "percentage"
                          ? "e.g., 5"
                          : "e.g., 500"
                      }
                      value={csFormData.incentive_value}
                      onChange={(e) =>
                        setCsFormData({
                          ...csFormData,
                          incentive_value: e.target.value,
                        })
                      }
                    />
                    {csErrors.incentive_value && (
                      <p className="text-sm text-red-500">
                        {csErrors.incentive_value}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="cs-shipping">Shipping Deduction (৳)</Label>
                    <Input
                      id="cs-shipping"
                      type="number"
                      step="0.01"
                      placeholder="e.g., 130"
                      value={csFormData.shipping_deduction}
                      onChange={(e) =>
                        setCsFormData({
                          ...csFormData,
                          shipping_deduction: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="cs-return-limit">Return Limit (%)</Label>
                    <Input
                      id="cs-return-limit"
                      type="number"
                      step="0.01"
                      placeholder="e.g., 10"
                      value={csFormData.return_limit}
                      onChange={(e) =>
                        setCsFormData({
                          ...csFormData,
                          return_limit: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="cs-penalty">Penalty per Parcel (৳)</Label>
                    <Input
                      id="cs-penalty"
                      type="number"
                      step="0.01"
                      placeholder="e.g., 50"
                      value={csFormData.penalty_per_parcel}
                      onChange={(e) =>
                        setCsFormData({
                          ...csFormData,
                          penalty_per_parcel: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button type="submit" disabled={loading}>
                    {loading && (
                      <FaSpinner className="h-4 w-4 rounded animate-spin shrink-0" />
                    )}
                    Create CS Configuration
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>CS Configurations</CardTitle>
            </CardHeader>
            <CardContent>
              {csConfigs.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No CS configurations found. Create one to get started.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Config Name</TableHead>
                      <TableHead>Target Orders</TableHead>
                      <TableHead>Target Sales (৳)</TableHead>
                      <TableHead>Incentive</TableHead>
                      <TableHead>Shipping Deduction</TableHead>
                      <TableHead>Return Limit</TableHead>
                      <TableHead>Penalty</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {csConfigs.map((config) => (
                      <TableRow key={config._id.toString()}>
                        <TableCell className="font-medium">
                          {config.config_name}
                        </TableCell>
                        <TableCell>
                          {config.monthly_target.confirmed_orders}
                        </TableCell>
                        <TableCell>
                          ৳{config.monthly_target.sales_amount.toLocaleString()}
                        </TableCell>
                        <TableCell>
                          {config.incentive.value}
                          {config.incentive.type === "percentage" ? "%" : "৳"}
                        </TableCell>
                        <TableCell>
                          ৳{config.shipping_deduction_per_order}
                        </TableCell>
                        <TableCell>
                          {config.return_limit.max_percentage}%
                        </TableCell>
                        <TableCell>
                          ৳{config.return_limit.penalty_per_parcel}
                        </TableCell>
                        <TableCell>
                          <span
                            className={`px-2 py-1 rounded text-xs ${
                              config.status === "active"
                                ? "bg-green-100 text-green-700"
                                : "bg-gray-100 text-gray-700"
                            }`}
                          >
                            {config.status}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() =>
                              handleDeleteConfig(config._id.toString())
                            }
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TS Configuration Tab */}
        <TabsContent value="ts-config" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div>
                <CardTitle>Create TS Configuration</CardTitle>
                <p className="text-sm text-gray-600 mt-1">
                  Note: Basic salary is set per admin, not per configuration
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsCalcGuideOpen(true)}
                className="gap-2"
              >
                <Info className="h-4 w-4" />
                See Calculation Breakdown
              </Button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateTSConfig} className="space-y-4">
<<<<<<< HEAD
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-md text-sm text-amber-800">
                  <strong>Note:</strong> Target Orders অথবা Target Sales Amount
                  — যেকোনো একটি সেট করুন। যদি Target Orders দেওয়া হয়, সেটি
                  priority পাবে।
=======
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-md text-sm text-blue-800">
                  <strong>Note:</strong> Target Orders এবং Target Sales Amount উভয়ই optional। যদি কোনোটি সেট না করা হয়, তাহলে TS set করার পর থেকে সমস্ত confirmed orders-এর উপর incentive calculate হবে। যদি Target Orders দেওয়া হয়, সেটি priority পাবে।
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 ">
                  <div className="space-y-2 md:col-span-2 lg:col-span-3">
                    <Label htmlFor="ts-config-name">Configuration Name *</Label>
                    <Input
                      id="ts-config-name"
                      placeholder="e.g., Standard TS Plan"
                      value={tsFormData.config_name}
                      onChange={(e) =>
                        setTsFormData({
                          ...tsFormData,
                          config_name: e.target.value,
                        })
                      }
                    />
                    {tsErrors.config_name && (
                      <p className="text-sm text-red-500">
                        {tsErrors.config_name}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="ts-target-orders">Target Orders</Label>
                    <Input
                      id="ts-target-orders"
                      type="number"
                      placeholder="e.g., 150"
                      value={tsFormData.target_orders}
                      onChange={(e) =>
                        setTsFormData({
                          ...tsFormData,
                          target_orders: e.target.value,
                          target_sales_amount: e.target.value
                            ? ""
                            : tsFormData.target_sales_amount,
                        })
                      }
                    />
                    {tsErrors.target_orders && (
                      <p className="text-sm text-red-500">
                        {tsErrors.target_orders}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="ts-target-sales">
                      Target Sales Amount (৳)
                    </Label>
                    <Input
                      id="ts-target-sales"
                      type="number"
                      placeholder="e.g., 50000"
                      value={tsFormData.target_sales_amount}
                      onChange={(e) =>
                        setTsFormData({
                          ...tsFormData,
                          target_sales_amount: e.target.value,
                          target_orders: e.target.value
                            ? ""
                            : tsFormData.target_orders,
                        })
                      }
                      disabled={!!tsFormData.target_orders}
                    />
                    {tsErrors.target_sales_amount && (
                      <p className="text-sm text-red-500">
                        {tsErrors.target_sales_amount}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="ts-incentive-type">Incentive Type *</Label>
                    <Select
                      value={tsFormData.incentive_type}
                      onValueChange={(value: "percentage" | "flat") =>
                        setTsFormData({ ...tsFormData, incentive_type: value })
                      }
                    >
                      <SelectTrigger id="ts-incentive-type" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="percentage">
                          Percentage (%)
                        </SelectItem>
                        <SelectItem value="flat">Flat Amount (৳)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="ts-incentive-value">
                      Incentive Value *{" "}
                      {tsFormData.incentive_type === "percentage"
                        ? "(%)"
                        : "(৳)"}
                    </Label>
                    <Input
                      id="ts-incentive-value"
                      type="number"
                      step="0.01"
                      placeholder={
                        tsFormData.incentive_type === "percentage"
                          ? "e.g., 5"
                          : "e.g., 500"
                      }
                      value={tsFormData.incentive_value}
                      onChange={(e) =>
                        setTsFormData({
                          ...tsFormData,
                          incentive_value: e.target.value,
                        })
                      }
                    />
                    {tsErrors.incentive_value && (
                      <p className="text-sm text-red-500">
                        {tsErrors.incentive_value}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="ts-shipping">Shipping Deduction (৳)</Label>
                    <Input
                      id="ts-shipping"
                      type="number"
                      step="0.01"
                      placeholder="e.g., 130"
                      value={tsFormData.shipping_deduction}
                      onChange={(e) =>
                        setTsFormData({
                          ...tsFormData,
                          shipping_deduction: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="ts-return-limit">Return Limit (%)</Label>
                    <Input
                      id="ts-return-limit"
                      type="number"
                      step="0.01"
                      placeholder="e.g., 10"
                      value={tsFormData.return_limit}
                      onChange={(e) =>
                        setTsFormData({
                          ...tsFormData,
                          return_limit: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="ts-penalty">Penalty per Parcel (৳)</Label>
                    <Input
                      id="ts-penalty"
                      type="number"
                      step="0.01"
                      placeholder="e.g., 50"
                      value={tsFormData.penalty_per_parcel}
                      onChange={(e) =>
                        setTsFormData({
                          ...tsFormData,
                          penalty_per_parcel: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button type="submit" disabled={loading} className="">
                    {loading && (
                      <FaSpinner className="h-4 w-4 rounded animate-spin shrink-0" />
                    )}
                    Create TS Configuration
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>TS Configurations</CardTitle>
            </CardHeader>
            <CardContent>
              {tsConfigs.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No TS configurations found. Create one to get started.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Config Name</TableHead>
                      <TableHead>Target Orders</TableHead>
                      <TableHead>Target Sales (৳)</TableHead>
                      <TableHead>Incentive</TableHead>
                      <TableHead>Shipping Deduction</TableHead>
                      <TableHead>Return Limit</TableHead>
                      <TableHead>Penalty</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tsConfigs.map((config) => (
                      <TableRow key={config._id.toString()}>
                        <TableCell className="font-medium">
                          {config.config_name}
                        </TableCell>
                        <TableCell>
                          {config.monthly_target.confirmed_orders}
                        </TableCell>
                        <TableCell>
                          ৳{config.monthly_target.sales_amount.toLocaleString()}
                        </TableCell>
                        <TableCell>
                          {config.incentive.value}
                          {config.incentive.type === "percentage" ? "%" : "৳"}
                        </TableCell>
                        <TableCell>
                          ৳{config.shipping_deduction_per_order}
                        </TableCell>
                        <TableCell>
                          {config.return_limit.max_percentage}%
                        </TableCell>
                        <TableCell>
                          ৳{config.return_limit.penalty_per_parcel}
                        </TableCell>
                        <TableCell>
                          <span
                            className={`px-2 py-1 rounded text-xs ${
                              config.status === "active"
                                ? "bg-green-100 text-green-700"
                                : "bg-gray-100 text-gray-700"
                            }`}
                          >
                            {config.status}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() =>
                              handleDeleteConfig(config._id.toString())
                            }
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Agent Roles Tab */}
        <TabsContent value="agent-roles" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Assign Agent Roles</CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsCalcGuideOpen(true)}
                  className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                >
                  <Info className="h-4 w-4" />
                  See how incentives are calculated
                </Button>
              </div>
            </CardHeader>
            <CardContent>
<<<<<<< HEAD
              {agents.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No agents found.
=======
              {/* Search box */}
              <div className="mb-4 relative max-w-xs">
                <Input
                  placeholder="Search by name or email..."
                  value={agentSearch}
                  onChange={(e) => setAgentSearch(e.target.value)}
                  className="pl-8"
                />
                <svg
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"
                  />
                </svg>
              </div>
              {filteredAgents.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  {agents.length === 0 ? "No agents found." : "No agents match your search."}
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
                </div>
              ) : (
                <>
                  <Table>
                    <TableHeader className="bg-yellow-50">
                      <TableRow>
                        <TableHead>Agent Details</TableHead>
                        <TableHead>Basic Salary</TableHead>
                        <TableHead>Current Role</TableHead>
                        <TableHead>Selected Configuration</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
<<<<<<< HEAD
                      {agents
=======
                      {filteredAgents
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
                        .slice(
                          (agentsPage - 1) * agentsPageSize,
                          agentsPage * agentsPageSize,
                        )
                        .map((agent) => (
                          <TableRow key={agent._id}>
                            <TableCell>
                              <div>
                                <p className="font-medium">{agent.name}</p>
                                <p className="text-sm text-gray-500">
                                  {agent.email}
                                </p>
                              </div>
                            </TableCell>
                            <TableCell>
                              <span className="font-medium">
                                ৳{agent.basic_salary || 0}
                              </span>
                            </TableCell>
                            <TableCell>
                              {agent.current_agent_type ? (
                                <span
                                  className={`px-2 py-1 rounded text-xs ${
                                    agent.current_agent_type === "CS"
                                      ? "bg-blue-100 text-blue-700"
                                      : "bg-purple-100 text-purple-700"
                                  }`}
                                >
                                  {agent.current_agent_type}
                                </span>
                              ) : (
                                <span className="text-gray-400">
                                  Not Assigned
                                </span>
                              )}
                            </TableCell>
                            <TableCell>
                              {agent.current_config ? (
                                <div>
                                  <p className="font-medium text-sm">
                                    {agent.current_config.config_name}
                                  </p>
                                  <p className="text-xs text-gray-500">
                                    {agent.current_config.agent_type}
                                  </p>
                                </div>
                              ) : (
                                <span className="text-gray-400 text-sm">-</span>
                              )}
                            </TableCell>
                            <TableCell>
                              {agent.agent_status ? (
                                <span
                                  className={`px-2 py-1 rounded text-xs ${
                                    agent.agent_status === "active"
                                      ? "bg-green-100 text-green-700"
                                      : "bg-gray-100 text-gray-700"
                                  }`}
                                >
                                  {agent.agent_status}
                                </span>
                              ) : (
                                <span className="text-gray-400">-</span>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-2 flex-wrap">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    handleAssignRole(agent._id, "CS")
                                  }
                                  disabled={loading}
                                  className="bg-blue-50 hover:bg-blue-100"
                                >
                                  Assign CS
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    handleAssignRole(agent._id, "TS")
                                  }
                                  disabled={loading}
                                  className="bg-purple-50 hover:bg-purple-100"
                                >
                                  Assign TS
                                </Button>
                                {agent.current_agent_type && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                      handleUnassignRole(agent._id)
                                    }
                                    disabled={loading}
                                    className="bg-red-50 hover:bg-red-100 text-red-600"
                                  >
                                    Unassign
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
                    <div className="flex items-center gap-2">
                      <Label className="text-sm text-muted-foreground whitespace-nowrap">
                        Rows per page
                      </Label>
                      <Select
                        value={String(agentsPageSize)}
                        onValueChange={(v) => {
                          setAgentsPageSize(Number(v));
                          setAgentsPage(1);
                        }}
                      >
                        <SelectTrigger className="w-[70px] h-8">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {AGENTS_PAGE_SIZE_OPTIONS.map((n) => (
                            <SelectItem key={n} value={String(n)}>
                              {n}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Pagination
                      pagination={{
                        page: agentsPage,
                        limit: agentsPageSize,
<<<<<<< HEAD
                        total: agents.length,
=======
                        total: filteredAgents.length,
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
                        totalPages: agentsTotalPages,
                      }}
                      currentPage={agentsPage}
                      updateQuery={(key: string, value: string) => {
                        if (key === "page") setAgentsPage(Number(value));
                      }}
                    />
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Configuration Selection Dialog */}
      <Dialog open={isConfigDialogOpen} onOpenChange={setIsConfigDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>
              Select Configuration for {selectedAgentType} Role
            </DialogTitle>
            <DialogDescription>
              Choose which configuration to assign to this agent. Each
              configuration has different incentive rules and targets.
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            {loadingConfigs ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-3 p-4 rounded-lg border-2 border-gray-200"
                  >
                    <Skeleton className="h-4 w-4 rounded-full mt-1 shrink-0" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-5 w-40" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-4 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : availableConfigs.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No active configurations found for {selectedAgentType} role.
                <br />
                Please create a configuration first.
              </div>
            ) : (
              <RadioGroup
                value={selectedConfigId}
                onValueChange={setSelectedConfigId}
              >
                {availableConfigs.map((config) => (
                  <div
                    key={config._id.toString()}
                    className={`flex items-start space-x-3 p-4 rounded-lg border-2 transition-all cursor-pointer ${
                      selectedConfigId === config._id.toString()
                        ? "border-emerald-500 bg-emerald-50"
                        : "border-gray-200 hover:border-emerald-300 hover:bg-gray-50"
                    }`}
                    onClick={() => setSelectedConfigId(config._id.toString())}
                  >
                    <RadioGroupItem
                      value={config._id.toString()}
                      id={config._id.toString()}
                      className="mt-1"
                    />
                    <div className="flex-1">
                      <Label
                        htmlFor={config._id.toString()}
                        className="font-semibold text-base cursor-pointer"
                      >
                        {config.config_name}
                      </Label>
                      <div className="mt-2 space-y-1 text-sm text-gray-600">
                        <div className="flex justify-between">
                          <span>Incentive:</span>
                          <span className="font-medium text-emerald-600">
                            {config.incentive.type === "percentage"
                              ? `${config.incentive.value}%`
                              : formatCurrency(config.incentive.value)}
                            {config.incentive.type === "percentage" &&
                              " of sales"}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Monthly Target:</span>
                          <span className="font-medium">
                            {config.monthly_target.confirmed_orders} orders
                          </span>
                        </div>
                        {selectedAgentType === "TS" &&
                          config.shipping_deduction_per_order > 0 && (
                            <div className="flex justify-between">
                              <span>Shipping Deduction:</span>
                              <span className="font-medium text-orange-600">
                                {formatCurrency(
                                  config.shipping_deduction_per_order,
                                )}
                                /order
                              </span>
                            </div>
                          )}
                        <div className="flex justify-between">
                          <span>Return Limit:</span>
                          <span className="font-medium">
                            {config.return_limit.max_percentage}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </RadioGroup>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsConfigDialogOpen(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              onClick={confirmAssignRole}
              disabled={
                loading || !selectedConfigId || availableConfigs.length === 0
              }
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {loading ? (
                <>
                  <Skeleton className="mr-2 h-4 w-4 rounded shrink-0" />
                  Assigning...
                </>
              ) : (
                "Assign Role"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Calculation Guide Modal */}
      <CalculationGuideModal
        open={isCalcGuideOpen}
        onOpenChange={setIsCalcGuideOpen}
      />
    </div>
  );
}
