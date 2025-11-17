"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Copy, Eye, Ban } from "lucide-react";
import { OrderDetails } from "../../types/order_details";
import { bdDistricts, customerTags } from "../../data/order-details";
import { orderTags } from "../../data/order";
import { copyToClipboard } from "@/utils/copyUtils";

interface ShippingAddressSectionProps {
  orderDetails: OrderDetails;
  onUpdate: (field: string, value: string) => void;
}

export function ShippingAddressSection({
  orderDetails,
  onUpdate,
}: ShippingAddressSectionProps) {
  const [isBlocked, setIsBlocked] = useState(false);

  const handleCopy = (text: string) => {
    copyToClipboard(text);
  };

  const handleBlock = () => {
    setIsBlocked(!isBlocked);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-gray-900">
          Shipping Address
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Mobile Number */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Mobile Number
            </label>
            <div className="flex gap-2">
              <Input
                value={orderDetails.shippingAddress.mobile}
                onChange={(e) => onUpdate("mobile", e.target.value)}
                className="flex-1"
              />
              <Button
                variant={isBlocked ? "destructive" : "outline"}
                size="sm"
                onClick={handleBlock}
                className="px-3"
              >
                <Ban className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Alternative Number */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Alternative Number
            </label>
            <Input
              value={orderDetails.shippingAddress.alternativeNumber}
              onChange={(e) => onUpdate("alternativeNumber", e.target.value)}
            />
          </div>

          {/* Name */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Name</label>
            <div className="flex gap-2">
              <Input
                value={orderDetails.shippingAddress.name}
                onChange={(e) => onUpdate("name", e.target.value)}
                className="flex-1"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleCopy(orderDetails.shippingAddress.name)}
                className="px-3"
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Email */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Email</label>
            <div className="flex gap-2">
              <Input
                value={orderDetails.shippingAddress.email}
                onChange={(e) => onUpdate("email", e.target.value)}
                className="flex-1"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleCopy(orderDetails.shippingAddress.email)}
                className="px-3"
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Address */}
          <div className="space-y-2 md:col-span-2">
            <label className="text-sm font-medium text-gray-700">Address</label>
            <div className="flex gap-2">
              <Input
                value={orderDetails.shippingAddress.address}
                onChange={(e) => onUpdate("address", e.target.value)}
                className="flex-1"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleCopy(orderDetails.shippingAddress.address)}
                className="px-3"
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* District */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              District
            </label>
            <Select
              value={orderDetails.shippingAddress.district}
              onValueChange={(value) => onUpdate("district", value)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {bdDistricts.map((district) => (
                  <SelectItem key={district} value={district}>
                    {district}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Total Orders */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Total Orders
            </label>
            <div className="flex gap-2">
              <Input
                value={orderDetails.shippingAddress.totalOrders}
                readOnly
                className="flex-1 bg-gray-50"
              />
              <Button variant="outline" size="sm" className="px-3">
                <Eye className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Completed/Delivered */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Completed/Delivered
            </label>
            <Input
              value={orderDetails.shippingAddress.completedDelivered}
              readOnly
              className="bg-gray-50"
            />
          </div>

          {/* Order Source */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Order Source
            </label>
            <Input
              value={orderDetails.shippingAddress.orderSource}
              readOnly
              className="bg-gray-50"
            />
          </div>

          {/* Order Tag */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Order Tag
            </label>
            <Select
              value={orderDetails.shippingAddress.orderTag}
              onValueChange={(value) => onUpdate("orderTag", value)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {orderTags.map((tag) => (
                  <SelectItem key={tag} value={tag}>
                    {tag}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Customer Tag */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Customer Tag
            </label>
            <Select
              value={orderDetails.shippingAddress.customerTag}
              onValueChange={(value) => onUpdate("customerTag", value)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {customerTags.map((tag) => (
                  <SelectItem key={tag} value={tag}>
                    {tag}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
