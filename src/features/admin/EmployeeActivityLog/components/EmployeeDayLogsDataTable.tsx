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
  DialogDescription,
  DialogHeader,
  DialogTitle,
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
  User,
  Eye,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { IEmployeeDayLogSummary } from "../types/employeeDayLog.types";
import { getFullUrl } from "@/lib/uploadToCloud";

interface EmployeeDayLogsDataTableProps {
  data: IEmployeeDayLogSummary[];
  loading?: boolean;
}

export function EmployeeDayLogsDataTable({
  data,
  loading = false,
}: EmployeeDayLogsDataTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [selectedEmployee, setSelectedEmployee] =
    useState<IEmployeeDayLogSummary | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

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
  const formatTime = (timeString: string | null) => {
    if (!timeString) return "N/A";
    const date = new Date(timeString);
    // Convert to Bangladesh timezone and format in 12-hour format
    return date
      .toLocaleString("en-US", {
        timeZone: "Asia/Dhaka",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      })
      .toLowerCase();
  };

  // Get session count color
  const getSessionCountColor = (count: number) => {
    if (count === 0) return "bg-gray-100 text-gray-800";
    if (count === 1) return "bg-green-100 text-green-800";
    if (count <= 3) return "bg-blue-100 text-blue-800";
    return "bg-orange-100 text-orange-800";
  };

  // Get working hours color
  const getWorkingHoursColor = (minutes: number) => {
    const hours = minutes / 60;
    if (hours < 4) return "text-red-600";
    if (hours < 7) return "text-yellow-600";
    if (hours >= 8) return "text-green-600";
    return "text-blue-600";
  };

  const columns: ColumnDef<IEmployeeDayLogSummary>[] = [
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
          "employee"
        ) as IEmployeeDayLogSummary["employee"];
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
      accessorKey: "firstLoginTime",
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
        const firstLogin = row.getValue("firstLoginTime") as string | null;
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
      accessorKey: "lastLogoutTime",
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
              <ArrowDown className=" h-4 w-4" />
            ) : column.getIsSorted() === "asc" ? (
              <ArrowUp className=" h-4 w-4" />
            ) : (
              <ArrowUpDown className=" h-4 w-4 opacity-50" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => {
        const lastLogout = row.getValue("lastLogoutTime") as string | null;
        const isActive = row.original.isCurrentlyActive;
        return (
          <div className="text-center">
            {isActive ? (
              <Badge className="text-xs bg-blue-100 text-blue-800">
                Still Active
              </Badge>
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
      accessorKey: "totalWorkingMinutes",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer hover:bg-muted"
          >
            <Clock className="h-4 w-4" />
            Total Hours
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
        const minutes = row.getValue("totalWorkingMinutes") as number;
        return (
          <div className="text-center">
            <div
              className={cn(
                "text-lg font-semibold",
                getWorkingHoursColor(minutes)
              )}
            >
              {formatDuration(minutes)}
            </div>
          </div>
        );
      },
    },

    {
      accessorKey: "totalSessions",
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
        const sessionCount = row.getValue("totalSessions") as number;
        return (
          <div className="text-center">
            <Badge
              variant="outline"
              className={cn("text-sm", getSessionCountColor(sessionCount))}
            >
              {sessionCount} session{sessionCount !== 1 ? "s" : ""}
            </Badge>
          </div>
        );
      },
    },

    {
      accessorKey: "sessions",
      header: "Session Details",
      cell: ({ row }) => {
        const sessions = row.original.sessions;
        const lastSession = sessions[sessions.length - 1]; // Get the last session

        return (
          <div className="min-w-[200px]">
            {sessions.length > 0 ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSelectedEmployee(row.original);
                  setIsDialogOpen(true);
                }}
                className="h-auto p-2 cursor-pointer hover:bg-muted/50 w-full justify-start"
              >
                <div className="text-xs border rounded p-2 bg-muted/30 w-full">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium">#{sessions.length}</span>
                    <div className="flex items-center gap-1">
                      <Badge
                        className={cn(
                          "text-xs",
                          lastSession.status === "completed"
                            ? "bg-green-100 text-green-800"
                            : lastSession.status === "active"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-yellow-100 text-yellow-800"
                        )}
                      >
                        {lastSession.status}
                      </Badge>
                      <Eye className="h-3 w-3 text-muted-foreground" />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-4">
                      <span className="text-green-600">
                        🔥 {formatTime(lastSession.loginTime)}
                      </span>
                      {lastSession.logoutTime && (
                        <span className="text-red-600">
                          🚪 {formatTime(lastSession.logoutTime)}
                        </span>
                      )}
                    </div>
                    <span className="font-medium">
                      {formatDuration(lastSession.duration)}
                    </span>
                  </div>
                  {sessions.length > 1 && (
                    <div className="text-xs text-muted-foreground mt-1 text-center">
                      +{sessions.length - 1} more session
                      {sessions.length - 1 !== 1 ? "s" : ""}
                    </div>
                  )}
                </div>
              </Button>
            ) : (
              <div className="text-xs text-muted-foreground text-center py-2">
                No sessions
              </div>
            )}
          </div>
        );
      },
    },

    {
      accessorKey: "stats",
      header: "Statistics",
      cell: ({ row }) => {
        const stats = row.original.stats;
        const avgDuration = stats.averageSessionDuration;
        return (
          <div className="min-w-[200px] text-xs">
            <div className="space-y-1">
              <div className="flex justify-between">
                <span>Avg Session:</span>
                <span className="font-medium">
                  {formatDuration(avgDuration)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Logins:</span>
                <span className="font-medium text-green-600">
                  {stats.totalLogins}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Logouts:</span>
                <span className="font-medium text-red-600">
                  {stats.totalLogouts}
                </span>
              </div>
              {stats.longestSessionDuration > 0 && (
                <div className="flex justify-between">
                  <span>Longest:</span>
                  <span className="font-medium">
                    {formatDuration(stats.longestSessionDuration)}
                  </span>
                </div>
              )}
            </div>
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
                            header.getContext()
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
                        cell.getContext()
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
                    <Timer className="h-8 w-8 text-muted-foreground" />
                    <span>No day logs found for the selected criteria.</span>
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
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Session Details - {selectedEmployee?.employee.name}
            </DialogTitle>
            <DialogDescription>
              {selectedEmployee &&
                format(new Date(selectedEmployee.date), "MMMM dd, yyyy")}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto max-h-[60vh] pr-2">
            <div className="space-y-4">
              {selectedEmployee?.sessions.map((session, index) => (
                <div
                  key={session.sessionId}
                  className="border rounded-lg p-4 bg-card"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-semibold">
                        Session #{index + 1}
                      </span>
                      <Badge
                        className={cn(
                          "text-sm",
                          session.status === "completed"
                            ? "bg-green-100 text-green-800"
                            : session.status === "active"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-yellow-100 text-yellow-800"
                        )}
                      >
                        {session.status}
                      </Badge>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium">
                        Duration: {formatDuration(session.duration)}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <LogIn className="h-4 w-4 text-green-600" />
                        <span className="text-sm font-medium">Login Time:</span>
                        <span className="text-green-600 font-mono">
                          {formatTime(session.loginTime)}
                        </span>
                      </div>
                      {session.logoutTime && (
                        <div className="flex items-center gap-2">
                          <LogOut className="h-4 w-4 text-red-600" />
                          <span className="text-sm font-medium">
                            Logout Time:
                          </span>
                          <span className="text-red-600 font-mono">
                            {formatTime(session.logoutTime)}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-blue-600" />
                        <span className="text-sm font-medium">
                          Session Duration:
                        </span>
                        <span className="text-blue-600 font-mono">
                          {formatDuration(session.duration)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-purple-600" />
                        <span className="text-sm font-medium">Date:</span>
                        <span className="text-purple-600">
                          {selectedEmployee &&
                            format(
                              new Date(selectedEmployee.date),
                              "MMM dd, yyyy"
                            )}
                        </span>
                      </div>
                    </div>
                  </div>

                  {session.status === "active" && (
                    <div className="mt-3 p-2 bg-blue-50 border border-blue-200 rounded">
                      <div className="flex items-center gap-2 text-blue-800">
                        <Activity className="h-4 w-4" />
                        <span className="text-sm font-medium">
                          Currently Active Session
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
