"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Loader2, RefreshCw, Search, Shuffle } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface AutoAssignEmployee {
  _id: string;
  name: string;
  email: string;
  phone: string;
  image: string;
  role: string;
  role_name: string;
  is_active: boolean;
  auto_assign_enabled: boolean;
  last_auto_assigned_at: string | null;
  total_auto_assigned: number;
  assigned_today: number;
  in_progress_orders: number;
  in_progress_by_status: Record<string, number>;
}

const API_URL = "/api/admin/order-management/auto-assign";

const formatStatus = (status: string) =>
  status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const formatDateTime = (value: string | null) =>
  value
    ? new Date(value).toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Never";

export function OrderAutoAssignPage() {
  const [employees, setEmployees] = useState<AutoAssignEmployee[]>([]);
  const [statuses, setStatuses] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingIds, setSavingIds] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(API_URL, { cache: "no-store" });
      const json = await res.json();
      if (!json?.success) {
        throw new Error(json?.error?.message || json?.message);
      }
      setEmployees(json.data.employees || []);
      setStatuses(json.data.statuses || []);
    } catch (error: any) {
      toast.error(error?.message || "Failed to load employees");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const updateAutoAssign = async (adminIds: string[], enabled: boolean) => {
    setSavingIds((prev) => [...prev, ...adminIds]);
    try {
      const res = await fetch(API_URL, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminIds, enabled }),
      });
      const json = await res.json();
      if (!json?.success) {
        throw new Error(json?.error?.message || json?.message);
      }
      setEmployees((prev) =>
        prev.map((e) =>
          adminIds.includes(e._id) ? { ...e, auto_assign_enabled: enabled } : e,
        ),
      );
      setSelected([]);
      toast.success(json.message || "Auto-assign updated");
    } catch (error: any) {
      toast.error(error?.message || "Failed to update auto-assign");
    } finally {
      setSavingIds((prev) => prev.filter((id) => !adminIds.includes(id)));
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter((e) =>
      [e.name, e.email, e.phone, e.role_name, e.role].some((v) =>
        v?.toLowerCase().includes(q),
      ),
    );
  }, [employees, search]);

  const enabledEmployees = employees.filter((e) => e.auto_assign_enabled);
  const enabledWorkload = enabledEmployees.reduce(
    (sum, e) => sum + e.in_progress_orders,
    0,
  );
  const selectableIds = filtered.filter((e) => e.is_active).map((e) => e._id);
  const allSelected =
    selectableIds.length > 0 &&
    selectableIds.every((id) => selected.includes(id));

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Auto-assign employees</CardDescription>
            <CardTitle className="text-2xl">
              {enabledEmployees.length}
              <span className="text-sm font-normal text-muted-foreground">
                {" "}
                / {employees.filter((e) => e.is_active).length} active
              </span>
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>
              In-progress orders (auto-assign employees)
            </CardDescription>
            <CardTitle className="text-2xl">{enabledWorkload}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Status</CardDescription>
            <CardTitle className="text-base">
              {enabledEmployees.length > 0 ? (
                <span className="text-green-600">
                  New orders are distributed round robin
                </span>
              ) : (
                <span className="text-muted-foreground">
                  Off - new orders stay unassigned
                </span>
              )}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shuffle className="h-5 w-5" /> Order Auto Assign
          </CardTitle>
          <CardDescription>
            Every newly placed order is assigned to the next enabled employee
            in turn (round robin). In-progress counts include{" "}
            {statuses.map(formatStatus).join(", ") || "-"} orders.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full max-w-xs">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, phone, role..."
                className="pl-8"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchEmployees}
              disabled={loading}
            >
              <RefreshCw
                className={`mr-1 h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            {selected.length > 0 && (
              <>
                <Button
                  size="sm"
                  onClick={() => updateAutoAssign(selected, true)}
                  disabled={savingIds.length > 0}
                >
                  Enable selected ({selected.length})
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => updateAutoAssign(selected, false)}
                  disabled={savingIds.length > 0}
                >
                  Disable selected ({selected.length})
                </Button>
              </>
            )}
          </div>

          <div className="overflow-x-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <Checkbox
                      checked={allSelected}
                      onCheckedChange={(checked) =>
                        setSelected(checked ? selectableIds : [])
                      }
                    />
                  </TableHead>
                  <TableHead>Employee</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Account</TableHead>
                  <TableHead className="text-center">
                    In-progress orders
                  </TableHead>
                  {statuses.map((status) => (
                    <TableHead key={status} className="text-center">
                      {formatStatus(status)}
                    </TableHead>
                  ))}
                  <TableHead className="text-center">Assigned today</TableHead>
                  <TableHead className="text-center">
                    Total auto-assigned
                  </TableHead>
                  <TableHead>Last auto-assigned</TableHead>
                  <TableHead className="text-center">Auto assign</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell
                      colSpan={9 + statuses.length}
                      className="py-10 text-center"
                    >
                      <Loader2 className="mx-auto h-5 w-5 animate-spin" />
                    </TableCell>
                  </TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={9 + statuses.length}
                      className="py-10 text-center text-muted-foreground"
                    >
                      No employees found
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((employee) => {
                    const saving = savingIds.includes(employee._id);
                    return (
                      <TableRow
                        key={employee._id}
                        className={employee.is_active ? "" : "opacity-60"}
                      >
                        <TableCell>
                          <Checkbox
                            disabled={!employee.is_active}
                            checked={selected.includes(employee._id)}
                            onCheckedChange={(checked) =>
                              setSelected((prev) =>
                                checked
                                  ? [...prev, employee._id]
                                  : prev.filter((id) => id !== employee._id),
                              )
                            }
                          />
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Avatar className="h-8 w-8">
                              <AvatarImage src={employee.image} />
                              <AvatarFallback>
                                {(employee.name || employee.email)
                                  .charAt(0)
                                  .toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <div className="font-medium">
                                {employee.name || "-"}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {employee.email}
                              </div>
                              {employee.phone && (
                                <div className="text-xs text-muted-foreground">
                                  {employee.phone}
                                </div>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <span>{employee.role_name || "-"}</span>
                            <Badge variant="outline" className="w-fit capitalize">
                              {employee.role}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell>
                          {employee.is_active ? (
                            <Badge className="bg-green-600">Active</Badge>
                          ) : (
                            <Badge variant="secondary">Inactive</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-center font-semibold">
                          {employee.in_progress_orders}
                        </TableCell>
                        {statuses.map((status) => (
                          <TableCell key={status} className="text-center">
                            {employee.in_progress_by_status[status] || 0}
                          </TableCell>
                        ))}
                        <TableCell className="text-center">
                          {employee.assigned_today}
                        </TableCell>
                        <TableCell className="text-center">
                          {employee.total_auto_assigned}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm">
                          {formatDateTime(employee.last_auto_assigned_at)}
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-2">
                            {saving && (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            )}
                            <Switch
                              checked={employee.auto_assign_enabled}
                              disabled={
                                saving ||
                                (!employee.is_active &&
                                  !employee.auto_assign_enabled)
                              }
                              onCheckedChange={(checked) =>
                                updateAutoAssign([employee._id], checked)
                              }
                            />
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
