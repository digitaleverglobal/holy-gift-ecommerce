"use client";

import { useState, useImperativeHandle, forwardRef, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Phone,
  PhoneCall,
  Mail,
  MapPin,
  User,
  Copy,
  Check,
  ChevronsUpDown,
  Calendar,
  Eye,
} from "lucide-react";
import { copyToClipboard, copyWithToast } from "@/utils/copyUtils";
import { toast } from "sonner";
import {
  ShippingInformationCardRef,
  ShippingInformationProps,
} from "../types/shippingInformationType";
import { CompletedOrdersModal } from "./CompletedOrdersModal";
import { PathaoLocationField } from "./PathaoLocationField";
import { ICustomerTag, IOrderSource, IOrderTag } from "../lib";
import {
  bangladeshCities,
  thanasByCity,
} from "@/features/client/product/lib/bangladesh-locations";
import { cn } from "@/lib/utils";

// API response interfaces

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
    customerId,
    orderId,
    pathaoLocation,
    dropdownData,
    onChange,
  },
  ref
) {
  // Expose methods to parent component
  useImperativeHandle(ref, () => ({
    getPendingChanges: () => ({
      customer: {
        name: formData.customer.name,
        phone: formData.customer.phone,
        alternativePhone: formData.customer.alternativePhone,
        email: formData.customer.email,
        dateOfBirth: formData.customer.dateOfBirth,
      },
      shippingAddress: {
        address: formData.shippingAddress.address,
        district: formData.shippingAddress.district,
        thana: formData.shippingAddress.thana,
      },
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
  const [districtOpen, setDistrictOpen] = useState(false);
  const [thanaOpen, setThanaOpen] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [isCompletedOrdersModalOpen, setIsCompletedOrdersModalOpen] =
    useState(false);

  // Helper function to extract ID from object or return string
  const extractId = (value: any): string => {
    if (!value) return "none";
    if (typeof value === "string") return value || "none";
    if (typeof value === "object" && value._id) return value._id;
    return "none";
  };

  // Helper function to format ISO date to DD/MM/YYYY
  const formatDateToDMY = (isoDate: string | undefined): string => {
    if (!isoDate) return "";
    try {
      const date = new Date(isoDate);
      if (isNaN(date.getTime())) return "";
      const day = String(date.getDate()).padStart(2, "0");
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const year = date.getFullYear();
      return `${day}/${month}/${year}`;
    } catch {
      return "";
    }
  };

  // Helper function to validate DD/MM/YYYY format
  const isValidDMYFormat = (dateString: string): boolean => {
    if (!dateString) return true; // Empty is valid
    const dmyRegex = /^\d{2}\/\d{2}\/\d{4}$/;
    if (!dmyRegex.test(dateString)) return false;

    const parts = dateString.split("/");
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    const year = parseInt(parts[2], 10);

    // Basic validation
    if (year < 1900 || year > new Date().getFullYear()) return false;
    if (month < 1 || month > 12) return false;
    if (day < 1 || day > 31) return false;

    // More specific validation for days in month
    const daysInMonth = new Date(year, month, 0).getDate();
    return day <= daysInMonth;
  };

  // Initialize available thanas based on initial district value
  const [availableThanas, setAvailableThanas] = useState<string[]>(
    shippingAddress.district ? thanasByCity[shippingAddress.district] || [] : []
  );

  // Local state for form data
  const [formData, setFormData] = useState({
    customer: {
      name: customer.name,
      phone: customer.phone,
      alternativePhone: customer.alternativePhone || "",
      email: customer.email || "",
      dateOfBirth: formatDateToDMY(customer.dateOfBirth),
    },
    shippingAddress: {
      address: shippingAddress.address,
      district: shippingAddress.district,
      thana: shippingAddress.thana || "",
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

  // Update available thanas when district changes
  useEffect(() => {
    if (formData.shippingAddress.district) {
      setAvailableThanas(thanasByCity[formData.shippingAddress.district] || []);
      // Reset thana selection if it's not valid for the new district
      if (
        formData.shippingAddress.thana &&
        !thanasByCity[formData.shippingAddress.district]?.includes(
          formData.shippingAddress.thana
        )
      ) {
        handleInputChange("shippingAddress", "thana", "");
      }
    } else {
      setAvailableThanas([]);
    }
  }, [formData.shippingAddress.district]);

  const handleInputChange = (
    section: keyof typeof formData,
    field: string,
    value: string
  ) => {
    let processedValue = value;

    // Auto-format DOB to DD/MM/YYYY while typing
    if (section === "customer" && field === "dateOfBirth") {
      // Remove non-numeric characters
      const numbersOnly = value.replace(/\D/g, "");

      // Auto-format as DD/MM/YYYY
      if (numbersOnly.length <= 2) {
        processedValue = numbersOnly;
      } else if (numbersOnly.length <= 4) {
        processedValue = `${numbersOnly.slice(0, 2)}/${numbersOnly.slice(2)}`;
      } else if (numbersOnly.length <= 8) {
        processedValue = `${numbersOnly.slice(0, 2)}/${numbersOnly.slice(
          2,
          4
        )}/${numbersOnly.slice(4)}`;
      } else {
        // Limit to 8 digits (DD/MM/YYYY)
        processedValue = `${numbersOnly.slice(0, 2)}/${numbersOnly.slice(
          2,
          4
        )}/${numbersOnly.slice(4, 8)}`;
      }
    }

    setFormData((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: processedValue,
      },
    }));

    // Notify parent component of changes
    if (onChange) {
      onChange();
    }

    // Note: No longer calling onUpdate automatically
    // Updates will be handled by Update Status button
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
                className="pl-10 pr-16"
                placeholder="Enter mobile number"
              />
              <Button
                variant="ghost"
                size="sm"
                className="absolute right-9 top-1 h-8 w-8 p-0 hover:bg-green-50"
                onClick={() => {
                  const phone = (formData.customer.phone || "").replace(
                    /[^\d+]/g,
                    ""
                  );
                  if (phone) window.open(`tel:${phone}`, "_self");
                }}
                disabled={!formData.customer.phone}
                title="Call customer"
              >
                <PhoneCall className="h-3.5 w-3.5 text-green-600" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="absolute right-1 top-1 h-8 w-8 p-0 hover:bg-gray-100"
                onClick={async () => {
                  const text = formData.customer.phone || "";
                  const success = await copyWithToast(text, "Mobile number copied!");
                  if (success) {
                    setCopiedPhone(true);
                    setTimeout(() => setCopiedPhone(false), 2000);
                  }
                }}
                title="Copy mobile number"
              >
                {copiedPhone ? (
                  <Check className="h-3 w-3 text-green-600" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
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

          {/* Date of Birth */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-700">
              Date of Birth
            </Label>
            <div className="relative">
              <Calendar className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                value={formData.customer.dateOfBirth}
                onChange={(e) =>
                  handleInputChange("customer", "dateOfBirth", e.target.value)
                }
                className={`pl-10 ${
                  formData.customer.dateOfBirth &&
                  !isValidDMYFormat(formData.customer.dateOfBirth)
                    ? "border-red-500 focus:border-red-500"
                    : ""
                }`}
                placeholder="DD/MM/YYYY"
                type="text"
                maxLength={10}
              />
            </div>
            {formData.customer.dateOfBirth &&
              !isValidDMYFormat(formData.customer.dateOfBirth) && (
                <p className="text-xs text-red-500">
                  Invalid date format. Use DD/MM/YYYY
                </p>
              )}
          </div>
        </div>

        {/* Second Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
          {/* District */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-700">
              District
            </Label>
            <Popover open={districtOpen} onOpenChange={setDistrictOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={districtOpen}
                  className="w-full justify-between"
                >
                  {formData.shippingAddress.district || "Select district..."}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[300px] p-0" align="start">
                <Command>
                  <CommandInput placeholder="Search district..." />
                  <CommandList>
                    <CommandEmpty>No district found.</CommandEmpty>
                    <CommandGroup>
                      {bangladeshCities.map((city) => (
                        <CommandItem
                          key={city}
                          value={city}
                          onSelect={(currentValue) => {
                            handleInputChange(
                              "shippingAddress",
                              "district",
                              currentValue ===
                                formData.shippingAddress.district.toLowerCase()
                                ? ""
                                : city
                            );
                            setDistrictOpen(false);
                          }}
                        >
                          <Check
                            className={cn(
                              "mr-2 h-4 w-4",
                              formData.shippingAddress.district === city
                                ? "opacity-100"
                                : "opacity-0"
                            )}
                          />
                          {city}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          {/* Thana */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-700">Thana</Label>
            <Popover open={thanaOpen} onOpenChange={setThanaOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={thanaOpen}
                  className="w-full justify-between"
                  disabled={
                    !formData.shippingAddress.district ||
                    availableThanas.length === 0
                  }
                >
                  {formData.shippingAddress.thana ||
                    (formData.shippingAddress.district
                      ? "Select thana..."
                      : "Select district first")}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[300px] p-0" align="start">
                <Command>
                  <CommandInput placeholder="Search thana..." />
                  <CommandList>
                    <CommandEmpty>No thana found.</CommandEmpty>
                    <CommandGroup>
                      {availableThanas.map((thana) => (
                        <CommandItem
                          key={thana}
                          value={thana}
                          onSelect={(currentValue) => {
                            handleInputChange(
                              "shippingAddress",
                              "thana",
                              currentValue ===
                                formData.shippingAddress.thana.toLowerCase()
                                ? ""
                                : thana
                            );
                            setThanaOpen(false);
                          }}
                        >
                          <Check
                            className={cn(
                              "mr-2 h-4 w-4",
                              formData.shippingAddress.thana === thana
                                ? "opacity-100"
                                : "opacity-0"
                            )}
                          />
                          {thana}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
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
            <div className="relative">
              <Input
                value={formData.stats.completedDelivered}
                onChange={(e) =>
                  handleInputChange(
                    "stats",
                    "completedDelivered",
                    e.target.value
                  )
                }
                className="text-center pr-10"
                type="number"
                min="0"
                readOnly
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-1 top-1 h-8 w-8 p-0 hover:bg-gray-100"
                onClick={() => setIsCompletedOrdersModalOpen(true)}
                disabled={!customerId}
                title={
                  customerId
                    ? "View completed/delivered orders"
                    : "No linked customer to look up orders for"
                }
              >
                <Eye className="h-4 w-4 text-gray-500" />
              </Button>
            </div>
          </div>

          {/* Order Source */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-700">
              Order Source
            </Label>
            <Select
              value={formData.stats.orderSource}
              onValueChange={(value) =>
                handleInputChange("stats", "orderSource", value)
              }
              disabled={isLoading}
            >
              <SelectTrigger className="w-full">
                <SelectValue
                  placeholder={isLoading ? "Loading..." : "Select order source"}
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
          </div>

          {/* Order Tag */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-700">
              Order Tag
            </Label>
            <Select
              value={formData.tags.orderTag}
              onValueChange={(value) =>
                handleInputChange("tags", "orderTag", value)
              }
              disabled={isLoading}
            >
              <SelectTrigger className="w-full">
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
          </div>

          {/* Customer Tag - spans remaining columns */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-700">
              Customer Tag
            </Label>
            <Select
              value={formData.tags.customerTag}
              onValueChange={(value) =>
                handleInputChange("tags", "customerTag", value)
              }
              disabled={isLoading}
            >
              <SelectTrigger className="w-full">
                <SelectValue
                  placeholder={isLoading ? "Loading..." : "Select customer tag"}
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
              />
              <Button
                variant="ghost"
                size="sm"
                className="absolute right-1 top-1 h-8 w-8 p-0 hover:bg-gray-100"
                onClick={async () => {
                  const text = formData.shippingAddress.address || "";
                  const success = await copyWithToast(text, "Address copied!");
                  if (success) {
                    setCopiedAddress(true);
                    setTimeout(() => setCopiedAddress(false), 2000);
                  }
                }}
                title="Copy address"
              >
                {copiedAddress ? (
                  <Check className="h-3 w-3 text-green-600" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </Button>
            </div>
            {orderId && (
              <PathaoLocationField orderId={orderId} location={pathaoLocation} />
            )}
          </div>
        </div>
      </CardContent>
      <CompletedOrdersModal
        open={isCompletedOrdersModalOpen}
        onOpenChange={setIsCompletedOrdersModalOpen}
        customerId={customerId}
        customerName={formData.customer.name}
      />
    </Card>
  );
});
