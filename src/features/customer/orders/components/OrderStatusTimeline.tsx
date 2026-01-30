"use client";

import {
  Check,
  Package,
  Clock,
  Truck,
  CheckCircle2,
  XCircle,
  RotateCcw,
} from "lucide-react";
import { Card } from "@/components/ui/card";

interface TimelineStep {
  status: string;
  label: string;
  icon: React.ReactNode;
}

interface OrderStatusTimelineProps {
  currentStatus: string;
}

const allSteps: TimelineStep[] = [
  {
    status: "pending",
    label: "Order Placed",
    icon: <Package className="w-4 h-4" />,
  },
  {
    status: "confirmed",
    label: "Confirmed",
    icon: <CheckCircle2 className="w-4 h-4" />,
  },
  {
    status: "processing",
    label: "Processing",
    icon: <Clock className="w-4 h-4" />,
  },
  {
    status: "in_courier",
    label: "In Courier",
    icon: <Truck className="w-4 h-4" />,
  },
  {
    status: "delivered",
    label: "Delivered",
    icon: <Check className="w-4 h-4" />,
  },
];

const statusOrder = [
  "pending",
  "confirmed",
  "processing",
  "in_courier",
  "delivered",
  "completed",
];

const getStepState = (
  stepStatus: string,
  currentStatus: string,
): "completed" | "current" | "upcoming" | "cancelled" | "returned" => {
  // Handle special statuses
  if (currentStatus === "cancelled") return "cancelled";
  if (currentStatus === "returned") return "returned";
  if (currentStatus === "hold") return "current";

  const currentIndex = statusOrder.indexOf(currentStatus);
  const stepIndex = statusOrder.indexOf(stepStatus);

  if (stepIndex < currentIndex) return "completed";
  if (stepIndex === currentIndex) return "current";
  return "upcoming";
};

export function OrderStatusTimeline({
  currentStatus,
}: OrderStatusTimelineProps) {
  // Handle cancelled or returned orders differently
  if (currentStatus === "cancelled") {
    return (
      <Card className="p-6 bg-red-50 border-red-200">
        <div className="flex items-center gap-3 text-red-700">
          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center border border-red-200">
            <XCircle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-sm">Order Cancelled</h3>
            <p className="text-xs text-red-600">
              This order has been cancelled
            </p>
          </div>
        </div>
      </Card>
    );
  }

  if (currentStatus === "returned") {
    return (
      <Card className="p-6 bg-orange-50 border-orange-200">
        <div className="flex items-center gap-3 text-orange-700">
          <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center border border-orange-200">
            <RotateCcw className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-sm">Order Returned</h3>
            <p className="text-xs text-orange-600">
              This order has been returned
            </p>
          </div>
        </div>
      </Card>
    );
  }

  // For completed status, show all steps as completed
  const stepsToShow =
    currentStatus === "completed"
      ? [
          ...allSteps,
          {
            status: "completed",
            label: "Completed",
            icon: <Check className="w-4 h-4" />,
          },
        ]
      : allSteps;

  return (
    <Card className="p-6 bg-gradient-to-tl from-yellow-100 via-white to-white border-emerald-200">
      <h2 className="text-base font-semibold text-gray-900 mb-0">
        Order Tracking
      </h2>

      <div className="relative">
        {/* Timeline line - hidden on mobile for cleaner look */}
        <div className="hidden sm:block absolute left-5 top-5 bottom-5 w-0.5 bg-gray-200" />

        <div className="space-y-6">
          {stepsToShow.map((step, index) => {
            const state = getStepState(step.status, currentStatus);
            const isCompleted = state === "completed";
            const isCurrent = state === "current";
            const isUpcoming = state === "upcoming";

            return (
              <div
                key={step.status}
                className="relative flex items-start gap-4"
              >
                {/* Step indicator */}
                <div className="relative z-10 flex-shrink-0">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                      isCompleted
                        ? "bg-emerald-500 border-emerald-500 text-white"
                        : isCurrent
                          ? "bg-emerald-50 border-emerald-500 text-emerald-600"
                          : "bg-white border-gray-300 text-gray-400"
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="w-5 h-5" strokeWidth={3} />
                    ) : (
                      step.icon
                    )}
                  </div>

                  {/* Connecting line for mobile */}
                  {index < stepsToShow.length - 1 && (
                    <div
                      className={`sm:hidden absolute left-1/2 top-10 w-0.5 h-6 -ml-px ${
                        isCompleted ? "bg-emerald-500" : "bg-gray-200"
                      }`}
                    />
                  )}
                </div>

                {/* Step content */}
                <div className="flex-1 pt-1.5">
                  <h3
                    className={`font-semibold text-sm mb-0.5 ${
                      isCompleted || isCurrent
                        ? "text-gray-900"
                        : "text-gray-400"
                    }`}
                  >
                    {step.label}
                  </h3>
                  <p
                    className={`text-xs ${
                      isCurrent
                        ? "text-emerald-600 font-medium"
                        : isCompleted
                          ? "text-gray-500"
                          : "text-gray-400"
                    }`}
                  >
                    {isCurrent
                      ? "In Progress"
                      : isCompleted
                        ? "Completed"
                        : "Pending"}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
