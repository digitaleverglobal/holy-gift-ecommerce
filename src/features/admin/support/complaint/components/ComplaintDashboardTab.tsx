"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle,
  Clock,
  Users,
  BarChart3,
  Calendar,
} from "lucide-react";
import {
  getDashboardOverview,
  getTeamPerformanceReports,
  getSLAReports,
  getEscalationReports,
} from "../lib/api/complaintApi";
import type {
  DashboardOverview,
  TeamPerformanceMetrics,
  SLAReport,
  EscalationReport,
} from "../types/complaint.types";
import { toast } from "sonner";

export function ComplaintDashboardTab() {
  const [dateRange, setDateRange] = useState("today");
  const [isLoading, setIsLoading] = useState(true); // Start with true to show loading on initial render

  const [dashboardData, setDashboardData] = useState<DashboardOverview | null>(null);
  const [teamPerformance, setTeamPerformance] = useState<TeamPerformanceMetrics[]>([]);
  const [slaReport, setSlaReport] = useState<SLAReport | null>(null);
  const [escalationReport, setEscalationReport] = useState<EscalationReport | null>(null);

  useEffect(() => {
    loadDashboardData();
  }, [dateRange]);

  const loadDashboardData = async () => {
    setIsLoading(true);
    try {
      const [overview, teams, sla, escalations] = await Promise.all([
        getDashboardOverview(dateRange),
        getTeamPerformanceReports(dateRange),
        getSLAReports(dateRange),
        getEscalationReports(dateRange),
      ]);

      setDashboardData(overview);
      setTeamPerformance(teams);
      setSlaReport(sla);
      setEscalationReport(escalations);
    } catch (error) {
      toast.error("Failed to load dashboard data");
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading || !dashboardData) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-muted-foreground">Loading dashboard...</div>
      </div>
    );
  }

  // Safe access to nested properties with defaults
  const summary = dashboardData.summary || {};
  const trends = dashboardData.trends || {};
  const vsPrevious = trends.vs_previous_period || {};

  const renderTrendIndicator = (value: number, isPercent: boolean = true) => {
    if (value === undefined || value === null) return null;

    const isPositive = value >= 0;
    return (
      <div className={`flex items-center gap-1 ${isPositive ? "text-green-600" : "text-red-600"}`}>
        {isPositive ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
        <span className="font-medium">
          {isPercent ? `${Math.abs(value).toFixed(1)}%` : Math.abs(value)}
        </span>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Date Range Selector */}
      <div className="flex justify-end">
        <Select value={dateRange} onValueChange={setDateRange}>
          <SelectTrigger className="w-[180px]">
            <Calendar className="h-4 w-4 mr-2" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="today">Today</SelectItem>
            <SelectItem value="yesterday">Yesterday</SelectItem>
            <SelectItem value="last_7_days">Last 7 Days</SelectItem>
            <SelectItem value="last_30_days">Last 30 Days</SelectItem>
            <SelectItem value="this_month">This Month</SelectItem>
            <SelectItem value="last_month">Last Month</SelectItem>
            <SelectItem value="custom">Custom Range</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-4 md:grid-cols-5">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Complaints
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {summary.total_complaints ?? 0}
            </div>
            {renderTrendIndicator(vsPrevious.total_percent)}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Open
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {summary.open_complaints ?? 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Resolved
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {summary.resolved_complaints ?? 0}
            </div>
            {renderTrendIndicator(vsPrevious.resolved_percent)}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              SLA Breached
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {summary.sla_breached ?? 0}
            </div>
            {renderTrendIndicator(vsPrevious.sla_breach_percent)}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Escalated
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {summary.escalated_complaints ?? 0}
            </div>
            {renderTrendIndicator(vsPrevious.escalation_percent)}
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Priority Breakdown Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">By SLA Priority</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(dashboardData.priority_breakdown || dashboardData.by_priority || []).map((item: any) => (
                <div key={item.priority} className="flex items-center gap-3">
                  <div className="flex-1">
                    <div className="flex justify-between mb-1">
                      <span className="capitalize font-medium">{item.priority}</span>
                      <span className="text-muted-foreground">
                        {item.count} ({item.percentage?.toFixed(1) || 0}%)
                      </span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary"
                        style={{ width: `${item.percentage || 0}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
              {(dashboardData.priority_breakdown || dashboardData.by_priority || []).length === 0 && (
                <div className="text-center text-muted-foreground py-4">
                  No data available
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Top Escalation Reasons */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Top Escalation Reasons</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(escalationReport?.top_escalation_reasons || []).slice(0, 5).map((item: any) => (
                <div key={item.reason} className="flex items-center justify-between">
                  <span className="text-sm">{item.reason}</span>
                  <Badge variant="outline">{item.count}</Badge>
                </div>
              ))}
              {(escalationReport?.top_escalation_reasons || []).length === 0 && (
                <div className="text-center text-muted-foreground py-4">
                  No escalations in this period
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Team Performance */}
      {teamPerformance.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Users className="h-5 w-5" />
              Team Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {teamPerformance.map((team: any) => (
                <div
                  key={team.team_id || team.id}
                  className="border rounded-lg p-4 space-y-3"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-semibold">{team.team_name || team.name}</h4>
                      <Badge variant="outline">{team.team_code || team.code}</Badge>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-muted-foreground">SLA Compliance</div>
                      <div className="text-lg font-bold text-green-600">
                        {team.sla_metrics?.compliance_rate || team.sla_compliance_rate || 0}%
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-4 text-sm">
                    <div>
                      <div className="text-muted-foreground">Total Tickets</div>
                      <div className="font-medium">{team.ticket_stats?.total || team.total_tickets || 0}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Resolved</div>
                      <div className="font-medium">{team.ticket_stats?.resolved || team.resolved_tickets || 0}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Escalated</div>
                      <div className="font-medium">{team.ticket_stats?.escalated || team.escalated_tickets || 0}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Avg Response</div>
                      <div className="font-medium">
                        {(team.sla_metrics?.avg_response_time_hours || team.avg_response_time_hours || 0).toFixed(1)}h
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* SLA Report Summary */}
      {slaReport && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Clock className="h-5 w-5" />
              SLA Compliance Report
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-4 mb-4">
              <div className="text-center">
                <div className="text-2xl font-bold">{slaReport.overall?.compliant || slaReport.compliant_tickets || 0}</div>
                <div className="text-sm text-muted-foreground">Compliant</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">{slaReport.overall?.breaches || slaReport.breach_count || 0}</div>
                <div className="text-sm text-muted-foreground">Breaches</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">{slaReport.overall?.warnings || slaReport.warning_count || 0}</div>
                <div className="text-sm text-muted-foreground">Warnings</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {(slaReport.overall?.compliance_rate || slaReport.compliance_rate || 0).toFixed(1)}%
                </div>
                <div className="text-sm text-muted-foreground">Compliance Rate</div>
              </div>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium">Recent Breaches</h4>
              {(slaReport.breaches_detail || slaReport.breaches || []).slice(0, 5).map((breach: any) => (
                <div
                  key={breach.ticket_number}
                  className="flex items-center justify-between p-2 bg-red-50 rounded"
                >
                  <div>
                    <span className="font-medium">{breach.ticket_number}</span>
                    <span className="text-sm text-muted-foreground ml-2">
                      {breach.title}
                    </span>
                  </div>
                  <Badge variant="destructive">
                    {(breach.delay_hours || breach.hours_late || 0).toFixed(0)}h late
                  </Badge>
                </div>
              ))}
              {(slaReport.breaches_detail || slaReport.breaches || []).length === 0 && (
                <div className="text-center text-muted-foreground py-4">
                  <CheckCircle className="h-8 w-8 mx-auto mb-2 text-green-600" />
                  No SLA breaches in this period
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
