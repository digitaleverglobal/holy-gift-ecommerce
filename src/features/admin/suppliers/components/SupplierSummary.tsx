import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/utils/formatCurrency";
import { DollarSign, Users, Users2 } from "lucide-react";
import React, { use } from "react";
import { SupplierSummaryResponse } from "../types/supplier.types";

const SupplierSummary = ({
  suppliersSummaryResponse,
}: {
  suppliersSummaryResponse: Promise<SupplierSummaryResponse>;
}) => {
  const statsData = use(suppliersSummaryResponse);
  const stats = statsData.data;
  return (
    <div className="grid gap-4 md:grid-cols-4">
      <Card className="border-l-4 border-l-blue-500">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Suppliers</CardTitle>
          <Users2 className="h-4 w-4 text-blue-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-blue-600">
            {stats.total_suppliers}
          </div>
          <p className="text-xs text-muted-foreground">
            All registered suppliers
          </p>
        </CardContent>
      </Card>

      <Card className="border-l-4 border-l-red-500">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            With Outstanding Due
          </CardTitle>
          <DollarSign className="h-4 w-4 text-red-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-red-600">
            {stats.suppliers_with_due}
          </div>
          <p className="text-xs text-muted-foreground">
            Suppliers with pending payments
          </p>
        </CardContent>
      </Card>

      <Card className="border-l-4 border-l-orange-500">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Total Outstanding
          </CardTitle>
          <DollarSign className="h-4 w-4 text-orange-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-orange-600">
            {formatCurrency(stats.total_due_amount)}
          </div>
          <p className="text-xs text-muted-foreground">Total amount owed</p>
        </CardContent>
      </Card>

      <Card className="border-l-4 border-l-green-500">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Recent Suppliers
          </CardTitle>
          <Users className="h-4 w-4 text-green-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-green-600">
            {stats.recent_suppliers}
          </div>
          <p className="text-xs text-muted-foreground">Added this month</p>
        </CardContent>
      </Card>
    </div>
  );
};

export default SupplierSummary;
