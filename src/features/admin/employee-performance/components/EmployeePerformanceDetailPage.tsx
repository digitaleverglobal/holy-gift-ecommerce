"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import {
  User,
  Phone,
  Mail,
  Calendar,
  TrendingUp,
  CheckCircle,
  XCircle,
  Clock,
  Truck,
  AlertCircle,
  Target,
} from "lucide-react";
import { EmployeePerformanceDetail } from "../types/employee-performance.types";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDistanceToNow } from "date-fns";

interface EmployeePerformanceDetailPageProps {
  employeeDetail: EmployeePerformanceDetail;
}

export function EmployeePerformanceDetailPage({
  employeeDetail,
}: EmployeePerformanceDetailPageProps) {
  const { employee, statusBreakdown, recentOrders, performanceHistory } =
    employeeDetail;

  // Get performance color
  const getPerformanceColor = (percentage: number) => {
    if (percentage >= 80) return "text-green-600 bg-green-100 rounded-md";
    if (percentage >= 60) return "text-blue-600 bg-blue-100 rounded-md";
    if (percentage >= 40) return "text-yellow-600 bg-yellow-100 rounded-md";
    return "text-red-600 bg-red-100 rounded-md";
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-BD", {
      style: "currency",
      currency: "BDT",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case "completed":
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case "delivered":
        return <Truck className="h-4 w-4 text-blue-600" />;
      case "cancelled":
        return <XCircle className="h-4 w-4 text-red-600" />;
      case "pending":
        return <Clock className="h-4 w-4 text-yellow-600" />;
      case "processing":
        return <AlertCircle className="h-4 w-4 text-orange-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "completed":
        return "bg-green-100 text-green-800";
      case "delivered":
        return "bg-blue-100 text-blue-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "processing":
        return "bg-orange-100 text-orange-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="space-y-6">
      {/* Employee Header */}
      <Card className="bg-gradient-to-br from-emerald-50 to-white">
        <CardContent className="">
          <div className="flex items-center gap-4">
            <Avatar className="h-20 w-20">
              <AvatarImage src={employee.image} alt={employee.name} />
              <AvatarFallback className="text-lg">
                {employee.name
                  ?.split(" ")
                  .map((n) => n[0])
                  .join("")
                  .toUpperCase() || "U"}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <h1 className="text-2xl font-semibold">
                {employee.name || "Unknown Employee"}
              </h1>
              <div className="flex flex-wrap gap-4 mt-2 text-sm text-gray-600">
                <div className="flex items-center gap-1">
                  <Mail className="h-4 w-4" />
                  {employee.email}
                </div>
                {employee.phone && (
                  <div className="flex items-center gap-1">
                    <Phone className="h-4 w-4" />
                    {employee.phone}
                  </div>
                )}

                {employeeDetail.lastActiveDate && (
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    Last active{" "}
                    {formatDistanceToNow(
                      new Date(employeeDetail.lastActiveDate),
                      { addSuffix: true }
                    )}
                  </div>
                )}
              </div>
            </div>
            <div className="text-right space-y-2">
              <div>
                <div className="text-3xl font-bold ">
                  <span
                    className={getPerformanceColor(
                      employeeDetail.performancePercentage
                    )}
                  >
                    {employeeDetail.performancePercentage.toFixed(1)}%
                  </span>
                </div>
                <div className="text-sm text-gray-600">Performance</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-emerald-600">
                  {formatCurrency(employeeDetail.totalOrderAmount || 0)}
                </div>
                <div className="text-sm text-gray-600">Total Amount</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Assigned
            </CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {employeeDetail.totalAssigned}
            </div>
            <p className="text-xs font-semibold text-blue-600">
              {formatCurrency(employeeDetail.totalAssignedAmount || 0)}
            </p>
            <p className="text-xs text-muted-foreground">Orders assigned</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {employeeDetail.completedOrders}
            </div>
            <p className="text-xs font-semibold text-green-700">
              {formatCurrency(employeeDetail.completedAmount || 0)}
            </p>
            <p className="text-xs text-muted-foreground">
              Successfully completed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Delivered</CardTitle>
            <Truck className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {employeeDetail.deliveredOrders}
            </div>
            <p className="text-xs font-semibold text-blue-700">
              {formatCurrency(employeeDetail.deliveredAmount || 0)}
            </p>
            <p className="text-xs text-muted-foreground">Orders delivered</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Performance</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Progress
                value={employeeDetail.performancePercentage}
                className="h-2"
              />
              <div className="text-2xl font-bold">
                {employeeDetail.performancePercentage.toFixed(1)}%
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Status Breakdown */}
      <Card className="bg-gradient-to-tl from-emerald-50 to-amber-50 ">
        <CardHeader>
          <CardTitle>Order Status Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">
                {statusBreakdown.pending}
              </div>
              <div className="text-xs text-gray-600">Pending</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">
                {statusBreakdown.processing}
              </div>
              <div className="text-xs text-gray-600">Processing</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {statusBreakdown.completed}
              </div>
              <div className="text-xs text-gray-600">Completed</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {statusBreakdown.delivered}
              </div>
              <div className="text-xs text-gray-600">Delivered</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">
                {statusBreakdown.cancelled}
              </div>
              <div className="text-xs text-gray-600">Cancelled</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {statusBreakdown.returned}
              </div>
              <div className="text-xs text-gray-600">Returned</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-indigo-600">
                {statusBreakdown.in_courier}
              </div>
              <div className="text-xs text-gray-600">In Courier</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-600">
                {statusBreakdown.others}
              </div>
              <div className="text-xs text-gray-600">Others</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recent Orders */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Orders</CardTitle>
        </CardHeader>
        <CardContent>
          {recentOrders.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order ID</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentOrders.map((order) => (
                  <TableRow key={order._id}>
                    <TableCell className="font-mono">
                      {order.reference_no || order._id.slice(-8)}
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{order.customer.name}</div>
                        <div className="text-sm text-gray-500">
                          {order.customer.phone}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getStatusIcon(order.order_status)}
                        <Badge className={getStatusColor(order.order_status)}>
                          {order.order_status}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>{formatCurrency(order.grand_total)}</TableCell>
                    <TableCell>
                      {formatDistanceToNow(new Date(order.createdAt), {
                        addSuffix: true,
                      })}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <p>No recent orders found for this employee.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
