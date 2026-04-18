"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { OrderDetails } from "../../types/order_details";

interface CourierSuccessSectionProps {
  orderDetails: OrderDetails;
}

export function CourierSuccessSection({
  orderDetails,
}: CourierSuccessSectionProps) {
  const couriers = [
    { name: "Pathao", key: "pathao", color: "text-blue-600" },
    { name: "Steadfast", key: "steadfast", color: "text-green-600" },
    { name: "RedX", key: "redx", color: "text-red-600" },
    { name: "Paperfly", key: "paperfly", color: "text-purple-600" },
    { name: "Bizmation", key: "bizmation", color: "text-orange-600" },
    { name: "Total", key: "total", color: "text-gray-800" },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-gray-900">
          Courier Success Rate
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
          {couriers.map((courier) => {
            const data =
              orderDetails.courierSuccessRates[
                courier.key as keyof typeof orderDetails.courierSuccessRates
              ];
            return (
              <div key={courier.key} className="text-center space-y-3">
                <div className="relative w-20 h-20 mx-auto">
                  <svg
                    className="w-20 h-20 transform -rotate-90"
                    viewBox="0 0 36 36"
                  >
                    <path
                      className="text-gray-200"
                      stroke="currentColor"
                      strokeWidth="3"
                      fill="transparent"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <path
                      className={courier.color}
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeDasharray={`${data.percentage}, 100`}
                      strokeLinecap="round"
                      fill="transparent"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className={`text-sm font-bold ${courier.color}`}>
                      {data.percentage.toFixed(1)}%
                    </span>
                  </div>
                </div>
                <div>
                  <div className={`font-medium ${courier.color}`}>
                    {courier.name}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    <div>Total: {data.total}</div>
                    <div>Success: {data.success}</div>
                    <div>Failed: {data.failed}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
