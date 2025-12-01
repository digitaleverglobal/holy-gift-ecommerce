"use client";

import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
  getSortedRowModel,
  type SortingState,
} from "@tanstack/react-table";
import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  MoreHorizontal,
  Eye,
  Calendar,
  User,
  Activity,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { IEmployeeActivityLog } from "../types/employeeActivity.type";
import { getFullUrl } from "@/lib/uploadToCloud";

interface ActivityLogDataTableProps {
  data: IEmployeeActivityLog[];
  onView: (log: IEmployeeActivityLog) => void;
  loading?: boolean;
}

export function ActivityLogDataTable({
  data,
  onView,
  loading = false,
}: ActivityLogDataTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);

  const getActionTypeBadgeColor = (actionType: string) => {
    switch (actionType) {
      case "create":
        return "bg-green-100 text-green-800 hover:bg-green-200";
      case "update":
        return "bg-blue-100 text-blue-800 hover:bg-blue-200";
      case "delete":
        return "bg-red-100 text-red-800 hover:bg-red-200";
      case "login":
        return "bg-purple-100 text-purple-800 hover:bg-purple-200";
      case "logout":
        return "bg-pink-100 text-pink-800 hover:bg-pink-200";
      case "view":
        return "bg-gray-100 text-gray-800 hover:bg-gray-200";
      case "other":
        return "bg-orange-100 text-orange-800 hover:bg-orange-200";
      default:
        return "bg-orange-100 text-orange-800 hover:bg-orange-200";
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "superadmin":
        return "bg-red-100 text-red-800 hover:bg-red-200";
      case "admin":
        return "bg-blue-100 text-blue-800 hover:bg-blue-200";
      default:
        return "bg-gray-100 text-gray-800 hover:bg-gray-200";
    }
  };

  const columns: ColumnDef<IEmployeeActivityLog>[] = [
    {
      accessorKey: "created_at",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer hover:bg-muted"
          >
            <Calendar className=" h-4 w-4" />
            Date & Time
            {column.getIsSorted() === "desc" ? (
              <ArrowDown className="ml-2 h-4 w-4" />
            ) : column.getIsSorted() === "asc" ? (
              <ArrowUp className="h-4 w-4" />
            ) : (
              <ArrowUpDown className="h-4 w-4 opacity-50" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => {
        const date = new Date(row.getValue("created_at"));
        return (
          <div className="font-medium cursor-pointer hover:text-primary transition-colors">
            <div>
              {date.toLocaleDateString("en-US", {
                timeZone: "Asia/Dhaka",
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </div>
            <div className="text-xs text-muted-foreground">
              {date
                .toLocaleTimeString("en-US", {
                  timeZone: "Asia/Dhaka",
                  hour: "numeric",
                  minute: "2-digit",
                  hour12: true,
                })
                .toLowerCase()}
            </div>
          </div>
        );
      },
    },

    {
      accessorKey: "user_id",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer hover:bg-muted"
          >
            <User className="h-4 w-4" />
            User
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
        const user = row.getValue("user_id") as IEmployeeActivityLog["user_id"];
        const role = row.original.role as string;
        return (
          <div className="flex items-center space-x-2 cursor-pointer hover:bg-muted/50 p-1 rounded transition-colors">
            <Avatar className="h-8 w-8">
              <AvatarImage
                src={getFullUrl(user.image!) || "/placeholder.svg"}
                alt={user.name || user.email}
              />
              <AvatarFallback>
                {(user.name || user.email).charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="font-medium text-sm">
                {user.name || "Unknown User"}
              </div>
              <Badge
                variant="outline"
                className={`cursor-pointer transition-colors ${getRoleBadgeColor(
                  role
                )}`}
              >
                {role}
              </Badge>
              {/* <div className="text-xs text-muted-foreground">{user.email}</div> */}
            </div>
          </div>
        );
      },
    },

    {
      accessorKey: "action_type",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer hover:bg-muted"
          >
            <Activity className=" h-4 w-4" />
            Action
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
        const actionType = row.getValue("action_type") as string;
        const metadata = row.original.metadata;

        // Display "logout" for activities with actionSubType = "logout"
        const displayActionType =
          actionType === "other" && metadata?.actionSubType === "logout"
            ? "logout"
            : actionType;

        return (
          <div className="flex items-center justify-start">
            <Badge
              variant="outline"
              className={`cursor-pointer transition-colors ${getActionTypeBadgeColor(
                displayActionType
              )}`}
            >
              {displayActionType}
            </Badge>
          </div>
        );
      },
    },
    {
      accessorKey: "entity_type",
      header: "Entity",
      cell: ({ row }) => {
        const entityType = row.getValue("entity_type") as string;
        return (
          <Badge
            variant="secondary"
            className="cursor-pointer hover:bg-secondary/80 transition-colors"
          >
            {entityType}
          </Badge>
        );
      },
    },
    {
      accessorKey: "description",
      header: "Description",
      cell: ({ row }) => {
        const description = row.getValue("description") as string;
        return (
          <div className="max-w-[250px] truncate text-sm cursor-pointer hover:text-primary transition-colors">
            {description}
          </div>
        );
      },
    },

    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const log = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="h-8 w-8 p-0 cursor-pointer hover:bg-muted"
              >
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => onView(log)}
                className="cursor-pointer"
              >
                <Eye className="mr-2 h-4 w-4" />
                View Details
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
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
                    <TableHead key={header.id}>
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
                    <TableCell key={colIndex}>
                      {colIndex === 0 ? (
                        <div className="space-y-1">
                          <Skeleton className="h-4 w-24" />
                          <Skeleton className="h-3 w-16" />
                        </div>
                      ) : colIndex === 1 ? (
                        <div className="flex items-center space-x-2">
                          <Skeleton className="h-8 w-8 rounded-full" />
                          <div className="space-y-1">
                            <Skeleton className="h-4 w-20" />
                            <Skeleton className="h-3 w-24" />
                          </div>
                        </div>
                      ) : colIndex === 2 || colIndex === 3 || colIndex === 4 ? (
                        <Skeleton className="h-6 w-16 rounded-full" />
                      ) : colIndex === 5 ? (
                        <Skeleton className="h-4 w-32" />
                      ) : colIndex === 6 ? (
                        <div className="flex items-center space-x-1">
                          <Skeleton className="h-4 w-4" />
                          <Skeleton className="h-4 w-16" />
                        </div>
                      ) : colIndex === 7 ? (
                        <div className="flex items-center space-x-2">
                          <Skeleton className="h-4 w-4" />
                          <Skeleton className="h-6 w-16 rounded-full" />
                        </div>
                      ) : (
                        <Skeleton className="h-8 w-8 rounded" />
                      )}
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
                    <TableCell key={cell.id}>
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
                  No activity logs found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
