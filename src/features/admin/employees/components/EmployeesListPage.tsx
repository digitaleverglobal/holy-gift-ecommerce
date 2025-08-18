"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { Admin } from "../types/employee";
import { useRouter } from "next/navigation";
import EmployeesStatsCards from "./EmployeesStatsCards";
import EmployeesFilters from "./EmployeesFilters";
import EmployeesDataTable from "./EmployeesDataTable";
import { ColumnDef } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  MoreHorizontal,
  Edit,
  Trash2,
  Shield,
  Eye,
  ArrowUpDown,
  Phone,
  Mail,
  Clock,
  UserPlus,
} from "lucide-react";
import { getTimeAgo } from "../lib/utils";
import { adminService } from "../service/adminService";
import { toast } from "sonner";

export default function EmployesslistPage() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("name");
  const [adminsData, setAdminsData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const router = useRouter();

  const fetchAdmins = async () => {
    setIsLoading(true);
    const data = await adminService.getAll();
    setAdminsData(data?.data?.users || []);
    setIsLoading(false);
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  // Filter admins based on status and role
  // Filter admins based on status and role
  const filteredAdmins = useMemo(() => {
    if (!adminsData?.length) return [];

    let filtered = adminsData.filter((admin) => {
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && !!admin.isActive) ||
        (statusFilter === "inactive" && !admin.isActive);
      const matchesRole = roleFilter === "all" || admin.role === roleFilter;
      return matchesStatus && matchesRole;
    });

    // Sort admins
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "name":
          return (a.name || "").localeCompare(b.name || "");
        case "role":
          return (a.role || "").localeCompare(b.role || "");
        case "lastSeen":
          return (
            new Date(b.lastSeen || 0).getTime() -
            new Date(a.lastSeen || 0).getTime()
          );
        case "created":
          return (
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime()
          );
        default:
          return 0;
      }
    });

    return filtered;
  }, [adminsData, statusFilter, roleFilter, sortBy]); // ✅ added adminsData here

  // Get unique roles for filter
  const uniqueRoles = Array.from(
    new Set((adminsData || []).map((admin) => admin.role))
  );

  const handleDelete = async (id: string) => {
    try {
      const res = await adminService.delete(id);
      toast.success(res.message || "Admin deleted successfully!");
      setAdminsData((prev) => prev.filter((admin) => admin._id !== id));
    } catch (err: any) {
      toast.error(err.message || "Failed to delete admin");
    }
  };
  // Define columns for DataTable
  const columns: ColumnDef<Admin>[] = [
    {
      accessorKey: "name",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium"
          >
            Admin Info
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => {
        const admin = row.original;
        return (
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarImage
                src={admin.avatar || ""}
                alt={admin.name || admin.email || "Admin"}
                className="object-cover"
              />
              {/* <AvatarFallback>
                {(admin.name || admin.email || "A")
                  .split(" ")
                  .map((n) => n[0])
                  .join("")}
              </AvatarFallback> */}
            </Avatar>
            <div className="min-w-0">
              <p className="font-medium truncate">{admin.name}</p>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Mail className="h-3 w-3" />
                <span className="truncate">{admin.email}</span>
              </div>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Phone className="h-3 w-3" />
                <span>{admin.phone}</span>
              </div>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "role",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium"
          >
            Role
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => {
        const admin = row.original;
        return (
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-muted-foreground" />
            <Badge variant="outline" className="text-xs capitalize">
              {admin.role}
            </Badge>
          </div>
        );
      },
    },
    {
      accessorKey: "orderDistribution",
      header: "Order Distribution",
      cell: ({ row }) => {
        const admin = row.original;
        return (
          <div className="w-20">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium">
                {admin.orderDistribution}%
              </span>
            </div>
            <Progress value={admin.orderDistribution} className="h-2" />
          </div>
        );
      },
    },
    {
      accessorKey: "followupDistribution",
      header: "Followup Distribution",
      cell: ({ row }) => {
        const admin = row.original;
        return (
          <div className="w-20">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium">
                {admin.followupDistribution}%
              </span>
            </div>
            <Progress value={admin.followupDistribution} className="h-2" />
          </div>
        );
      },
    },
    {
      accessorKey: "lastSeen",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="h-auto p-0 font-medium"
          >
            Last Seen
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => {
        const admin = row.original;
        return (
          <div className="flex items-center gap-1">
            <Clock className="h-3 w-3 text-muted-foreground" />
            <span className="text-sm">{getTimeAgo(admin.lastSeen)}</span>
          </div>
        );
      },
    },
    // {
    //   accessorKey: "status",
    //   header: "Status",
    //   cell: ({ row }) => {
    //     const admin = row.original;
    //     const statusConfig = {
    //       active: {
    //         label: "Active",
    //         variant: "default" as const,
    //         icon: UserCheck,
    //       },
    //       inactive: {
    //         label: "Inactive",
    //         variant: "secondary" as const,
    //         icon: UserX,
    //       },
    //       suspended: {
    //         label: "Suspended",
    //         variant: "destructive" as const,
    //         icon: UserX,
    //       },
    //     };
    //     const config = statusConfig[admin.status];
    //     const IconComponent = config.icon;

    //     return (
    //       <div className="flex items-center gap-2">
    //         <IconComponent className="h-4 w-4" />
    //         <Badge variant={config.variant} className="text-xs">
    //           {config.label}
    //         </Badge>
    //       </div>
    //     );
    //   },
    // },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const admin = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuItem
                onClick={() =>
                  router.push(
                    `/admin/user-management/admins/${admin._id}/activity`
                  )
                }
              >
                <Eye className="mr-2 h-4 w-4" />
                View Details
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Edit className="mr-2 h-4 w-4" />
                Edit Admin
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Mail className="mr-2 h-4 w-4" />
                Send Email
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {/* <DropdownMenuItem
                className={
                  admin.status === "active"
                    ? "text-yellow-600"
                    : "text-green-600"
                }
              >
                {admin.status === "active" ? (
                  <>
                    <UserX className="mr-2 h-4 w-4" />
                    Deactivate
                  </>
                ) : (
                  <>
                    <UserCheck className="mr-2 h-4 w-4" />
                    Activate
                  </>
                )}
              </DropdownMenuItem> */}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => handleDelete(admin?._id)}
                className="text-red-600"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Admin
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  if (isLoading) return <p className="p-6">Loading...</p>;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Admin Management
          </h1>
          <p className="text-muted-foreground">
            Manage admin users and their permissions
          </p>
        </div>
        <Link href="/admin/user-management/admins/create-admin">
          <Button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700">
            <UserPlus className="w-4 h-4 mr-2" />
            Add New Admin
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <EmployeesStatsCards adminsData={adminsData} uniqueRoles={uniqueRoles} />

      {/* Filters Section */}
      <EmployeesFilters
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        roleFilter={roleFilter}
        setRoleFilter={setRoleFilter}
        sortBy={sortBy}
        setSortBy={setSortBy}
        uniqueRoles={uniqueRoles}
      />

      {/* DataTable */}
      <EmployeesDataTable
        columns={columns}
        data={filteredAdmins}
        filteredCount={filteredAdmins.length}
        totalCount={adminsData.length}
      />
    </div>
  );
}
