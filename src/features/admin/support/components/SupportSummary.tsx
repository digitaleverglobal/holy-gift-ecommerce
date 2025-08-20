"use client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import React, { use, useState } from "react";
import { SupportTicketsSummary } from "../types/supportType";
import { SupportTicketsSummaryResponse } from "../lib/api/support-tickets";

const SupportSummary = ({
  supportSummaryResponse,
}: {
  supportSummaryResponse: Promise<SupportTicketsSummaryResponse>;
}) => {
  const initialSummary = use(supportSummaryResponse);
  const summary = initialSummary.data;
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card className="bg-slate-100">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Tickets</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{summary?.total_tickets}</div>
        </CardContent>
      </Card>
      <Card className="bg-yellow-100">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Pending</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-yellow-600">
            {summary?.pending_tickets}
          </div>
        </CardContent>
      </Card>
      <Card className="bg-blue-100">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">In Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-blue-600">
            {summary?.inprogress_tickets}
          </div>
        </CardContent>
      </Card>
      <Card className="bg-red-100">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">High Priority</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-red-600">
            {summary?.high_priority_tickets}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SupportSummary;
