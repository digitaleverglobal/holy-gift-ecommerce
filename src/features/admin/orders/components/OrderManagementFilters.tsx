"use client";

import { useState } from "react";
import { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ChevronDown, ChevronUp, Filter, X } from "lucide-react";
import type { OrderManagementFilters } from "../types/order-management";
import { BANGLADESH_DISTRICTS } from "../constants/order-constants";
import { DatePickerWithRange } from "@/components/Shared/DatePickerWithRange";

interface FilterSectionProps {
  onFiltersChange: (filters: OrderManagementFilters) => void;
  filterOptions: {
    employees: Array<{ _id: string; name: string; email: string }>;
    orderSources: Array<{ _id: string; name: string }>;
    orderTags: Array<{ _id: string; name: string }>;
    districts: string[];
    products: Array<{ _id: string; name: string }>;
  };
  initialFilters?: Partial<OrderManagementFilters>;
}

export function OrderManagementFilters({
  onFiltersChange,
  filterOptions,
  initialFilters = {},
}: FilterSectionProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState(initialFilters.search || "");
  const [employee, setEmployee] = useState(initialFilters.employee || "all");
  const [orderStatus, setOrderStatus] = useState(
    initialFilters.orderStatus || "all"
  );
  const [orderSource, setOrderSource] = useState(
    initialFilters.orderSource || "all"
  );
  const [orderTag, setOrderTag] = useState(initialFilters.orderTag || "all");
  const [district, setDistrict] = useState(initialFilters.district || "all");
  const [courier, setCourier] = useState(initialFilters.courier || "all");
  const [courierStatus, setCourierStatus] = useState(
    initialFilters.courierStatus || "all"
  );
  const [courierSuccessRate, setCourierSuccessRate] = useState(
    initialFilters.courierSuccessRate || "all"
  );
  const [paymentStatus, setPaymentStatus] = useState(
    initialFilters.paymentStatus || "all"
  );
  const [courierCharged, setCourierCharged] = useState("all");
  const [duplicateOrder, setDuplicateOrder] = useState(
    initialFilters.duplicateOrder || false
  );
  const [orderCreatedAt, setOrderCreatedAt] = useState<DateRange | undefined>(
    initialFilters.orderCreatedAt
  );
  const [courierSubmittedAt, setCourierSubmittedAt] = useState<
    DateRange | undefined
  >(initialFilters.courierSubmittedAt);
  const [noteAddedAt, setNoteAddedAt] = useState<DateRange | undefined>(
    initialFilters.noteAddedAt
  );

  const hasActiveFilters =
    search !== "" ||
    employee !== "all" ||
    orderStatus !== "all" ||
    orderSource !== "all" ||
    orderTag !== "all" ||
    district !== "all" ||
    courier !== "all" ||
    courierStatus !== "all" ||
    courierSuccessRate !== "all" ||
    paymentStatus !== "all" ||
    courierCharged !== "all" ||
    duplicateOrder ||
    !!orderCreatedAt ||
    !!courierSubmittedAt ||
    !!noteAddedAt;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const filters: OrderManagementFilters = {
      search: search || undefined,
      employee: employee !== "all" ? employee : undefined,
      orderStatus: orderStatus !== "all" ? orderStatus : undefined,
      orderSource: orderSource !== "all" ? orderSource : undefined,
      orderTag: orderTag !== "all" ? orderTag : undefined,
      district: district !== "all" ? district : undefined,
      courier: courier !== "all" ? courier : undefined,
      courierStatus: courierStatus !== "all" ? courierStatus : undefined,
      courierSuccessRate:
        courierSuccessRate !== "all" ? courierSuccessRate : undefined,
      paymentStatus: paymentStatus !== "all" ? paymentStatus : undefined,
      courierCharged:
        courierCharged !== "all" ? courierCharged === "true" : undefined,
      duplicateOrder: duplicateOrder || undefined,
      orderCreatedAt,
      courierSubmittedAt,
      noteAddedAt,
    };

    onFiltersChange(filters);
  };

  const clearFilters = () => {
    setSearch("");
    setEmployee("all");
    setOrderStatus("all");
    setOrderSource("all");
    setOrderTag("all");
    setDistrict("all");
    setCourier("all");
    setCourierStatus("all");
    setCourierSuccessRate("all");
    setPaymentStatus("all");
    setCourierCharged("all");
    setDuplicateOrder(false);
    setOrderCreatedAt(undefined);
    setCourierSubmittedAt(undefined);
    setNoteAddedAt(undefined);

    onFiltersChange({});
  };

  return (
    <div className="border rounded-lg bg-white shadow-sm">
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger asChild>
          <Button
            variant="ghost"
            className="w-full justify-between p-4 h-auto font-medium"
          >
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4" />
              <span>Advanced Filters</span>
              {hasActiveFilters && (
                <div className="h-2 w-2 rounded-full bg-blue-600" />
              )}
            </div>
            {isOpen ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </Button>
        </CollapsibleTrigger>

        <CollapsibleContent className="border-t">
          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {/* Search Field */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Search</Label>
                <Input
                  placeholder="Invoice ID, Phone, or Customer name..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full"
                />
              </div>

              {/* Employee Filter */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Employee</Label>
                <Select onValueChange={setEmployee} value={employee}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select employee" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Employees</SelectItem>
                    {filterOptions.employees.map((emp) => (
                      <SelectItem key={emp._id} value={emp._id}>
                        {emp.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Order Status */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Order Status</Label>
                <Select onValueChange={setOrderStatus} value={orderStatus}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="confirmed">Confirmed</SelectItem>
                    <SelectItem value="processing">Processing</SelectItem>
                    <SelectItem value="in_courier">In Courier</SelectItem>
                    <SelectItem value="delivered">Delivered</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                    <SelectItem value="returned">Returned</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Order Source */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Order Source</Label>
                <Select onValueChange={setOrderSource} value={orderSource}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select source" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Sources</SelectItem>
                    {filterOptions.orderSources.map((source) => (
                      <SelectItem key={source._id} value={source._id}>
                        {source.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Order Tag */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Order Tag</Label>
                <Select onValueChange={setOrderTag} value={orderTag}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select tag" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Tags</SelectItem>
                    {filterOptions.orderTags.map((tag) => (
                      <SelectItem key={tag._id} value={tag._id}>
                        {tag.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* District */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">District</Label>
                <Select onValueChange={setDistrict} value={district}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select district" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Districts</SelectItem>
                    {BANGLADESH_DISTRICTS.map((dist) => (
                      <SelectItem key={dist} value={dist}>
                        {dist}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Courier */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Courier</Label>
                <Select onValueChange={setCourier} value={courier}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select courier" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Couriers</SelectItem>
                    <SelectItem value="steadfast">Steadfast</SelectItem>
                    <SelectItem value="redx">RedX</SelectItem>
                    <SelectItem value="pathao">Pathao</SelectItem>
                    <SelectItem value="paperfly">Paperfly</SelectItem>
                    <SelectItem value="others">Others</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Payment Status */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Payment Status</Label>
                <Select onValueChange={setPaymentStatus} value={paymentStatus}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="unpaid">Unpaid</SelectItem>
                    <SelectItem value="partial">Partial</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="refunded">Refunded</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Date Range Section */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-gray-700">
                Date Filters
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Order Created</Label>
                  <DatePickerWithRange
                    date={orderCreatedAt}
                    setDate={setOrderCreatedAt}
                    className="w-full"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">
                    Courier Submitted
                  </Label>
                  <DatePickerWithRange
                    date={courierSubmittedAt}
                    setDate={setCourierSubmittedAt}
                    className="w-full"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">Note Added</Label>
                  <DatePickerWithRange
                    date={noteAddedAt}
                    setDate={setNoteAddedAt}
                    className="w-full"
                  />
                </div>
              </div>
            </div>

            {/* Additional Filters */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-gray-700">
                Additional Options
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Courier Charged</Label>
                  <Select
                    onValueChange={setCourierCharged}
                    value={courierCharged}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select option" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="true">Yes</SelectItem>
                      <SelectItem value="false">No</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">
                    Courier Success Rate
                  </Label>
                  <Select
                    onValueChange={setCourierSuccessRate}
                    value={courierSuccessRate}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select rate" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Rates</SelectItem>
                      <SelectItem value="above_80">Above 80%</SelectItem>
                      <SelectItem value="60_80">60% - 80%</SelectItem>
                      <SelectItem value="40_60">40% - 60%</SelectItem>
                      <SelectItem value="below_40">Below 40%</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center space-x-2 pt-6">
                  <Checkbox
                    id="duplicateOrder"
                    checked={duplicateOrder}
                    onCheckedChange={(checked) => setDuplicateOrder(!!checked)}
                  />
                  <Label
                    htmlFor="duplicateOrder"
                    className="text-sm font-medium"
                  >
                    Duplicate Orders Only
                  </Label>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-between items-center pt-6 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={clearFilters}
                className="flex items-center gap-2"
              >
                <X className="h-4 w-4" />
                Clear All Filters
              </Button>

              <Button type="submit" className="flex items-center gap-2">
                <Filter className="h-4 w-4" />
                Apply Filters
              </Button>
            </div>
          </form>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
