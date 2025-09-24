"use client";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { ORDER_STATUS_TABS } from "../types/order-management";

interface OrderStatusTabsProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  tabCounts: { [key: string]: number };
  className?: string;
}

export function OrderStatusTabs({
  activeTab,
  onTabChange,
  tabCounts,
  className,
}: OrderStatusTabsProps) {
  return (
    <div className={cn("w-full", className)}>
      <Tabs value={activeTab} onValueChange={onTabChange}>
        <TabsList className="w-full justify-start overflow-x-auto bg-transparent border-b rounded-none h-auto p-0">
          {ORDER_STATUS_TABS.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className={cn(
                "relative h-12 rounded-none border-b-2 border-transparent bg-transparent px-4 py-2 font-medium text-muted-foreground transition-colors hover:text-foreground data-[state=active]:border-primary data-[state=active]:text-foreground data-[state=active]:shadow-none whitespace-nowrap",
                activeTab === tab.value && "text-primary border-primary"
              )}
            >
              <div className="flex items-center gap-2">
                <span>{tab.label}</span>
                {tabCounts[tab.value] !== undefined && (
                  <Badge
                    variant={activeTab === tab.value ? "default" : "secondary"}
                    className={cn(
                      "min-w-[1.5rem] h-5 text-xs font-medium rounded-full",
                      activeTab === tab.value
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {tabCounts[tab.value] || 0}
                  </Badge>
                )}
              </div>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </div>
  );
}

// Status badge component for displaying status with consistent styling
export function OrderStatusBadge({ status }: { status: string }) {
  const getStatusColor = (status: string) => {
    const statusMap: { [key: string]: string } = {
      pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
      confirmed: "bg-blue-100 text-blue-800 border-blue-200",
      failed: "bg-red-100 text-red-800 border-red-200",
      hold: "bg-orange-100 text-orange-800 border-orange-200",
      in_courier: "bg-purple-100 text-purple-800 border-purple-200",
      processing: "bg-indigo-100 text-indigo-800 border-indigo-200",
      cod_changed: "bg-amber-100 text-amber-800 border-amber-200",
      delivered: "bg-green-100 text-green-800 border-green-200",
      completed: "bg-emerald-100 text-emerald-800 border-emerald-200",
      cancelled: "bg-gray-100 text-gray-800 border-gray-200",
      pending_return: "bg-pink-100 text-pink-800 border-pink-200",
      returned: "bg-rose-100 text-rose-800 border-rose-200",
    };

    return statusMap[status] || "bg-gray-100 text-gray-800 border-gray-200";
  };

  const getStatusLabel = (status: string) => {
    const labelMap: { [key: string]: string } = {
      pending: "Pending",
      confirmed: "Confirmed",
      failed: "Failed",
      hold: "Hold",
      in_courier: "In Courier",
      processing: "Processing",
      cod_changed: "COD Changed",
      delivered: "Delivered",
      completed: "Completed",
      cancelled: "Cancelled",
      pending_return: "Pending Return",
      returned: "Returned",
    };

    return labelMap[status] || status;
  };

  return (
    <Badge
      variant="outline"
      className={cn("text-xs font-medium border", getStatusColor(status))}
    >
      {getStatusLabel(status)}
    </Badge>
  );
}
