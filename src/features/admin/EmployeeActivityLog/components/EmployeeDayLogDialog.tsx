"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Clock,
  LogIn,
  LogOut,
  Timer,
  Calendar,
  User,
  Activity,
  RefreshCw,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import type { DateRange } from "react-day-picker";
import { DatePickerWithRange } from "@/components/Shared/DatePickerWithRange";

import {
  IEmployeeDayLogSummary,
  IEmployeeDaySession,
} from "../types/employeeDayLog.types";
import { Employee } from "../types/employeeActivity.type";

interface EmployeeDayLogDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employees: Employee[];
}

export function EmployeeDayLogDialog({
  open,
  onOpenChange,
  employees,
}: EmployeeDayLogDialogProps) {
  const [selectedEmployee, setSelectedEmployee] = useState<string>("all");
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [dayLogs, setDayLogs] = useState<IEmployeeDayLogSummary[]>([]);
  const [loading, setLoading] = useState(false);

  // Format duration from minutes to readable format
  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  // Format time to readable format (12-hour Bangladesh format)
  const formatTime = (timeString: string) => {
    const date = new Date(timeString);
    return date
      .toLocaleString("en-US", {
        timeZone: "Asia/Dhaka",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      })
      .toLowerCase();
  };

  // Get session status color
  const getSessionStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800";
      case "active":
        return "bg-blue-100 text-blue-800";
      case "incomplete":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  // Fetch day logs
  const fetchDayLogs = async () => {
    if (!selectedEmployee || selectedEmployee === "all") {
      return;
    }

    setLoading(true);
    try {
      const params = new URLSearchParams({
        admin_id: selectedEmployee,
      });

      if (dateRange?.from && dateRange?.to) {
        params.append("start_date", dateRange.from.toISOString());
        params.append("end_date", dateRange.to.toISOString());
      } else {
        // Use single date
        const startOfDay = new Date(selectedDate);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(selectedDate);
        endOfDay.setHours(23, 59, 59, 999);

        params.append("start_date", startOfDay.toISOString());
        params.append("end_date", endOfDay.toISOString());
      }

      const response = await fetch(`/api/admin/employee-day-logs?${params}`);
      const data = await response.json();

      if (data.success) {
        setDayLogs(data.data);
      }
    } catch (error) {
      console.error("Failed to fetch day logs:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Employee Day Logs
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Filters */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Filters</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col gap-4 md:flex-row md:items-end">
                <div className="flex-1">
                  <label className="text-sm font-medium mb-2 block">
                    Select Employee
                  </label>
                  <Select
                    value={selectedEmployee}
                    onValueChange={setSelectedEmployee}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select an employee" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Employees</SelectItem>
                      {employees.map((emp) => (
                        <SelectItem key={emp._id} value={emp._id}>
                          <div className="flex items-center space-x-2">
                            <span>{emp.name || emp.email}</span>
                            <Badge variant="outline" className="text-xs">
                              {emp.role}
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex-1">
                  <label className="text-sm font-medium mb-2 block">
                    Date Range (Optional)
                  </label>
                  <DatePickerWithRange
                    date={dateRange}
                    setDate={setDateRange}
                  />
                </div>

                <div className="flex-1">
                  <label className="text-sm font-medium mb-2 block">
                    Single Date (Default: Today)
                  </label>
                  <DatePicker
                    date={selectedDate}
                    setDate={(date: Date | undefined) => {
                      if (date) {
                        setSelectedDate(date);
                      }
                    }}
                  />
                </div>

                <Button
                  onClick={fetchDayLogs}
                  disabled={
                    loading || !selectedEmployee || selectedEmployee === "all"
                  }
                  className="min-w-[120px]"
                >
                  {loading ? (
                    <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Activity className="h-4 w-4 mr-2" />
                  )}
                  {loading ? "Loading..." : "Get Logs"}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Results */}
          {dayLogs.length > 0 && (
            <div className="space-y-4">
              {dayLogs.map((dayLog) => (
                <Card key={`${dayLog.employee._id}-${dayLog.date}`}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage
                            src={dayLog.employee.image || "/placeholder.svg"}
                            alt={dayLog.employee.name}
                          />
                          <AvatarFallback>
                            {dayLog.employee.name.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h3 className="font-semibold">
                            {dayLog.employee.name}
                          </h3>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs">
                              {dayLog.employee.role}
                            </Badge>
                            <span className="text-sm text-muted-foreground">
                              {format(
                                new Date(dayLog.date),
                                "EEEE, MMMM dd, yyyy"
                              )}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-primary">
                          {formatDuration(dayLog.totalWorkingMinutes)}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          Total Working Time
                        </div>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent>
                    {/* Summary Stats */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                      <div className="text-center p-3 bg-muted/50 rounded-lg">
                        <div className="text-lg font-semibold text-green-600">
                          {dayLog.firstLoginTime
                            ? formatTime(dayLog.firstLoginTime)
                            : "N/A"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          First Login
                        </div>
                      </div>
                      <div className="text-center p-3 bg-muted/50 rounded-lg">
                        <div className="text-lg font-semibold text-red-600">
                          {dayLog.lastLogoutTime
                            ? formatTime(dayLog.lastLogoutTime)
                            : dayLog.isCurrentlyActive
                            ? "Still Active"
                            : "N/A"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Last Logout
                        </div>
                      </div>
                      <div className="text-center p-3 bg-muted/50 rounded-lg">
                        <div className="text-lg font-semibold">
                          {dayLog.totalSessions}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Sessions
                        </div>
                      </div>
                      <div className="text-center p-3 bg-muted/50 rounded-lg">
                        <div className="text-lg font-semibold">
                          {formatDuration(dayLog.stats.averageSessionDuration)}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Avg Session
                        </div>
                      </div>
                    </div>

                    {/* Sessions */}
                    <div className="space-y-3">
                      <h4 className="font-medium flex items-center gap-2">
                        <Timer className="h-4 w-4" />
                        Sessions ({dayLog.sessions.length})
                      </h4>
                      {dayLog.sessions.map((session) => (
                        <div
                          key={session.sessionId}
                          className="border rounded-lg p-4 space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Badge
                                className={cn(
                                  "text-xs",
                                  getSessionStatusColor(session.status)
                                )}
                              >
                                {session.status}
                              </Badge>
                              <span className="text-sm text-muted-foreground">
                                {formatDuration(session.duration)}
                              </span>
                            </div>
                            <div className="flex items-center gap-4 text-sm">
                              <div className="flex items-center gap-1 text-green-600">
                                <LogIn className="h-3 w-3" />
                                {formatTime(session.loginTime)}
                              </div>
                              {session.logoutTime && (
                                <div className="flex items-center gap-1 text-red-600">
                                  <LogOut className="h-3 w-3" />
                                  {formatTime(session.logoutTime)}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="text-xs text-muted-foreground">
                            <span>IP: {session.ipAddress}</span>
                            <span className="mx-2">•</span>
                            <span>
                              Device: {session.deviceInfo.type}
                              {session.deviceInfo.brand &&
                                ` (${session.deviceInfo.brand})`}
                            </span>
                            {session.locationInfo?.city && (
                              <>
                                <span className="mx-2">•</span>
                                <span>
                                  Location: {session.locationInfo.city}
                                  {session.locationInfo.country &&
                                    `, ${session.locationInfo.country}`}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {loading && (
            <div className="text-center py-8">
              <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4" />
              <p>Loading employee day logs...</p>
            </div>
          )}

          {!loading && dayLogs.length === 0 && selectedEmployee !== "all" && (
            <div className="text-center py-8">
              <Calendar className="h-8 w-8 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">
                No activity found for the selected date and employee.
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
