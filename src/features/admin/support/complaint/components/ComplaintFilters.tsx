"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, X, Filter } from "lucide-react";
import { useState } from "react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import type { ComplaintFilters as ComplaintFiltersType } from "../types/complaint.types";
import type {
  SupportStatus,
  SupportPriority,
  SLAPriority,
} from "../../support/types/support.types";

interface ComplaintFiltersProps {
  filters: ComplaintFiltersType;
  onFiltersChange: (filters: ComplaintFiltersType) => void;
  teams?: Array<{
    _id: string;
    id?: string;
    team_name?: string;
    name?: string;
    team_code?: string;
  }>;
}

const statusOptions: Array<{ value: SupportStatus; label: string }> = [
  { value: "pending", label: "Pending" },
  { value: "inprogress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

const priorityOptions: Array<{ value: SupportPriority; label: string }> = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

const slaPriorityOptions: Array<{ value: SLAPriority; label: string }> = [
  { value: "critical", label: "Critical" },
  { value: "urgent", label: "Urgent" },
  { value: "normal", label: "Normal" },
];

const escalationOptions = [
  { value: "0", label: "None" },
  { value: "1", label: "Level 1 (Team Lead)" },
  { value: "2", label: "Level 2 (Manager)" },
  { value: "3", label: "Level 3 (Director)" },
];

export function ComplaintFilters({
  filters,
  onFiltersChange,
  teams = [],
}: ComplaintFiltersProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const updateFilter = (key: keyof ComplaintFiltersType, value: any) => {
    onFiltersChange({
      ...filters,
      [key]: value,
      page: 1, // Reset to first page when filter changes
    });
  };

  const clearFilters = () => {
    onFiltersChange({
      page: 1,
      limit: filters.limit || 10,
      sort: filters.sort || "created_at",
      order: filters.order || "desc",
    });
  };

  const hasActiveFilters =
    filters.search ||
    filters.status ||
    filters.priority ||
    filters.sla_priority ||
    filters.team ||
    filters.escalation_level !== undefined ||
    filters.sla_breached !== undefined;

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Quick Search */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[150px] sm:min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search ticket, customer, phone, or invoice ID..."
            value={filters.search || ""}
            onChange={(e) => updateFilter("search", e.target.value)}
            className="pl-10 text-sm"
          />
        </div>

        <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
          <CollapsibleTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="whitespace-nowrap text-xs sm:text-sm"
            >
              <Filter className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
              <span className="hidden xs:inline">Filters</span>
              {hasActiveFilters && (
                <span className="ml-1 sm:ml-2 h-2 w-2 rounded-full bg-primary" />
              )}
            </Button>
          </CollapsibleTrigger>
        </Collapsible>

        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="whitespace-nowrap text-xs sm:text-sm"
          >
            <X className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
            <span className="hidden sm:inline">Clear</span>
            <span className="sm:hidden">X</span>
          </Button>
        )}
      </div>

      {/* Expanded Filters */}
      <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
        <CollapsibleContent className="space-y-4">
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {/* Status Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <Select
                value={filters.status || "all"}
                onValueChange={(value) =>
                  updateFilter("status", value === "all" ? undefined : value)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  {statusOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Priority Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Priority</label>
              <Select
                value={filters.priority || "all"}
                onValueChange={(value) =>
                  updateFilter("priority", value === "all" ? undefined : value)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priorities</SelectItem>
                  {priorityOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* SLA Priority Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium">SLA Priority</label>
              <Select
                value={filters.sla_priority || "all"}
                onValueChange={(value) =>
                  updateFilter(
                    "sla_priority",
                    value === "all" ? undefined : value,
                  )
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select SLA priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All SLA Priorities</SelectItem>
                  {slaPriorityOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Team Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Team</label>
              <Select
                value={filters.team || "all"}
                onValueChange={(value) =>
                  updateFilter("team", value === "all" ? undefined : value)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select team" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Teams</SelectItem>
                  {Array.isArray(teams) &&
                    teams.map((team) => (
                      <SelectItem
                        key={team._id || team.id || ""}
                        value={(team._id || team.id) as string}
                      >
                        {team.name || team.team_name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            {/* Escalation Level Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Escalation Level</label>
              <Select
                value={
                  filters.escalation_level !== undefined
                    ? filters.escalation_level.toString()
                    : "all"
                }
                onValueChange={(value) =>
                  updateFilter(
                    "escalation_level",
                    value === "all" ? undefined : parseInt(value),
                  )
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select escalation" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Levels</SelectItem>
                  {escalationOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* SLA Breach Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium">SLA Status</label>
              <Select
                value={
                  filters.sla_breached !== undefined
                    ? filters.sla_breached.toString()
                    : "all"
                }
                onValueChange={(value) =>
                  updateFilter(
                    "sla_breached",
                    value === "all" ? undefined : value === "true",
                  )
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select SLA status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="true">Breached</SelectItem>
                  <SelectItem value="false">Not Breached</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
