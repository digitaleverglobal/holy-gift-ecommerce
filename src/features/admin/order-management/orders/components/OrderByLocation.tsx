import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { getOrdersByLocation } from "../actions";
import { IDistrictOrderCount } from "../types";
import { MapPin } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const OrderByLocation = ({
  queryString,
}: {
  queryString?: any;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [districts, setDistricts] = useState<IDistrictOrderCount[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await getOrdersByLocation(queryString);
      console.log(data);
      setDistricts(data as IDistrictOrderCount[]);
    } catch (error) {
      console.error("Error fetching district orders:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchData();
    }
  }, [isOpen, queryString]);

  return (
    <div>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button className="bg-emerald-500 ">
            <MapPin className="h-4 w-4" />
            District Orders
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-7xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Orders by District</DialogTitle>
          </DialogHeader>

          {loading ? (
            <div className="py-4 space-y-6">
              {/* Summary cards skeleton */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="border rounded-lg p-4">
                    <Skeleton className="h-8 w-20 mb-2" />
                    <Skeleton className="h-4 w-16" />
                  </div>
                ))}
              </div>

              {/* District cards skeleton */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-3">
                      <Skeleton className="h-6 w-32" />
                      <Skeleton className="h-6 w-8 rounded-full" />
                    </div>
                    <div className="space-y-2 mb-4">
                      <div className="flex justify-between">
                        <Skeleton className="h-4 w-12" />
                        <Skeleton className="h-4 w-8" />
                      </div>
                      <div className="flex justify-between">
                        <Skeleton className="h-4 w-16" />
                        <Skeleton className="h-4 w-16" />
                      </div>
                      <div className="flex justify-between">
                        <Skeleton className="h-4 w-16" />
                        <Skeleton className="h-4 w-16" />
                      </div>
                    </div>
                    <Skeleton className="h-2 w-full" />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="py-4">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-gradient-to-b from-pink-50 to-white/5 backdrop-blur-xs  p-4 rounded-lg text-[#212222] border">
                  <h4 className="text-2xl font-semibold">
                    {districts.reduce(
                      (sum, district) => sum + district.orderCount,
                      0
                    )}
                  </h4>
                  <p className="text-sm">Total Orders</p>
                </div>
                <div className="bg-gradient-to-b from-emerald-50 to-white/5 backdrop-blur-xs  p-4 rounded-lg text-[#212222] border">
                  <h4 className="text-2xl font-semibold">{districts.length}</h4>
                  <p className="text-sm">Districts Covered</p>
                </div>
                <div className="bg-gradient-to-b from-red-50 to-white/5 backdrop-blur-xs  p-4 rounded-lg text-[#212222] border">
                  <h4 className="text-2xl font-semibold">
                    ৳
                    {districts
                      .reduce((sum, district) => sum + district.totalRevenue, 0)
                      .toLocaleString()}
                  </h4>
                  <p className="text-sm">Total Revenue</p>
                </div>
              </div>

              {/* District Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {districts.map((district, index) => (
                  <div
                    key={district.district}
                    className="bg-white/5 backdrop-blur-xs border-gray-200 p-4 rounded-lg shadow-sm hover:shadow-md transition-shadow"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <h3 className="text-lg font-semibold text-gray-800">
                        {district.district || "Unknown District"}
                      </h3>
                      <span className="bg-transparent border  text-xs px-2 py-1 rounded-full">
                        #{index + 1}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Orders:</span>
                        <span className="font-semibold">
                          {district.orderCount}
                        </span>
                      </div>

                      <div className="flex justify-between">
                        <span className="text-gray-600">Revenue:</span>
                        <span className="font-semibold">
                          ৳{district.totalRevenue.toLocaleString()}
                        </span>
                      </div>

                      <div className="flex justify-between">
                        <span className="text-gray-600">Avg. Order:</span>
                        <span className="font-semibold">
                          ৳{district.averageOrderValue.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-gray-100">
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-emerald-500 h-2 rounded-full"
                          style={{
                            width: `${
                              (district.orderCount /
                                Math.max(
                                  ...districts.map((d) => d.orderCount)
                                )) *
                              100
                            }%`,
                          }}
                        ></div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {districts.length === 0 && !loading && (
                <div className="text-center py-8 text-gray-500">
                  <p>No district data available</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default OrderByLocation;
