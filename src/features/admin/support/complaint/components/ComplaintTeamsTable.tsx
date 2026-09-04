"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DataTable } from "@/components/ui/data-table";
import {
  MoreHorizontal,
  Edit,
  Trash2,
  Users,
  Settings,
  UserPlus,
  ArrowUpDown,
  TrendingUp,
  Check,
} from "lucide-react";
import type { ComplaintTeam } from "../types/complaint.types";

interface ComplaintTeamsTableProps {
  data: ComplaintTeam[];
  isLoading?: boolean;
  onEdit?: (team: ComplaintTeam) => void;
  onManageMembers?: (team: ComplaintTeam) => void;
  onConfigureSLA?: (team: ComplaintTeam) => void;
  onConfigureEscalation?: (team: ComplaintTeam) => void;
  onDelete?: (team: ComplaintTeam) => void;
}

export function ComplaintTeamsTable({
  data,
  isLoading = false,
  onEdit,
  onManageMembers,
  onConfigureSLA,
  onConfigureEscalation,
  onDelete,
}: ComplaintTeamsTableProps) {
  const getSpecializationColor = (spec?: string) => {
    const colors: Record<string, string> = {
      general: "bg-gray-100 text-gray-800",
      billing: "bg-blue-100 text-blue-800",
      technical: "bg-green-100 text-green-800",
      shipping: "bg-yellow-100 text-yellow-800",
      product: "bg-purple-100 text-purple-800",
      service: "bg-orange-100 text-orange-800",
    };
    return colors[spec || ""] || "bg-gray-100 text-gray-800";
  };

  const columns: ColumnDef<ComplaintTeam>[] = [
    {
      accessorKey: "team_name",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer"
          >
            Team Name
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => {
        const team = row.original as any;
        return (
          <div>
            <div className="font-medium">{row.getValue("team_name") || team.name}</div>
            <div className="text-sm text-muted-foreground">
              {team.team_code || team.code}
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "team_specialization",
      header: "Specialization",
      cell: ({ row }) => {
        const spec = row.getValue("team_specialization") as string;
        return spec ? (
          <Badge className={getSpecializationColor(spec)}>
            {spec}
          </Badge>
        ) : (
          <Badge variant="outline">General</Badge>
        );
      },
    },
    {
      accessorKey: "team_leader",
      header: "Team Lead",
      cell: ({ row }) => {
        const leader = row.original.team_leader;
        return leader ? (
          <div className="text-sm">
            <div className="font-medium">{leader.name}</div>
            <div className="text-muted-foreground text-xs">{leader.email}</div>
          </div>
        ) : (
          <span className="text-muted-foreground text-sm">Not assigned</span>
        );
      },
    },
    {
      accessorKey: "team_members",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer"
          >
            <Users className="mr-2 h-4 w-4" />
            Members
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => {
        const team = row.original as any;
        const members = team.team_members || [];
        // Count only active members
        const activeMembersCount = members.filter((m: any) => m.active !== false).length;
        return (
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">{activeMembersCount}</span>
          </div>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.getValue("status") as string;
        const isActive = status === "active";
        return (
          <Badge className={isActive ? "bg-green-500 text-white" : "bg-gray-500 text-white"}>
            {isActive ? "Active" : "Inactive"}
          </Badge>
        );
      },
    },
    {
      accessorKey: "sla_config",
      header: "SLA Configured",
      cell: ({ row }) => {
        const sla = row.original.sla_config;
        // SLA is "configured" if values differ from defaults (4, 24, 72)
        const hasCustomSLA = sla && (
          sla.critical_hours !== 4 ||
          sla.urgent_hours !== 24 ||
          sla.normal_hours !== 72
        );
        return hasCustomSLA ? (
          <Badge variant="outline" className="text-green-600 border-green-600">
            ✓ Configured
          </Badge>
        ) : (
          <Badge variant="outline" className="text-muted-foreground">
            Not configured
          </Badge>
        );
      },
    },
    {
      id: "escalation_configured",
      header: "Escalation Chain",
      cell: ({ row }) => {
        const team = row.original as any;
        const hasEscalationChain = team.escalation_chain || team.escalationConfigured;
        return hasEscalationChain ? (
          <Badge variant="outline" className="text-purple-600 border-purple-600 flex items-center gap-1">
            <Check className="h-3 w-3" />
            Configured
          </Badge>
        ) : (
          <Badge variant="outline" className="text-muted-foreground">
            Not configured
          </Badge>
        );
      },
    },
    {
      id: "actions",
      enableHiding: false,
      cell: ({ row }) => {
        const team = row.original;

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0 cursor-pointer">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => onEdit?.(team)}
                className="cursor-pointer"
              >
                <Edit className="mr-2 h-4 w-4" />
                Edit Team
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onManageMembers?.(team)}
                className="cursor-pointer"
              >
                <UserPlus className="mr-2 h-4 w-4" />
                Manage Members
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onConfigureSLA?.(team)}
                className="cursor-pointer"
              >
                <Settings className="mr-2 h-4 w-4" />
                SLA Configuration
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onConfigureEscalation?.(team)}
                className="cursor-pointer"
              >
                <TrendingUp className="mr-2 h-4 w-4" />
                Escalation Chain
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => onDelete?.(team)}
                className="cursor-pointer text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Deactivate Team
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-muted-foreground">Loading teams...</div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-center">
        <Users className="h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold">No teams found</h3>
        <p className="text-muted-foreground">
          Create your first complaint team to get started.
        </p>
      </div>
    );
  }

  return <DataTable columns={columns} data={data} />;
}
