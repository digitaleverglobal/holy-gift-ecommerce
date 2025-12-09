"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import React, { use } from "react";
import { SupportTicketsSummaryResponse } from "../types/supportType";
import { Ticket, AlertTriangle, Clock, Flag, CheckCircle } from "lucide-react";

const SupportSummary = ({
  supportSummaryResponse,
}: {
  supportSummaryResponse: Promise<SupportTicketsSummaryResponse>;
}) => {
  const initialSummary = use(supportSummaryResponse);
  const summary = initialSummary.data;

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
      <Card className="border-l-4 border-l-blue-500">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Tickets</CardTitle>
          <Ticket className="h-4 w-4 text-blue-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-blue-600">
            {summary?.total_tickets}
          </div>
          <p className="text-xs text-muted-foreground">
            All registered support tickets
          </p>
        </CardContent>
      </Card>

      <Card className="border-l-4 border-l-yellow-500">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Pending</CardTitle>
          <Clock className="h-4 w-4 text-yellow-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-yellow-600">
            {summary?.pending_tickets}
          </div>
          <p className="text-xs text-muted-foreground">
            Tickets awaiting action
          </p>
        </CardContent>
      </Card>

      <Card className="border-l-4 border-l-blue-500">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">In Progress</CardTitle>
          <Ticket className="h-4 w-4 text-blue-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-blue-600">
            {summary?.inprogress_tickets}
          </div>
          <p className="text-xs text-muted-foreground">
            Tickets currently being handled
          </p>
        </CardContent>
      </Card>

      <Card className="border-l-4 border-l-green-500">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Resolved</CardTitle>
          <CheckCircle className="h-4 w-4 text-green-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-green-600">
            {summary?.resolved_tickets}
          </div>
          <p className="text-xs text-muted-foreground">
            Successfully resolved tickets
          </p>
        </CardContent>
      </Card>

      <Card className="border-l-4 border-l-red-500">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">High Priority</CardTitle>
          <AlertTriangle className="h-4 w-4 text-red-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-red-600">
            {summary?.high_priority_tickets}
          </div>
          <p className="text-xs text-muted-foreground">
            Tickets requiring urgent attention
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default SupportSummary;
