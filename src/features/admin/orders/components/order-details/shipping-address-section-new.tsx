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
import { Copy, Eye, Ban, Save, Edit2, X } from "lucide-react";
import { OrderDetails } from "../../types/order_details";
import { updateOrder } from "@/lib/order-api";
import { toast } from "sonner";
import { copyToClipboard } from "@/utils/copyUtils";

interface ShippingAddressSectionProps {
  orderDetails: OrderDetails;
  onUpdate: (field: string, value: string) => void;
  additionalData?: {
    orderTags: any[];
    customerTags: any[];
    orderSources: any[];
  };
}

export function ShippingAddressSection({
  orderDetails,
  onUpdate,
  additionalData,
}: ShippingAddressSectionProps) {
  const [isBlocked, setIsBlocked] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editData, setEditData] = useState({
    address: orderDetails.shippingAddress.address,
    district: orderDetails.shippingAddress.district,
    orderTag: orderDetails.shippingAddress.orderTag,
    customerTag: orderDetails.shippingAddress.customerTag,
    orderSource: orderDetails.shippingAddress.orderSource,
  });

  // Use data from server or fallback to mock data
  const bdDistricts = [
    "Dhaka",
    "Chittagong",
    "Rajshahi",
    "Khulna",
    "Barisal",
    "Sylhet",
    "Rangpur",
    "Mymensingh",
  ];

  const orderTags = additionalData?.orderTags || [
    { _id: "1", name: "Urgent" },
    { _id: "2", name: "Regular" },
    { _id: "3", name: "Special" },
  ];

  const customerTags = additionalData?.customerTags || [
    { _id: "1", name: "VIP" },
    { _id: "2", name: "Regular" },
    { _id: "3", name: "New" },
  ];

  const orderSources = additionalData?.orderSources || [
    { _id: "1", name: "Website" },
    { _id: "2", name: "Facebook" },
    { _id: "3", name: "Phone" },
  ];

  const handleCopy = (text: string) => {
    copyToClipboard(text);
    toast.success("Copied to clipboard");
  };

  const handleBlock = () => {
    setIsBlocked(!isBlocked);
  };

  const handleEditToggle = () => {
    if (isEditing) {
      // Reset to original values
      setEditData({
        address: orderDetails.shippingAddress.address,
        district: orderDetails.shippingAddress.district,
        orderTag: orderDetails.shippingAddress.orderTag,
        customerTag: orderDetails.shippingAddress.customerTag,
        orderSource: orderDetails.shippingAddress.orderSource,
      });
    }
    setIsEditing(!isEditing);
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);

      // Update order data
      const updateData: any = {};

      if (editData.address !== orderDetails.shippingAddress.address) {
        updateData.shipping_address = editData.address;
      }

      if (editData.district !== orderDetails.shippingAddress.district) {
        updateData.district = editData.district;
      }

      if (editData.orderTag !== orderDetails.shippingAddress.orderTag) {
        updateData.order_tag = editData.orderTag || null;
      }

      if (editData.customerTag !== orderDetails.shippingAddress.customerTag) {
        updateData.customer_tag = editData.customerTag || null;
      }

      if (editData.orderSource !== orderDetails.shippingAddress.orderSource) {
        updateData.order_source = editData.orderSource || null;
      }

      if (Object.keys(updateData).length > 0) {
        const response = await updateOrder(orderDetails.id, updateData);

        if (response.data?.status) {
          toast.success("Shipping information updated successfully");

          // Update the UI optimistically
          onUpdate("shippingAddress.address", editData.address);
          onUpdate("shippingAddress.district", editData.district);
          onUpdate("shippingAddress.orderTag", editData.orderTag);
          onUpdate("shippingAddress.customerTag", editData.customerTag);
          onUpdate("shippingAddress.orderSource", editData.orderSource);

          setIsEditing(false);
        } else {
          throw new Error(response.data?.message || "Failed to update");
        }
      } else {
        setIsEditing(false);
      }
    } catch (error: any) {
      console.error("Error updating order:", error);
      toast.error(
        error.response?.data?.message || error.message || "Failed to update"
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg font-semibold text-gray-900">
          Shipping Address
        </CardTitle>
        <div className="flex gap-2">
          {isEditing ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={handleEditToggle}
                disabled={isSaving}
              >
                <X className="h-4 w-4 mr-1" />
                Cancel
              </Button>
              <Button size="sm" onClick={handleSave} disabled={isSaving}>
                <Save className="h-4 w-4 mr-1" />
                {isSaving ? "Saving..." : "Save"}
              </Button>
            </>
          ) : (
            <Button variant="outline" size="sm" onClick={handleEditToggle}>
              <Edit2 className="h-4 w-4 mr-1" />
              Edit
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Mobile Number - Read Only */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Mobile Number
            </label>
            <div className="flex gap-2">
              <Input
                value={orderDetails.shippingAddress.mobile}
                readOnly
                className="flex-1 bg-gray-50"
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

          {/* Alternative Number - Read Only */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Alternative Number
            </label>
            <Input
              value={orderDetails.shippingAddress.alternativeNumber}
              readOnly
              className="bg-gray-50"
            />
          </div>

          {/* Name - Read Only */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Name</label>
            <div className="flex gap-2">
              <Input
                value={orderDetails.shippingAddress.name}
                readOnly
                className="flex-1 bg-gray-50"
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

          {/* Email - Read Only */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Email</label>
            <div className="flex gap-2">
              <Input
                value={orderDetails.shippingAddress.email}
                readOnly
                className="flex-1 bg-gray-50"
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

          {/* Address - Editable */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Address</label>
            <div className="flex gap-2">
              <Input
                value={
                  isEditing
                    ? editData.address
                    : orderDetails.shippingAddress.address
                }
                onChange={
                  isEditing
                    ? (e) =>
                        setEditData((prev) => ({
                          ...prev,
                          address: e.target.value,
                        }))
                    : undefined
                }
                readOnly={!isEditing}
                className={`flex-1 ${!isEditing ? "bg-gray-50" : ""}`}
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

          {/* District - Editable */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              District
            </label>
            {isEditing ? (
              <Select
                value={editData.district}
                onValueChange={(value) =>
                  setEditData((prev) => ({ ...prev, district: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select district" />
                </SelectTrigger>
                <SelectContent>
                  {bdDistricts.map((district) => (
                    <SelectItem key={district} value={district}>
                      {district}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                value={orderDetails.shippingAddress.district}
                readOnly
                className="bg-gray-50"
              />
            )}
          </div>
        </div>

        {/* Second Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Orders - Read Only */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Total Orders
            </label>
            <Input
              value={orderDetails.shippingAddress.totalOrders}
              readOnly
              className="bg-gray-50"
            />
          </div>

          {/* Completed/Delivered - Read Only */}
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

          {/* Order Source - Editable */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Order Source
            </label>
            {isEditing ? (
              <Select
                value={editData.orderSource || "none"}
                onValueChange={(value) =>
                  setEditData((prev) => ({ ...prev, orderSource: value === "none" ? "" : value }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select order source" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No source</SelectItem>
                  {orderSources.map((source) => (
                    <SelectItem key={source._id} value={source._id}>
                      {source.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                value={
                  orderSources.find(
                    (source) =>
                      source._id === orderDetails.shippingAddress.orderSource
                  )?.name ||
                  orderDetails.shippingAddress.orderSource ||
                  "No source"
                }
                readOnly
                className="bg-gray-50"
              />
            )}
          </div>

          {/* Order Tag - Editable */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Order Tag
            </label>
            {isEditing ? (
              <Select
                value={editData.orderTag || "none"}
                onValueChange={(value) =>
                  setEditData((prev) => ({ ...prev, orderTag: value === "none" ? "" : value }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select order tag" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No tag</SelectItem>
                  {orderTags.map((tag) => (
                    <SelectItem key={tag._id} value={tag._id}>
                      {tag.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                value={
                  orderTags.find(
                    (tag) => tag._id === orderDetails.shippingAddress.orderTag
                  )?.name || "No tag"
                }
                readOnly
                className="bg-gray-50"
              />
            )}
          </div>
        </div>

        {/* Third Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Customer Tag - Editable */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Customer Tag
            </label>
            {isEditing ? (
              <Select
                value={editData.customerTag || "none"}
                onValueChange={(value) =>
                  setEditData((prev) => ({ ...prev, customerTag: value === "none" ? "" : value }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select customer tag" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No tag</SelectItem>
                  {customerTags.map((tag) => (
                    <SelectItem key={tag._id} value={tag._id}>
                      {tag.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                value={
                  customerTags.find(
                    (tag) =>
                      tag._id === orderDetails.shippingAddress.customerTag
                  )?.name || "No tag"
                }
                readOnly
                className="bg-gray-50"
              />
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
