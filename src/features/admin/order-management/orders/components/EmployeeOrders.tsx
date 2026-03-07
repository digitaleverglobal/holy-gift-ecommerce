import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { getEmployeeOrderCount } from "../actions";
import { IEmployeeOrderCount } from "../types";
import { Users } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const EmployeeOrders = ({
  queryString,
}: {
  queryString?: any;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [employees, setEmployees] = useState<IEmployeeOrderCount[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getEmployeeOrderCount(queryString);
      console.log(data);
      setEmployees(data as IEmployeeOrderCount[]);
    } catch (err) {
      console.error("Error fetching employee orders:", err);
      setError("Failed to load employee data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchData();
    }
  }, [isOpen, queryString]);

  const totalOrders = employees.reduce((sum, emp) => sum + emp.orderCount, 0);

  return (
    <div>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button className="bg-emerald-500 ">
            <Users className="h-4 w-4" />
            Employee Orders
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-7xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              Employee Order Distribution
              {employees.length > 0 && (
                <span className="text-sm font-normal text-gray-500">
                  ({employees.length} employees, {totalOrders} total orders)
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
                    <Skeleton className="h-4 w-24" />
                  </div>
                ))}
              </div>

              {/* Employee cards skeleton */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="border rounded-lg p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <Skeleton className="h-6 w-32 mb-2" />
                        <Skeleton className="h-4 w-40" />
                      </div>
                      <Skeleton className="h-6 w-8 rounded-full" />
                    </div>
                    <div className="space-y-2 mb-3">
                      <div className="flex justify-between items-center">
                        <Skeleton className="h-4 w-20" />
                        <Skeleton className="h-6 w-12" />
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
              {/* Summary Stats */}
              {employees.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                  <div className="bg-gradient-to-b from-pink-50 to-white/5 backdrop-blur-xs  p-4 rounded-lg text-[#212222] border">
                    <h4 className="text-2xl font-bold text-blue-700">
                      {totalOrders}
                    </h4>
                    <p className="text-sm text-blue-600">Total Orders</p>
                  </div>
                  <div className="bg-gradient-to-b from-emerald-50 to-white/5 backdrop-blur-xs  p-4 rounded-lg text-[#212222] border">
                    <h4 className="text-2xl font-bold text-green-700">
                      {employees.length}
                    </h4>
                    <p className="text-sm text-green-600">Active Employees</p>
                  </div>
                  <div className="bg-gradient-to-b from-purple-50 to-white/5 backdrop-blur-xs  p-4 rounded-lg text-[#212222] border">
                    <h4 className="text-2xl font-bold text-purple-700">
                      {Math.round(totalOrders / employees.length)}
                    </h4>
                    <p className="text-sm text-purple-600">Avg per Employee</p>
                  </div>
                  <div className="bg-gradient-to-b from-orange-50 to-white/5 backdrop-blur-xs  p-4 rounded-lg text-[#212222] border">
                    <h4 className="text-2xl font-bold text-orange-700">
                      {Math.max(...employees.map((emp) => emp.orderCount))}
                    </h4>
                    <p className="text-sm text-orange-600">Most Orders</p>
                  </div>
                </div>
              )}

              {/* Employee Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {employees.map((employee, index) => (
                  <div
                    key={employee.employeeId}
                    className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow bg-white/5 backdrop-blur-xs "
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-semibold text-lg text-gray-900">
                          {employee.employeeName || "Unnamed Employee"}
                        </h3>
                        <p className="text-sm text-gray-600 truncate">
                          {employee.employeeEmail}
                        </p>
                      </div>
                      <span className="bg-transparent border  text-xs px-2 py-1 rounded-full min-w-6 text-center">
                        #{index + 1}
                      </span>
                    </div>

                    <div className="space-y-2 mb-3">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Orders Assigned:</span>
                        <span className="font-bold text-xl text-primary">
                          {employee.orderCount}
                        </span>
                      </div>

                      {employee.assignedAt && (
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">Last Assigned:</span>
                          <span className="text-gray-600">
                            {new Date(employee.assignedAt).toLocaleDateString()}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Progress bar showing percentage of total orders */}
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                        style={{
                          width: `${
                            (employee.orderCount / totalOrders) * 100
                          }%`,
                        }}
                      ></div>
                    </div>
                    <div className="text-xs text-gray-500 mt-1 text-right">
                      {((employee.orderCount / totalOrders) * 100).toFixed(1)}%
                      of total
                    </div>
                  </div>
                ))}
              </div>

              {employees.length === 0 && !loading && (
                <div className="text-center py-12 text-gray-500">
                  <p>No employee order data available</p>
                  <p className="text-sm mt-2">
                    Employees will appear here once they are assigned orders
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

export default EmployeeOrders;
