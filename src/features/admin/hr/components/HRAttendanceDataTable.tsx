"use client";

import { useState } from "react";
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Calendar,
  Clock,
  LogIn,
  LogOut,
  Timer,
  Activity,
  Coffee,
  User,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { IDailyAttendance, AttendanceStatus } from "../types/hr.types";
import { getFullUrl } from "@/lib/uploadToCloud";

interface HRAttendanceDataTableProps {
  data: IDailyAttendance[];
  loading?: boolean;
}

export function HRAttendanceDataTable({
  data,
  loading = false,
}: HRAttendanceDataTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [sessionDialogOpen, setSessionDialogOpen] = useState(false);
  const [selectedEmployeeSessions, setSelectedEmployeeSessions] = useState<
    any[]
  >([]);

  // Fetch session details for an employee on a specific date
  const fetchSessionDetails = async (employeeId: string, date: string) => {
    try {
      const params = new URLSearchParams({
        admin_id: employeeId,
        start_date: date,
        end_date: date,
      });

      const response = await fetch(
        `/api/admin/hr/sessions/by-employee?${params}`,
      );
      const result = await response.json();

      if (result.success && result.data) {
        setSelectedEmployeeSessions(result.data.sessions || []);
        setSessionDialogOpen(true);
      }
    } catch (error) {
      console.error("Failed to fetch session details:", error);
    }
  };

  // Format duration from minutes to readable format
  const formatDuration = (minutes: number) => {
    const roundedMinutes = Number.isFinite(minutes)
      ? Math.max(0, Math.round(minutes))
      : 0;
    const hours = Math.floor(roundedMinutes / 60);
    const mins = roundedMinutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  // Format time to readable format (12-hour Bangladesh format)
  const formatTime = (timeString: string | null) => {
    if (!timeString) return "N/A";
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

  // Get attendance status badge
  const getStatusBadge = (status: AttendanceStatus) => {
    const statusConfig: Record<
      AttendanceStatus,
      { label: string; className: string }
    > = {
      present: { label: "Present", className: "bg-green-100 text-green-800" },
      absent: { label: "Absent", className: "bg-gray-100 text-gray-800" },
      late: { label: "Late", className: "bg-yellow-100 text-yellow-800" },
      early_leave: {
        label: "Early Leave",
        className: "bg-orange-100 text-orange-800",
      },
      half_day: { label: "Half Day", className: "bg-red-100 text-red-800" },
    };

    const config = statusConfig[status];
    return (
      <Badge className={cn("text-xs", config.className)}>{config.label}</Badge>
    );
  };

  // Get session status badge
  const getSessionStatusBadge = (status: string | null) => {
    if (!status) return null;

    const statusConfig: Record<
      string,
      { label: string; className: string; icon: any }
    > = {
      active: {
        label: "Active",
        className: "bg-green-100 text-green-800",
        icon: Activity,
      },
      paused: {
        label: "Paused",
        className: "bg-yellow-100 text-yellow-800",
        icon: Timer,
      },
      on_break: {
        label: "On Break",
        className: "bg-blue-100 text-blue-800",
        icon: Coffee,
      },
    };

    const config = statusConfig[status];
    const Icon = config.icon;

    return (
      <Badge
        className={cn("text-xs flex items-center gap-1", config.className)}
      >
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const columns: ColumnDef<IDailyAttendance>[] = [
    {
      accessorKey: "date",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer hover:bg-muted"
          >
            <Calendar className="h-4 w-4" />
            Date
            {column.getIsSorted() === "desc" ? (
              <ArrowDown className="ml-2 h-4 w-4" />
            ) : column.getIsSorted() === "asc" ? (
              <ArrowUp className="ml-2 h-4 w-4" />
            ) : (
              <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => {
        const date = new Date(row.getValue("date"));
        return (
          <div className="font-medium">
            <div>{format(date, "MMM dd, yyyy")}</div>
            <div className="text-xs text-muted-foreground">
              {format(date, "EEEE")}
            </div>
          </div>
        );
      },
    },

    {
      accessorKey: "employee",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer hover:bg-muted"
          >
            <User className="h-4 w-4" />
            Employee
            {column.getIsSorted() === "desc" ? (
              <ArrowDown className="ml-2 h-4 w-4" />
            ) : column.getIsSorted() === "asc" ? (
              <ArrowUp className="ml-2 h-4 w-4" />
            ) : (
              <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => {
        const employee = row.getValue(
          "employee",
        ) as IDailyAttendance["employee"];
        return (
          <div className="flex items-center space-x-3">
            <Avatar className="h-10 w-10">
              <AvatarImage
                src={getFullUrl(employee.image!) || "/placeholder.svg"}
                alt={employee.name}
              />
              <AvatarFallback>
                {employee.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="font-medium text-sm">{employee.name}</div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs">
                  {employee.role}
                </Badge>
              </div>
            </div>
          </div>
        );
      },
    },

    {
      accessorKey: "first_login_time",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer hover:bg-muted"
          >
            <LogIn className="h-4 w-4" />
            First Login
            {column.getIsSorted() === "desc" ? (
              <ArrowDown className="ml-2 h-4 w-4" />
            ) : column.getIsSorted() === "asc" ? (
              <ArrowUp className="ml-2 h-4 w-4" />
            ) : (
              <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => {
        const firstLogin = row.getValue("first_login_time") as string | null;
        return (
          <div className="text-center">
            <div className="text-sm font-medium text-green-600">
              {formatTime(firstLogin)}
            </div>
          </div>
        );
      },
    },

    {
      accessorKey: "last_logout_time",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer hover:bg-muted"
          >
            <LogOut className="h-4 w-4" />
            Last Logout
            {column.getIsSorted() === "desc" ? (
              <ArrowDown className="ml-2 h-4 w-4" />
            ) : column.getIsSorted() === "asc" ? (
              <ArrowUp className="ml-2 h-4 w-4" />
            ) : (
              <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => {
        const lastLogout = row.getValue("last_logout_time") as string | null;
        const isActive = row.original.is_currently_active;
        return (
          <div className="text-center">
            {isActive ? (
              getSessionStatusBadge(row.original.current_session_status)
            ) : (
              <div className="text-sm font-medium text-red-600">
                {formatTime(lastLogout)}
              </div>
            )}
          </div>
        );
      },
    },

    {
      accessorKey: "total_working_minutes",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer hover:bg-muted"
          >
            <Clock className="h-4 w-4" />
            Work Time
            {column.getIsSorted() === "desc" ? (
              <ArrowDown className="ml-2 h-4 w-4" />
            ) : column.getIsSorted() === "asc" ? (
              <ArrowUp className="ml-2 h-4 w-4" />
            ) : (
              <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => {
        const minutes = row.getValue("total_working_minutes") as number;
        return (
          <div className="text-center">
            <div className="text-lg font-semibold text-blue-600">
              {formatDuration(minutes)}
            </div>
          </div>
        );
      },
    },

    {
      accessorKey: "total_break_minutes",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer hover:bg-muted"
          >
            <Coffee className="h-4 w-4" />
            Break Time
            {column.getIsSorted() === "desc" ? (
              <ArrowDown className="ml-2 h-4 w-4" />
            ) : column.getIsSorted() === "asc" ? (
              <ArrowUp className="ml-2 h-4 w-4" />
            ) : (
              <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => {
        const minutes = row.getValue("total_break_minutes") as number;
        return (
          <div className="text-center">
            <div className="text-sm font-medium text-orange-600">
              {formatDuration(minutes)}
            </div>
          </div>
        );
      },
    },

    {
      accessorKey: "total_idle_minutes",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer hover:bg-muted"
          >
            <Timer className="h-4 w-4" />
            Idle Time
            {column.getIsSorted() === "desc" ? (
              <ArrowDown className="ml-2 h-4 w-4" />
            ) : column.getIsSorted() === "asc" ? (
              <ArrowUp className="ml-2 h-4 w-4" />
            ) : (
              <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => {
        const minutes = row.getValue("total_idle_minutes") as number;
        return (
          <div className="text-center">
            <div className="text-sm font-medium text-gray-600">
              {formatDuration(minutes)}
            </div>
          </div>
        );
      },
    },

    {
      accessorKey: "status",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer hover:bg-muted"
          >
            <Activity className="h-4 w-4" />
            Status
            {column.getIsSorted() === "desc" ? (
              <ArrowDown className="ml-2 h-4 w-4" />
            ) : column.getIsSorted() === "asc" ? (
              <ArrowUp className="ml-2 h-4 w-4" />
            ) : (
              <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => {
        const status = row.getValue("status") as AttendanceStatus;
        return <div className="text-center">{getStatusBadge(status)}</div>;
      },
    },

    {
      accessorKey: "total_sessions",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer hover:bg-muted"
          >
            <Activity className="h-4 w-4" />
            Sessions
            {column.getIsSorted() === "desc" ? (
              <ArrowDown className="ml-2 h-4 w-4" />
            ) : column.getIsSorted() === "asc" ? (
              <ArrowUp className="ml-2 h-4 w-4" />
            ) : (
              <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => {
        const sessionCount = row.getValue("total_sessions") as number;
        return (
          <div className="text-center">
            <Badge variant="outline" className="text-sm">
              {sessionCount}
            </Badge>
          </div>
        );
      },
    },

    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const employee = row.getValue(
          "employee",
        ) as IDailyAttendance["employee"];
        const date = row.getValue("date") as string;
        const sessionCount = row.getValue("total_sessions") as number;

        return (
          <div className="text-center">
            {sessionCount > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => fetchSessionDetails(employee._id, date)}
                className="cursor-pointer"
              >
                View Sessions
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    state: {
      sorting,
    },
  });

  return (
    <div className="space-y-4">
      <div className="rounded-md border">
        <Table>
          <TableHeader className="bg-muted">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead key={header.id} className="text-center">
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, index) => (
                <TableRow key={index}>
                  {columns.map((_, colIndex) => (
                    <TableCell key={colIndex} className="text-center">
                      <div className="h-6 bg-gray-200 rounded animate-pulse"></div>
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                  className="hover:bg-muted/50"
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className="text-center">
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center"
                >
                  <div className="flex flex-col items-center gap-2">
                    <Calendar className="h-8 w-8 text-muted-foreground" />
                    <span>
                      No attendance records found for the selected criteria.
                    </span>
                    <span className="text-sm text-muted-foreground">
                      Try adjusting your filters or date range.
                    </span>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Session Details Dialog */}
      <Dialog open={sessionDialogOpen} onOpenChange={setSessionDialogOpen}>
        <DialogContent className="max-h-[90dvh] w-[calc(100vw-1rem)] max-w-4xl overflow-y-auto p-4 sm:w-[calc(100vw-2rem)] sm:p-6">
          <DialogHeader>
            <DialogTitle>Session Details</DialogTitle>
            <DialogDescription>
              Detailed breakdown of all sessions for this employee
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {selectedEmployeeSessions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No sessions found
              </div>
            ) : (
              selectedEmployeeSessions.map((session: any) => (
                <div
                  key={session._id}
                  className="space-y-3 overflow-hidden rounded-lg border p-3 sm:p-4"
                >
                  {/* Session Header */}
                  <div className="flex flex-col gap-2 border-b pb-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
                      <Badge
                        className={cn(
                          session.status === "active" &&
                            "bg-green-100 text-green-800",
                          session.status === "paused" &&
                            "bg-yellow-100 text-yellow-800",
                          session.status === "on_break" &&
                            "bg-blue-100 text-blue-800",
                          session.status === "completed" &&
                            "bg-gray-100 text-gray-800",
                        )}
                      >
                        {session.status}
                      </Badge>
                      <div className="break-words text-sm text-muted-foreground">
                        {formatTime(session.login_time)} -{" "}
                        {formatTime(session.logout_time)}
                      </div>
                    </div>
                    <div className="shrink-0 text-sm font-medium">
                      Total: {formatDuration(session.total_work_duration || 0)}
                    </div>
                  </div>

                  {/* Session Details Grid */}
                  <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 md:grid-cols-4 md:gap-4">
                    <div>
                      <div className="text-muted-foreground">Work Duration</div>
                      <div className="font-medium">
                        {formatDuration(session.total_work_duration || 0)}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">
                        Break Duration
                      </div>
                      <div className="font-medium">
                        {formatDuration(session.total_break_duration || 0)}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Idle Duration</div>
                      <div className="font-medium">
                        {formatDuration(session.total_idle_duration || 0)}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">IP Address</div>
                      <div className="break-all font-medium">
                        {session.ip_address}
                      </div>
                    </div>
                  </div>

                  {/* Break Sessions */}
                  {session.break_sessions &&
                    session.break_sessions.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-sm font-medium text-muted-foreground">
                          Break Sessions
                        </div>
                        <div className="space-y-2">
                          {session.break_sessions.map(
                            (breakSession: any, idx: number) => (
                              <div
                                key={idx}
                                className="rounded bg-muted p-2 text-sm"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <Badge variant="outline" className="text-xs">
                                    {breakSession.break_type}
                                  </Badge>
                                  <span className="text-muted-foreground">
                                    {formatDuration(breakSession.duration || 0)}
                                  </span>
                                </div>
                                <div className="mt-1 break-words text-xs text-muted-foreground">
                                  {formatTime(breakSession.start_time)} -{" "}
                                  {formatTime(breakSession.end_time)}
                                  {breakSession.reason &&
                                    ` (${breakSession.reason})`}
                                </div>
                              </div>
                            ),
                          )}
                        </div>
                      </div>
                    )}
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
