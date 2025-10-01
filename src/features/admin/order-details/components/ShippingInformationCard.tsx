"use client";

import { useState, useImperativeHandle, forwardRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Phone, Mail, MapPin, User, Globe, Plus, Copy } from "lucide-react";
import { BANGLADESH_DISTRICTS } from "../../orders/constants/order-constants";
import { toast } from "sonner";
import { copyToClipboard } from "../utils/copyToClipboard";

// API response interfaces
interface IOrderSource {
  _id: string;
  name: string;
  is_active: boolean;
}

interface ICustomerTag {
  _id: string;
  name: string;
  is_active: boolean;
}

interface IOrderTag {
  _id: string;
  name: string;
  is_active: boolean;
}

interface DropdownData {
  orderSources: IOrderSource[];
  customerTags: ICustomerTag[];
  orderTags: IOrderTag[];
}

export interface ShippingInformationCardRef {
  getPendingChanges: () => {
    tags: {
      orderTag: string;
      customerTag: string;
    };
    orderSource: string;
  };
}

interface ShippingInformationProps {
  customer: {
    name: string;
    phone: string;
    alternativePhone?: string;
    email?: string;
  };
  shippingAddress: {
    address: string;
    district: string;
  };
  tags: {
    orderTag?: string;
    customerTag?: string;
  };
  orderSource?: string;
  totalOrders?: number;
  completedDelivered?: number;
  dropdownData: DropdownData;
  onUpdate?: (updates: {
    customer?: Partial<ShippingInformationProps["customer"]>;
    shippingAddress?: Partial<ShippingInformationProps["shippingAddress"]>;
    tags?: Partial<ShippingInformationProps["tags"]>;
    orderSource?: string;
  }) => void;
}

export const ShippingInformationCard = forwardRef<
  ShippingInformationCardRef,
  ShippingInformationProps
>(function ShippingInformationCard(
  {
    customer,
    shippingAddress,
    tags,
    orderSource,
    totalOrders,
    completedDelivered,
    dropdownData,
    onUpdate,
  },
  ref
) {
  // Debug logging
  console.log("ShippingInformationCard props:", {
    tags,
    orderSource,
    dropdownData: {
      orderSources: dropdownData.orderSources.length,
      orderTags: dropdownData.orderTags.length,
      customerTags: dropdownData.customerTags.length,
    },
  });

  // Expose methods to parent component
  useImperativeHandle(ref, () => ({
    getPendingChanges: () => ({
      tags: {
        orderTag:
          formData.tags.orderTag === "none" ? "" : formData.tags.orderTag,
        customerTag:
          formData.tags.customerTag === "none" ? "" : formData.tags.customerTag,
      },
      orderSource:
        formData.stats.orderSource === "none" ? "" : formData.stats.orderSource,
    }),
  }));
  // Dropdown data from props
  const [orderSources, setOrderSources] = useState<IOrderSource[]>(
    dropdownData.orderSources
  );
  const [customerTags, setCustomerTags] = useState<ICustomerTag[]>(
    dropdownData.customerTags
  );
  const [orderTags, setOrderTags] = useState<IOrderTag[]>(
    dropdownData.orderTags
  );
  const [isLoading, setIsLoading] = useState(false);

  // Dialog states for adding new options
  const [newOrderSourceDialog, setNewOrderSourceDialog] = useState(false);
  const [newCustomerTagDialog, setNewCustomerTagDialog] = useState(false);
  const [newOrderTagDialog, setNewOrderTagDialog] = useState(false);
  const [newItemName, setNewItemName] = useState("");

  // Helper function to extract ID from object or return string
  const extractId = (value: any): string => {
    if (!value) return "none";
    if (typeof value === "string") return value || "none";
    if (typeof value === "object" && value._id) return value._id;
    return "none";
  };

  // Local state for form data
  const [formData, setFormData] = useState({
    customer: {
      name: customer.name,
      phone: customer.phone,
      alternativePhone: customer.alternativePhone || "",
      email: customer.email || "",
    },
    shippingAddress: {
      address: shippingAddress.address,
      district: shippingAddress.district,
    },
    tags: {
      orderTag: extractId(tags.orderTag),
      customerTag: extractId(tags.customerTag),
    },
    stats: {
      totalOrders: totalOrders?.toString() || "0",
      completedDelivered: completedDelivered?.toString() || "0",
      orderSource: extractId(orderSource),
    },
  });

  const handleInputChange = (
    section: keyof typeof formData,
    field: string,
    value: string
  ) => {
    setFormData((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value,
      },
    }));

    // Note: No longer calling onUpdate automatically
    // Updates will be handled by Update Status button
  };

  // Helper function to add new items - now using fake data
  const handleAddNewItem = async (
    type: "orderSource" | "customerTag" | "orderTag",
    name: string
  ) => {
    try {
      // Simulate API delay
      await new Promise((resolve) =>
        setTimeout(resolve, 500 + Math.random() * 1000)
      );

      // Generate fake ID for new item
      const newId = `fake-${type}-${Date.now()}`;
      const newItem = { _id: newId, name, is_active: true };

      // Generate fake response
      const result = {
        success: Math.random() > 0.1, // 90% success rate
        data: newItem,
        message: `${name} added successfully`,
      };

      if (result.success) {
        // Update the respective state
        switch (type) {
          case "orderSource":
            setOrderSources((prev) => [...prev, result.data]);
            handleInputChange("stats", "orderSource", result.data._id);
            setNewOrderSourceDialog(false);
            break;
          case "customerTag":
            setCustomerTags((prev) => [...prev, result.data]);
            handleInputChange("tags", "customerTag", result.data._id);
            setNewCustomerTagDialog(false);
            break;
          case "orderTag":
            setOrderTags((prev) => [...prev, result.data]);
            handleInputChange("tags", "orderTag", result.data._id);
            setNewOrderTagDialog(false);
            break;
        }
        setNewItemName("");
        toast.success(result.message);
      } else {
        console.error("Error adding new item:", result.message);
        toast.error(result.message || "Error adding new item");
      }
    } catch (error) {
      console.error("Error adding new item:", error);
      toast.error("Error adding new item");
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-gray-900">
          Shipping Address
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Mobile Number */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-700">
              Mobile Number*
            </Label>
            <div className="relative">
              <Phone className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                value={formData.customer.phone}
                onChange={(e) =>
                  handleInputChange("customer", "phone", e.target.value)
                }
                className="pl-10 pr-20"
                placeholder="Enter mobile number"
                readOnly
              />
              <Button
                variant="ghost"
                size="sm"
                className="absolute right-1 top-1 h-8 w-8 p-0 hover:bg-gray-100"
                onClick={() => copyToClipboard(formData.customer.phone)}
                title="Copy mobile number"
              >
                <Copy className="h-3 w-3" />
              </Button>
            </div>
          </div>

          {/* Alternative Number */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-700">
              Alternative Number
            </Label>
            <div className="relative">
              <Phone className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                value={formData.customer.alternativePhone}
                onChange={(e) =>
                  handleInputChange(
                    "customer",
                    "alternativePhone",
                    e.target.value
                  )
                }
                className="pl-10"
                placeholder="Enter alternative number"
              />
            </div>
          </div>

          {/* Full Name */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-700">
              Full Name*
            </Label>
            <div className="relative">
              <User className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                value={formData.customer.name}
                onChange={(e) =>
                  handleInputChange("customer", "name", e.target.value)
                }
                className="pl-10"
                placeholder="Enter full name"
                readOnly
              />
            </div>
          </div>

          {/* Email */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-700">Email</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                value={formData.customer.email}
                onChange={(e) =>
                  handleInputChange("customer", "email", e.target.value)
                }
                className="pl-10"
                placeholder="Enter email address"
                type="email"
              />
            </div>
          </div>

          {/* Empty space for layout */}
          <div></div>
        </div>

        {/* Second Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
          {/* District */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-700">
              District
            </Label>
            <Select
              value={formData.shippingAddress.district}
              onValueChange={(value) =>
                handleInputChange("shippingAddress", "district", value)
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select district" />
              </SelectTrigger>
              <SelectContent>
                {BANGLADESH_DISTRICTS.map((district) => (
                  <SelectItem key={district} value={district}>
                    {district}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {/* Total Orders */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-700">
              Total Orders (from All)
            </Label>
            <Input
              value={formData.stats.totalOrders}
              onChange={(e) =>
                handleInputChange("stats", "totalOrders", e.target.value)
              }
              className="text-center"
              type="number"
              min="0"
              readOnly
            />
          </div>

          {/* Completed/Delivered */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-700">
              Completed/Delivered
            </Label>
            <Input
              value={formData.stats.completedDelivered}
              onChange={(e) =>
                handleInputChange("stats", "completedDelivered", e.target.value)
              }
              className="text-center"
              type="number"
              min="0"
              readOnly
            />
          </div>

          {/* Order Source */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-700">
              Order Source
            </Label>
            <div className="flex gap-2">
              <Select
                value={formData.stats.orderSource}
                onValueChange={(value) =>
                  handleInputChange("stats", "orderSource", value)
                }
                disabled={isLoading}
              >
                <SelectTrigger className="flex-1">
                  <SelectValue
                    placeholder={
                      isLoading ? "Loading..." : "Select order source"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {orderSources.map((source) => (
                    <SelectItem key={source._id} value={source._id}>
                      {source.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Dialog
                open={newOrderSourceDialog}
                onOpenChange={setNewOrderSourceDialog}
              >
                <DialogTrigger asChild>
                  <Button variant="outline" size="icon">
                    <Plus className="h-4 w-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add New Order Source</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <Input
                      placeholder="Enter order source name"
                      value={newItemName}
                      onChange={(e) => setNewItemName(e.target.value)}
                    />
                    <div className="flex gap-2">
                      <Button
                        onClick={() =>
                          handleAddNewItem("orderSource", newItemName)
                        }
                        disabled={!newItemName.trim()}
                      >
                        Add
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setNewOrderSourceDialog(false);
                          setNewItemName("");
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {/* Order Tag */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-700">
              Order Tag
            </Label>
            <div className="flex gap-2">
              <Select
                value={formData.tags.orderTag}
                onValueChange={(value) =>
                  handleInputChange("tags", "orderTag", value)
                }
                disabled={isLoading}
              >
                <SelectTrigger className="flex-1">
                  <SelectValue
                    placeholder={isLoading ? "Loading..." : "Select order tag"}
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {orderTags.map((tag) => (
                    <SelectItem key={tag._id} value={tag._id}>
                      {tag.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Dialog
                open={newOrderTagDialog}
                onOpenChange={setNewOrderTagDialog}
              >
                <DialogTrigger asChild>
                  <Button variant="outline" size="icon">
                    <Plus className="h-4 w-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add New Order Tag</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <Input
                      placeholder="Enter order tag name"
                      value={newItemName}
                      onChange={(e) => setNewItemName(e.target.value)}
                    />
                    <div className="flex gap-2">
                      <Button
                        onClick={() =>
                          handleAddNewItem("orderTag", newItemName)
                        }
                        disabled={!newItemName.trim()}
                      >
                        Add
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setNewOrderTagDialog(false);
                          setNewItemName("");
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {/* Customer Tag - spans remaining columns */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-700">
              Customer Tag
            </Label>
            <div className="flex gap-2">
              <Select
                value={formData.tags.customerTag}
                onValueChange={(value) =>
                  handleInputChange("tags", "customerTag", value)
                }
                disabled={isLoading}
              >
                <SelectTrigger className="flex-1">
                  <SelectValue
                    placeholder={
                      isLoading ? "Loading..." : "Select customer tag"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {customerTags.map((tag) => (
                    <SelectItem key={tag._id} value={tag._id}>
                      {tag.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Dialog
                open={newCustomerTagDialog}
                onOpenChange={setNewCustomerTagDialog}
              >
                <DialogTrigger asChild>
                  <Button variant="outline" size="icon">
                    <Plus className="h-4 w-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add New Customer Tag</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <Input
                      placeholder="Enter customer tag name"
                      value={newItemName}
                      onChange={(e) => setNewItemName(e.target.value)}
                    />
                    <div className="flex gap-2">
                      <Button
                        onClick={() =>
                          handleAddNewItem("customerTag", newItemName)
                        }
                        disabled={!newItemName.trim()}
                      >
                        Add
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setNewCustomerTagDialog(false);
                          setNewItemName("");
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
          {/* Address */}
          <div className="space-y-2 md:col-span-2">
            <Label className="text-sm font-medium text-gray-700">
              Address*
            </Label>
            <div className="relative">
              <MapPin className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                value={formData.shippingAddress.address}
                onChange={(e) =>
                  handleInputChange(
                    "shippingAddress",
                    "address",
                    e.target.value
                  )
                }
                className="pl-10 pr-10"
                placeholder="Enter full address"
                readOnly
              />
              <Button
                variant="ghost"
                size="sm"
                className="absolute right-1 top-1 h-8 w-8 p-0 hover:bg-gray-100"
                onClick={() =>
                  copyToClipboard(formData.shippingAddress.address)
                }
                title="Copy address"
              >
                <Copy className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
});
