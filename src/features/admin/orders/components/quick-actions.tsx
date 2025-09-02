"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  Package,
  Globe,
  Users,
  UserCheck,
  MapPin,
  Truck,
  Eye,
  Printer,
  Download,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { QuickActionData } from "../types/order";

interface QuickActionsProps {
  data: QuickActionData;
  selectedStatus?: string;
}

export function QuickActions({ data, selectedStatus }: QuickActionsProps) {
  const [selectedAction, setSelectedAction] = useState<string | null>(null);

  const StatCard = ({
    title,
    count,
    icon: Icon,
    color,
  }: {
    title: string;
    count: number;
    icon: any;
    color: string;
  }) => (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-gray-600">
          {title}
        </CardTitle>
        <Icon className={`h-4 w-4 ${color}`} />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-gray-900">{count}</div>
      </CardContent>
    </Card>
  );

  const OrderItemsModal = () => (
    <DialogContent className="max-w-[95vw] w-full max-h-[95vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Order Items - Packing Product List</DialogTitle>
      </DialogHeader>
      <div className="space-y-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>SL</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Available Qty</TableHead>
              <TableHead>Order Qty</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Discount</TableHead>
              <TableHead>After Discount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.orderItems.map((item, index) => (
              <TableRow key={item.id}>
                <TableCell>{index + 1}</TableCell>
                <TableCell className="font-medium">
                  {item.productName}
                </TableCell>
                <TableCell>{item.availableQuantity}</TableCell>
                <TableCell>{item.quantity}</TableCell>
                <TableCell>৳{item.price}</TableCell>
                <TableCell>৳{item.discount}</TableCell>
                <TableCell>৳{item.afterDiscount}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <div className="flex gap-2 pt-4 border-t">
          <Button className="flex items-center gap-2">
            <Printer className="h-4 w-4" />
            Print
          </Button>
          <Button variant="outline" className="flex items-center gap-2">
            <Download className="h-4 w-4" />
            Export
          </Button>
        </div>
      </div>
    </DialogContent>
  );

  const DuplicateOrdersModal = () => (
    <DialogContent className="max-w-[95vw] w-full max-h-[95vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Duplicate Orders</DialogTitle>
      </DialogHeader>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>SL</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Mobile Number</TableHead>
            <TableHead>Total Orders</TableHead>
            <TableHead>Courier Success Rate</TableHead>
            <TableHead>Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.duplicateOrders.map((order, index) => (
            <TableRow key={order.id}>
              <TableCell>{index + 1}</TableCell>
              <TableCell className="font-medium">{order.name}</TableCell>
              <TableCell>{order.mobile}</TableCell>
              <TableCell>
                <div className="space-y-1">
                  <div>Total: {order.totalOrders}</div>
                  <div className="text-sm text-red-600">
                    Cancelled: {order.cancelledOrders}
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <div className="space-y-1">
                  <div>Total: {order.courierSuccessRate.total}</div>
                  <div className="text-sm text-green-600">
                    Success: {order.courierSuccessRate.success}
                  </div>
                  <div className="text-sm text-red-600">
                    Failed: {order.courierSuccessRate.failed}
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <Button
                  size="sm"
                  variant="outline"
                  className="flex items-center gap-1"
                >
                  <Eye className="h-3 w-3" />
                  View
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </DialogContent>
  );

  const StatsModal = ({
    title,
    data: statsData,
    icon: Icon,
  }: {
    title: string;
    data: { [key: string]: number };
    icon: any;
  }) => (
    <DialogContent className="max-w-[90vw] w-full max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Icon className="h-5 w-5" />
          {title}
        </DialogTitle>
      </DialogHeader>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {Object.entries(statsData).map(([key, count]) => (
          <StatCard
            key={key}
            title={key}
            count={count}
            icon={Icon}
            color="text-blue-600"
          />
        ))}
      </div>
    </DialogContent>
  );

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-gray-900">
          Quick Actions
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <Dialog>
            <DialogTrigger asChild>
              <Button
                variant="outline"
                className="flex flex-col items-center gap-2 h-auto py-4"
              >
                <Package className="h-5 w-5 text-blue-600" />
                <span className="text-sm">Order Items</span>
              </Button>
            </DialogTrigger>
            <OrderItemsModal />
          </Dialog>

          <Dialog>
            <DialogTrigger asChild>
              <Button
                variant="outline"
                className="flex flex-col items-center gap-2 h-auto py-4"
              >
                <Globe className="h-5 w-5 text-green-600" />
                <span className="text-sm">Order Source</span>
              </Button>
            </DialogTrigger>
            <StatsModal
              title="Order Sources"
              data={data.orderSources}
              icon={Globe}
            />
          </Dialog>

          <Dialog>
            <DialogTrigger asChild>
              <Button
                variant="outline"
                className="flex flex-col items-center gap-2 h-auto py-4"
              >
                <Users className="h-5 w-5 text-orange-600" />
                <span className="text-sm">Duplicate Orders</span>
              </Button>
            </DialogTrigger>
            <DuplicateOrdersModal />
          </Dialog>

          <Dialog>
            <DialogTrigger asChild>
              <Button
                variant="outline"
                className="flex flex-col items-center gap-2 h-auto py-4"
              >
                <UserCheck className="h-5 w-5 text-purple-600" />
                <span className="text-sm">Orders Employee</span>
              </Button>
            </DialogTrigger>
            <StatsModal
              title="Orders by Employee"
              data={data.employeeOrders}
              icon={UserCheck}
            />
          </Dialog>

          <Dialog>
            <DialogTrigger asChild>
              <Button
                variant="outline"
                className="flex flex-col items-center gap-2 h-auto py-4"
              >
                <MapPin className="h-5 w-5 text-red-600" />
                <span className="text-sm">Orders by Location</span>
              </Button>
            </DialogTrigger>
            <StatsModal
              title="Orders by Location"
              data={data.locationOrders}
              icon={MapPin}
            />
          </Dialog>

          <Dialog>
            <DialogTrigger asChild>
              <Button
                variant="outline"
                className="flex flex-col items-center gap-2 h-auto py-4"
              >
                <Truck className="h-5 w-5 text-cyan-600" />
                <span className="text-sm">Courier Status</span>
              </Button>
            </DialogTrigger>
            <StatsModal
              title="Courier Status"
              data={data.courierStatus}
              icon={Truck}
            />
          </Dialog>
        </div>
      </CardContent>
    </Card>
  );
}
