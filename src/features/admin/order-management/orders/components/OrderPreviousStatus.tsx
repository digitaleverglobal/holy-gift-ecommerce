import { Button } from "@/components/ui/button";
import { useEffect, useState, ReactElement } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { getOrderPreviousStatusCount } from "../actions";
import { ICourierStatusCount } from "../types";
import {
  Loader2,
  Package,
  TrendingUp,
  DollarSign,
  ArrowLeft,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { FaWallet } from "react-icons/fa6";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Order statuses in lifecycle order
const orderStatusesInOrder = [
  { label: "Pending", value: "pending" },
  { label: "Processing", value: "processing" },
  { label: "Confirmed", value: "confirmed" },
  { label: "In Courier", value: "in_courier" },
  { label: "Delivered", value: "delivered" },
  { label: "Completed", value: "completed" },
  { label: "Hold", value: "hold" },
  { label: "Pending Return", value: "pending_return" },
  { label: "Returned", value: "returned" },
  { label: "Partially Returned", value: "partially_returned" },
  { label: "Cancelled", value: "cancelled" },
  { label: "Damaged", value: "damaged" },
  { label: "Hand Delivery", value: "hand_delivery" },
  { label: "Hand Delivery Completed", value: "hand_delivery_completed" },
  { label: "Incomplete", value: "in_complete" },
  { label: "Other", value: "other" },
];

const OrderPreviousStatus = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [previousStatuses, setPreviousStatuses] = useState<
    ICourierStatusCount[]
  >([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string>("completed");
  const searchParams = useSearchParams();

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      // Get date range from URL params
      const fromDate = searchParams.get("from") || undefined;
      const toDate = searchParams.get("to") || undefined;

      const data = await getOrderPreviousStatusCount(
        selectedStatus,
        fromDate,
        toDate
      );
      setPreviousStatuses(data);
    } catch (err) {
      console.error("Error fetching previous status data:", err);
      setError("Failed to load previous status data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchData();
    }
  }, [isOpen, selectedStatus, searchParams]);

  const totalOrders = previousStatuses.reduce(
    (sum, status) => sum + status.orderCount,
    0
  );
  const totalValue = previousStatuses.reduce(
    (sum, status) => sum + status.totalValue,
    0
  );
  const activeStatuses = previousStatuses.filter(
    (status) => status.orderCount > 0
  ).length;
  const avgOrderValue = totalOrders > 0 ? totalValue / totalOrders : 0;

  // Get date range for display
  const fromDate = searchParams.get("from");
  const toDate = searchParams.get("to");
  const dateRangeText =
    fromDate && toDate
      ? `${new Date(fromDate).toLocaleDateString()} - ${new Date(
          toDate
        ).toLocaleDateString()}`
      : "All time";

  // Get selected status label
  const selectedStatusLabel =
    orderStatusesInOrder.find((status) => status.value === selectedStatus)
      ?.label || "Unknown";

  // Loading skeleton component
  const LoadingSkeleton = () => (
    <div className="py-4 space-y-6">
      {/* Summary cards skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="border rounded-lg p-4">
            <Skeleton className="h-8 w-16 mb-2" />
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>

      {/* Status cards skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="border rounded-lg p-4">
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <Skeleton className="h-5 w-32 mb-2" />
                <Skeleton className="h-4 w-24" />
              </div>
              <Skeleton className="h-6 w-8 rounded-full" />
            </div>
            <div className="space-y-2 mb-3">
              <div className="flex justify-between items-center">
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-6 w-12" />
              </div>
              <div className="flex justify-between">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-3 w-16" />
              </div>
            </div>
            <Skeleton className="h-2 w-full mb-1" />
            <Skeleton className="h-3 w-16 ml-auto" />
          </div>
        ))}
      </div>
    </div>
  );

  const getStatusColor = (status: string) => {
    const colorMap: Record<string, string> = {
      pending: "text-[#333333] bg-white/5 backdrop-blur-xs border-yellow-200",
      processing: "text-[#333333] bg-white/5 backdrop-blur-xs border-blue-200",
      delivered: "text-[#333333] bg-white/5 backdrop-blur-xs border-green-200",
      completed:
        "text-[#333333] bg-white/5 backdrop-blur-xs border-emerald-200",
      in_courier:
        "text-[#333333] bg-white/5 backdrop-blur-xs border-purple-200",
      cancelled: "text-[#333333] bg-white/5 backdrop-blur-xs border-red-200",
      returned: "text-[#333333] bg-white/5 backdrop-blur-xs border-orange-200",
      partially_returned:
        "text-[#333333] bg-white/5 backdrop-blur-xs border-orange-200",
      confirmed: "text-[#333333] bg-white/5 backdrop-blur-xs border-cyan-200",
      hold: "text-[#333333] bg-white/5 backdrop-blur-xs border-amber-200",
      pending_return:
        "text-[#333333] bg-white/5 backdrop-blur-xs border-yellow-200",
      damaged: "text-[#333333] bg-white/5 backdrop-blur-xs border-red-200",
      hand_delivery:
        "text-[#333333] bg-white/5 backdrop-blur-xs border-indigo-200",
      hand_delivery_completed:
        "text-[#333333] bg-white/5 backdrop-blur-xs border-indigo-200",
      other: "text-[#333333] bg-white/5 backdrop-blur-xs border-gray-200",
      in_complete: "text-[#333333] bg-white/5 backdrop-blur-xs border-rose-200",
    };
    return colorMap[status] || "text-gray-600 bg-gray-50 border-gray-200";
  };

  const getStatusIcon = (status: string) => {
    const iconMap: Record<string, ReactElement> = {
      pending: <Loader2 className="h-4 w-4 text-yellow-600" />,
      processing: <Package className="h-4 w-4 text-blue-600" />,
      delivered: <Package className="h-4 w-4 text-green-600" />,
      completed: <Package className="h-4 w-4 text-emerald-600" />,
      in_courier: <Package className="h-4 w-4 text-purple-600" />,
      cancelled: <Package className="h-4 w-4 text-red-600" />,
      returned: <Package className="h-4 w-4 text-orange-600" />,
      partially_returned: <Package className="h-4 w-4 text-orange-500" />,
      confirmed: <Package className="h-4 w-4 text-cyan-600" />,
      hold: <Package className="h-4 w-4 text-amber-600" />,
      pending_return: <Package className="h-4 w-4 text-yellow-500" />,
      damaged: <Package className="h-4 w-4 text-red-500" />,
      hand_delivery: <Package className="h-4 w-4 text-indigo-600" />,
      hand_delivery_completed: <Package className="h-4 w-4 text-indigo-700" />,
      other: <Package className="h-4 w-4 text-gray-600" />,
      in_complete: <Package className="h-4 w-4 text-rose-600" />,
    };
    return iconMap[status] || <Package className="h-4 w-4 text-gray-600" />;
  };

  return (
    <div>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button className="gap-2 bg-emerald-500 ">
            <ArrowLeft className="h-4 w-4" />
            Order Previous Status
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-7xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              Order Previous Status Analytics
              {previousStatuses.length > 0 && !loading && (
                <span className="text-sm font-normal text-gray-500">
                  ({activeStatuses} statuses, {totalOrders} total orders)
                </span>
              )}
            </DialogTitle>
            <p className="text-sm text-gray-600 mt-1">
              Date Range: {dateRangeText} | Before Status: {selectedStatusLabel}
            </p>
          </DialogHeader>

          {/* Status Selector */}
          <div className="mb-4">
            <label className="block text-sm font-medium mb-2">
              Select Target Status (show statuses before this):
            </label>
            <Select value={selectedStatus} onValueChange={setSelectedStatus}>
              <SelectTrigger className="w-full max-w-xs">
                <SelectValue placeholder="Select a status" />
              </SelectTrigger>
              <SelectContent>
                {orderStatusesInOrder.map((status) => (
                  <SelectItem key={status.value} value={status.value}>
                    {status.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {loading ? (
            <LoadingSkeleton />
          ) : error ? (
            <div className="flex justify-center items-center py-12 text-red-500">
              <p>{error}</p>
              <Button
                variant="outline"
                size="sm"
                className="ml-4"
                onClick={fetchData}
              >
                Retry
              </Button>
            </div>
          ) : (
            <div className="py-4">
              {/* Summary Statistics */}
              {previousStatuses.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                  <div className="bg-gradient-to-b from-blue-50 to-white/5 backdrop-blur-xs p-4 rounded-lg border border-blue-200">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp className="h-4 w-4 text-blue-600" />
                      <h4 className="text-2xl font-bold text-blue-700">
                        {totalOrders}
                      </h4>
                    </div>
                    <p className="text-sm text-blue-600">Total Orders</p>
                  </div>

                  <div className="bg-gradient-to-b from-green-50 to-white/5 backdrop-blur-xs p-4 rounded-lg border border-green-200">
                    <div className="flex items-center gap-2 mb-2">
                      <FaWallet className="h-4 w-4 text-green-600" />
                      <h4 className="text-2xl font-semibold text-green-700">
                        ৳{totalValue.toFixed(0)}
                      </h4>
                    </div>
                    <p className="text-sm text-green-600">Total Value</p>
                  </div>

                  <div className="bg-gradient-to-b from-purple-50 to-white/5 backdrop-blur-xs p-4 rounded-lg border border-purple-200">
                    <h4 className="text-2xl font-semibold text-purple-700">
                      {activeStatuses}
                    </h4>
                    <p className="text-sm text-purple-600">Active Statuses</p>
                  </div>

                  <div className="bg-gradient-to-b from-orange-50 to-white/5 backdrop-blur-xs p-4 rounded-lg border border-orange-200">
                    <div className="flex items-center gap-2 mb-2">
                      <Package className="h-4 w-4 text-orange-600" />
                      <h4 className="text-2xl font-semibold text-orange-700">
                        ৳{avgOrderValue.toFixed(0)}
                      </h4>
                    </div>
                    <p className="text-sm text-orange-600">Avg Order Value</p>
                  </div>
                </div>
              )}

              {/* Order Status Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {previousStatuses.map((status, index) => (
                  <div
                    key={status.status}
                    className={`border rounded-lg p-4 transition-all hover:shadow-md ${getStatusColor(
                      status.status
                    )}`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          {getStatusIcon(status.status)}
                          <h3 className="font-semibold text-lg">
                            {status.statusLabel}
                          </h3>
                        </div>
                      </div>
                      <span className="bg-transparent text-[#333333] border text-xs px-2 py-1 rounded-full min-w-6 text-center">
                        #{index + 1}
                      </span>
                    </div>

                    <div className="space-y-2 mb-3">
                      <div className="flex justify-between items-center">
                        <span className="opacity-75">Orders:</span>
                        <span className="font-bold text-2xl text-[#333333]">
                          {status.orderCount}
                        </span>
                      </div>

                      <div className="flex justify-between text-sm">
                        <span className="opacity-75">Total Value:</span>
                        <span className="font-medium">
                          ৳{status.totalValue.toFixed(0)}
                        </span>
                      </div>

                      <div className="flex justify-between text-sm">
                        <span className="opacity-75">Avg Value:</span>
                        <span className="font-medium">
                          ৳{status.averageOrderValue.toFixed(0)}
                        </span>
                      </div>
                    </div>

                    {/* Progress bar showing percentage of total orders */}
                    {totalOrders > 0 && (
                      <>
                        <div className="w-full bg-gray-200 rounded-full h-2 mb-1">
                          <div
                            className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                            style={{
                              width: `${
                                (status.orderCount / totalOrders) * 100
                              }%`,
                            }}
                          ></div>
                        </div>
                        <div className="text-xs opacity-75 text-right">
                          {((status.orderCount / totalOrders) * 100).toFixed(1)}
                          % of total
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>

              {previousStatuses.length === 0 && !loading && (
                <div className="text-center py-12 text-gray-500">
                  <ArrowLeft className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No previous status data available</p>
                  <p className="text-sm mt-2">
                    Previous statuses will appear here for orders before "
                    {selectedStatusLabel}"
                  </p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default OrderPreviousStatus;
