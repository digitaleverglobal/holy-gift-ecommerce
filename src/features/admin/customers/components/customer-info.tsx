"use client";

import { Phone, MessageCircle, Copy, Calendar } from "lucide-react";
import { useCan } from "@/hook/useCan";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Customer } from "../types/customer";
import { formatDate, formatSuccessRate } from "../utils/customer";
import { toast } from "sonner";

interface CustomerInfoProps {
  customer: Customer;
}

export function CustomerInfo({ customer }: CustomerInfoProps) {
  const canContact = useCan()(PERMISSIONS.CUSTOMER.CONTACT);
  const handleCopyPhone = (phone: string) => {
    navigator.clipboard.writeText(phone);
    toast.info("Phone Number Copied");
  };

  const handleWhatsApp = (phone: string) => {
    window.open(`https://wa.me/${phone.replace("+", "")}`, "_blank");
  };

  const handleCall = (phone: string) => {
    window.open(`tel:${phone}`, "_self");
  };

  return (
    <div className="space-y-3">
      <div>
        <div className="font-medium text-gray-900">
          {customer.customer_info.name}
        </div>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-sm text-gray-600">
            {customer.customer_info.phone}
          </span>
          {canContact && (
            <div className="flex gap-1">
              <Button
                size="sm"
                variant="ghost"
                className="h-6 w-6 p-0 hover:bg-blue-50"
                onClick={() => handleCall(customer.customer_info.phone)}
              >
                <Phone className="h-3 w-3 text-blue-600" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-6 w-6 p-0 hover:bg-green-50"
                onClick={() => handleWhatsApp(customer.customer_info.phone)}
              >
                <MessageCircle className="h-3 w-3 text-green-600" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-6 w-6 p-0 hover:bg-gray-50"
                onClick={() => handleCopyPhone(customer.customer_info.phone)}
              >
                <Copy className="h-3 w-3 text-gray-600" />
              </Button>
            </div>
          )}
        </div>
        <div className="flex items-center gap-1 mt-1 text-xs text-gray-500">
          <Calendar className="h-3 w-3" />
          <span>Joined {formatDate(customer.created_at)}</span>
        </div>
      </div>
    </div>
  );
}

interface SuccessRateProgressProps {
  successRate: number;
  totalOrders: number;
  completedOrders: number;
}

export function SuccessRateProgress({
  successRate,
  totalOrders,
  completedOrders,
}: SuccessRateProgressProps) {
  const getProgressColor = (rate: number) => {
    if (rate >= 80) return "bg-green-500";
    if (rate >= 60) return "bg-yellow-500";
    return "bg-red-500";
  };

  return (
    <div className="space-y-2">
      <div className="flex justify-between text-sm">
        <span className="text-gray-600">Success Rate</span>
        <span className="font-medium">
          {formatSuccessRate(successRate.toString())}
        </span>
      </div>
      <Progress value={successRate} className="h-2" />
      <div className="text-xs text-gray-500">
        {completedOrders}/{totalOrders} orders completed
      </div>
    </div>
  );
}

interface ProductListProps {
  products: string[];
  maxShow?: number;
}

export function ProductList({ products, maxShow = 3 }: ProductListProps) {
  const visibleProducts = products.slice(0, maxShow);
  const remainingCount = products.length - maxShow;

  return (
    <div className="flex flex-wrap gap-1">
      {visibleProducts.map((product, index) => (
        <Badge key={index} variant="secondary" className="text-xs">
          {product}
        </Badge>
      ))}
      {remainingCount > 0 && (
        <Badge variant="outline" className="text-xs">
          +{remainingCount} more
        </Badge>
      )}
    </div>
  );
}
