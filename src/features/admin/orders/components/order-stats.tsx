"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  Package,
  Truck,
} from "lucide-react";
import { OrderStats } from "../types/order";

interface OrderStatsProps {
  stats: OrderStats;
}

const statusIcons: { [key: string]: any } = {
  delivered: CheckCircle,
  cancelled: XCircle,
  completed: CheckCircle,
  confirmed: Clock,
  damage: AlertTriangle,
  hand_delivery_completed: Package,
  processing: Clock,
  in_courier: Truck,
};

const statusColors: { [key: string]: string } = {
  delivered: "text-green-600",
  cancelled: "text-red-600",
  completed: "text-blue-600",
  confirmed: "text-yellow-600",
  damage: "text-orange-600",
  hand_delivery_completed: "text-purple-600",
  processing: "text-indigo-600",
  in_courier: "text-cyan-600",
};

export function OrderStat({ stats }: OrderStatsProps) {
  const totalOrders = Object.values(stats).reduce(
    (sum, stat) => sum + stat.count,
    0
  );

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
      {Object.entries(stats).map(([status, data]) => {
        const Icon = statusIcons[status] || Package;
        const colorClass = statusColors[status] || "text-gray-600";

        return (
          <Card key={status} className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 capitalize">
                {status.replace("_", " ")}
              </CardTitle>
              <Icon className={`h-4 w-4 ${colorClass}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {data.count}
              </div>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="secondary" className="text-xs">
                  {data.percentage.toFixed(1)}%
                </Badge>
                <p className="text-xs text-gray-500">of {totalOrders} orders</p>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
