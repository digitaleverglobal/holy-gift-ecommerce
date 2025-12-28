import { Button } from "@/components/ui/button";
import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { getOrderSourcesCount } from "../actions";
import { BarChart3, TrendingUp, Calendar } from "lucide-react";
import { IOrderSource, OrderDetailsProps } from "../types";
import { Skeleton } from "@/components/ui/skeleton";

const OrderSource = ({
  data,
  queryString,
}: {
  data: OrderDetailsProps[];
  queryString?: any;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [sources, setSources] = useState<IOrderSource[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  console.log("OrderSource component received data:", data);
  console.log("OrderSource component received queryString:", queryString);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getOrderSourcesCount(queryString);
      console.log("Fetched order sources data:", data);
      setSources(data as IOrderSource[]);
    } catch (err) {
      console.error("Error fetching order sources:", err);
      setError("Failed to load order source data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchData();
    }
  }, [isOpen]);

  const totalOrders = sources.reduce((sum, source) => sum + source.count, 0);
  const activeSources = sources.filter((source) => source.is_active).length;
  const defaultSource = sources.find((source) => source.is_default);

  return (
    <div>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button className="gap-2 bg-emerald-500">
            <BarChart3 className="h-4 w-4" />
            Order Sources
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-7xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Order Source Analytics
              {sources.length > 0 && (
                <span className="text-sm font-normal text-gray-500">
                  ({sources.length} sources, {totalOrders} total orders)
                </span>
              )}
            </DialogTitle>
          </DialogHeader>

          {loading ? (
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

              {/* Source cards skeleton */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="border rounded-lg p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <Skeleton className="h-6 w-32 mb-2" />
                        <Skeleton className="h-4 w-48" />
                      </div>
                      <Skeleton className="h-6 w-8 rounded-full" />
                    </div>
                    <div className="space-y-2 mb-3">
                      <div className="flex justify-between items-center">
                        <Skeleton className="h-4 w-16" />
                        <Skeleton className="h-8 w-12" />
                      </div>
                      <div className="flex justify-between">
                        <Skeleton className="h-3 w-12" />
                        <Skeleton className="h-3 w-16" />
                      </div>
                      <div className="flex justify-between">
                        <Skeleton className="h-3 w-16" />
                        <Skeleton className="h-3 w-20" />
                      </div>
                    </div>
                    <Skeleton className="h-2 w-full mb-1" />
                    <Skeleton className="h-3 w-16 ml-auto" />
                  </div>
                ))}
              </div>
            </div>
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
              {sources.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                  <div className="bg-gradient-to-b from-blue-50 to-white/5 backdrop-blur-xs  p-4 rounded-lg text-[#212222] border border-blue-200">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp className="h-4 w-4 text-blue-600" />
                      <h4 className="text-2xl font-bold text-blue-700">
                        {totalOrders}
                      </h4>
                    </div>
                    <p className="text-sm text-blue-600">Total Orders</p>
                  </div>

                  <div className="bg-gradient-to-b from-emerald-50 to-white/5 backdrop-blur-xs  p-4 rounded-lg text-[#212222] border border-green-200">
                    <h4 className="text-2xl font-bold text-green-700">
                      {sources.length}
                    </h4>
                    <p className="text-sm text-green-600">Order Sources</p>
                  </div>

                  <div className="bg-gradient-to-b from-purple-50 to-white/5 backdrop-blur-xs  p-4 rounded-lg text-[#212222] border border-purple-200">
                    <h4 className="text-2xl font-bold text-purple-700">
                      {activeSources}
                    </h4>
                    <p className="text-sm text-purple-600">Active Sources</p>
                  </div>

                  <div className="bg-gradient-to-b from-orange-50 to-white/5 backdrop-blur-xs  p-4 rounded-lg text-[#212222] border border-orange-200">
                    <h4 className="text-2xl font-bold text-orange-700">
                      {defaultSource ? "Yes" : "No"}
                    </h4>
                    <p className="text-sm text-orange-600">Default Set</p>
                  </div>
                </div>
              )}

              {/* Order Sources Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {sources.map((source, index) => (
                  <div
                    key={source.id?.toString() || source.name}
                    className={`border rounded-lg p-4 transition-all hover:shadow-md ${
                      source.is_default
                        ? "border-yellow-300 bg-yellow-50"
                        : "border-gray-200 bg-white/5 backdrop-blur-xs"
                    } ${!source.is_active ? "opacity-60" : ""}`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-lg text-gray-900">
                            {source.name}
                          </h3>
                          {source.is_default && (
                            <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded-full">
                              Default
                            </span>
                          )}
                          {!source.is_active && (
                            <span className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded-full">
                              Inactive
                            </span>
                          )}
                        </div>

                        {source.description && (
                          <p className="text-sm text-gray-600 mb-2">
                            {source.description}
                          </p>
                        )}
                      </div>
                      <span className="bg-transparent border text-xs px-2 py-1 rounded-full min-w-6 text-center">
                        #{index + 1}
                      </span>
                    </div>

                    <div className="space-y-2 mb-3">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Orders:</span>
                        <span className="font-bold text-2xl text-primary">
                          {source.count}
                        </span>
                      </div>

                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Status:</span>
                        <span
                          className={`font-medium ${
                            source.is_active ? "text-green-600" : "text-red-600"
                          }`}
                        >
                          {source.is_active ? "Active" : "Inactive"}
                        </span>
                      </div>

                      {source.createdAt && (
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">Created:</span>
                          <span className="text-gray-600 flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(source.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Progress bar showing percentage of total orders */}
                    {totalOrders > 0 && (
                      <>
                        <div className="w-full bg-gray-200 rounded-full h-2 mb-1">
                          <div
                            className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                            style={{
                              width: `${(source.count / totalOrders) * 100}%`,
                            }}
                          ></div>
                        </div>
                        <div className="text-xs text-gray-500 text-right">
                          {((source.count / totalOrders) * 100).toFixed(1)}% of
                          total
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>

              {sources.length === 0 && !loading && (
                <div className="text-center py-12 text-gray-500">
                  <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No order sources available</p>
                  <p className="text-sm mt-2">
                    Order sources will appear here once they are created and
                    have orders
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

export default OrderSource;
