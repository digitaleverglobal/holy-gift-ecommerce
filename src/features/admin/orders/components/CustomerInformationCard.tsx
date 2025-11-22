"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  UseFormRegister,
  UseFormSetValue,
  UseFormWatch,
  FieldErrors,
} from "react-hook-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Search,
  Phone,
  Loader2,
  UserCheck,
  Check,
  ChevronsUpDown,
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { toast } from "sonner";
import { OrderFormData } from "../types/order-form";
import {
  bangladeshCities,
  thanasByCity,
} from "@/features/client/product/lib/bangladesh-locations";
import CopyComponent from "../../order-management/incomplete-order/components/CopyComponent";
import { cn } from "@/lib/utils";

// API response types
interface OrderSource {
  _id: string;
  name: string;
  is_active: boolean;
}

interface OrderTag {
  _id: string;
  name: string;
  is_active: boolean;
}

interface CustomerTag {
  _id: string;
  name: string;
  is_active: boolean;
}

interface CustomerData {
  name: string;
  phone: string;
  alternativeNumber: string;
  email: string;
  address: string;
  district?: string;
  thana?: string;
  customerTag: string;
  totalOrders: number;
  completedOrders: number;
}

interface CustomerInformationCardProps {
  register: UseFormRegister<OrderFormData>;
  setValue: UseFormSetValue<OrderFormData>;
  watch: UseFormWatch<OrderFormData>;
  errors: FieldErrors<OrderFormData>;
}

export default function CustomerInformationCard({
  register,
  setValue,
  watch,
  errors,
}: CustomerInformationCardProps) {
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [customerFound, setCustomerFound] = useState(false);
  const [orderSources, setOrderSources] = useState<OrderSource[]>([]);
  const [orderTags, setOrderTags] = useState<OrderTag[]>([]);
  const [customerTags, setCustomerTags] = useState<CustomerTag[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [availableThanas, setAvailableThanas] = useState<string[]>([]);
  const [districtOpen, setDistrictOpen] = useState(false);
  const [thanaOpen, setThanaOpen] = useState(false);

  const mobile = watch("mobile");
  const district = watch("district");

  // Update available thanas when district changes
  useEffect(() => {
    if (district) {
      setAvailableThanas(thanasByCity[district] || []);
      // Reset thana selection if it's not valid for the new district
      const currentThana = watch("thana");
      if (currentThana && !thanasByCity[district]?.includes(currentThana)) {
        setValue("thana", "");
      }
    } else {
      setAvailableThanas([]);
    }
  }, [district, setValue, watch]);

  // Fetch dropdown data
  useEffect(() => {
    const fetchDropdownData = async () => {
      try {
        const [sourcesRes, tagsRes, customerTagsRes] = await Promise.all([
          fetch("/api/admin/order-source"),
          fetch("/api/admin/order-tag"),
          fetch("/api/admin/customer-tag"),
        ]);

        if (sourcesRes.ok) {
          const sourcesData = await sourcesRes.json();
          setOrderSources(sourcesData.data || []);
        }

        if (tagsRes.ok) {
          const tagsData = await tagsRes.json();
          setOrderTags(tagsData.data || []);
        }

        if (customerTagsRes.ok) {
          const customerTagsData = await customerTagsRes.json();
          setCustomerTags(customerTagsData.data || []);
        }
      } catch (error) {
        console.error("Error fetching dropdown data:", error);
        toast.error("Failed to load dropdown options");
      } finally {
        setIsLoadingData(false);
      }
    };

    fetchDropdownData();
  }, []);

  // Customer lookup when mobile number has sufficient digits
  useEffect(() => {
    const lookupCustomer = async () => {
      if (!mobile) {
        setCustomerFound(false);
        return;
      }

      // Remove all non-digit characters to count actual digits
      const digitsOnly = mobile.replace(/\D/g, "");

      // Check if we have enough digits to perform lookup
      // Handle different scenarios:
      // - 01826150764 (11 digits)
      // - +8801826150764 (13 digits)
      // - 8801826150764 (12 digits)
      // - 1826150764 (10 digits)

      const hasEnoughDigits =
        digitsOnly.length === 10 || // 1826150764
        digitsOnly.length === 11 || // 01826150764
        digitsOnly.length === 12 || // 8801826150764
        digitsOnly.length === 13; // +8801826150764 (13 digits total)

      if (!hasEnoughDigits) {
        setCustomerFound(false);
        return;
      }

      setIsLookingUp(true);
      try {
        const response = await fetch(
          `/api/admin/customers/lookup?phone=${encodeURIComponent(mobile)}`
        );

        const result = await response.json();

        if (response.ok && result.success && result.data) {
          // Customer found
          const customerData: CustomerData = result.data;

          // Fill form with customer data
          setValue("name", customerData.name);
          setValue("alternativeNumber", customerData.alternativeNumber);
          setValue("email", customerData.email);
          setValue("address", customerData.address);
          setValue("district", customerData.district || "");
          setValue("thana", customerData.thana || "");
          setValue("customerTag", customerData.customerTag);
          setValue("totalOrders", customerData.totalOrders);
          setValue("completedOrders", customerData.completedOrders);

          setCustomerFound(true);
          toast.success("Customer found and data filled automatically!");
        } else if (response.ok && result.success && result.data === null) {
          // Customer not found (API returns success: true but data: null)
          setCustomerFound(false);
          // Clear fields for new customer
          setValue("name", "");
          setValue("alternativeNumber", "");
          setValue("email", "");
          setValue("address", "");
          setValue("district", "");
          setValue("thana", "");
          setValue("customerTag", "");
          setValue("totalOrders", 0);
          setValue("completedOrders", 0);

          console.log("Customer not found for phone:", mobile);
        } else if (response.status === 404) {
          // Traditional 404 response
          setCustomerFound(false);
          // Clear fields for new customer
          setValue("name", "");
          setValue("alternativeNumber", "");
          setValue("email", "");
          setValue("address", "");
          setValue("district", "");
          setValue("thana", "");
          setValue("customerTag", "");
          setValue("totalOrders", 0);
          setValue("completedOrders", 0);
        }
      } catch (error) {
        console.error("Error looking up customer:", error);
        toast.error("Failed to lookup customer");
        setCustomerFound(false);
      } finally {
        setIsLookingUp(false);
      }
    };

    const timeoutId = setTimeout(lookupCustomer, 500); // Debounce
    return () => clearTimeout(timeoutId);
  }, [mobile, setValue]);

  // Open WhatsApp
  const openWhatsApp = useCallback((phone: string) => {
    const cleanPhone = phone.replace(/[^\d]/g, "");
    // Handle different phone formats for WhatsApp
    let whatsappPhone = cleanPhone;

    // If phone doesn't start with 88, add it
    if (!cleanPhone.startsWith("88")) {
      // Remove leading 0 if present, then add 88
      const phoneWithout0 = cleanPhone.startsWith("0")
        ? cleanPhone.substring(1)
        : cleanPhone;
      whatsappPhone = `88${phoneWithout0}`;
    }

    const whatsappUrl = `https://wa.me/${whatsappPhone}`;
    console.log("Opening WhatsApp for:", whatsappPhone);
    window.open(whatsappUrl, "_blank");
  }, []);

  // Make phone call
  const makePhoneCall = useCallback((phone: string) => {
    window.location.href = `tel:${phone}`;
  }, []);

  return (
    <TooltipProvider>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Customer Information
            {customerFound && (
              <div className="flex items-center gap-2 text-green-600">
                <UserCheck className="h-4 w-4" />
                <span className="text-sm font-normal">Existing Customer</span>
              </div>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="mobile">Mobile Number *</Label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input
                    id="mobile"
                    placeholder="+8801XXXXXXXXX"
                    {...register("mobile")}
                    onChange={(e) => {
                      let value = e.target.value;

                      // Format phone number to ensure +88 prefix
                      if (value && !value.startsWith("+88")) {
                        // Remove any existing non-numeric characters except +
                        let cleanPhone = value.replace(/[^\d+]/g, "");

                        // If it starts with 88, add +
                        if (cleanPhone.startsWith("88")) {
                          value = "+" + cleanPhone;
                        }
                        // If it starts with 01 or 1 (local format), add +88
                        else if (cleanPhone.startsWith("01")) {
                          value = "+88" + cleanPhone;
                        } else if (
                          cleanPhone.startsWith("1") &&
                          cleanPhone.length <= 10
                        ) {
                          value = "+880" + cleanPhone;
                        }
                        // If it's just numbers without any prefix
                        else if (cleanPhone && !cleanPhone.startsWith("+")) {
                          value = "+88" + cleanPhone;
                        }
                      }

                      setValue("mobile", value);
                    }}
                  />
                  {isLookingUp && (
                    <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
                  )}
                </div>

                {mobile && mobile.length >= 10 && (
                  <div className="flex gap-1">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <CopyComponent copyText={mobile || ""} />
                        {/* <CopyButton
                          text={mobile}
                          variant="outline"
                          size="sm"
                          toastMessage="Phone number copied!"
                        /> */}
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Copy to clipboard</p>
                      </TooltipContent>
                    </Tooltip>

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openWhatsApp(mobile)}
                        >
                          <FaWhatsapp className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Open WhatsApp</p>
                      </TooltipContent>
                    </Tooltip>

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => makePhoneCall(mobile)}
                        >
                          <Phone className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Make a call</p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                )}
              </div>
              {errors.mobile && (
                <p className="text-sm text-red-500">{errors.mobile.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="alternativeNumber">Alternative Number</Label>
              <Input
                id="alternativeNumber"
                placeholder="01XXXXXXXXX"
                {...register("alternativeNumber")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                placeholder="Customer name"
                {...register("name")}
              />
              {errors.name && (
                <p className="text-sm text-red-500">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="customer@example.com"
                {...register("email")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="totalOrders">Total Orders</Label>
              <Input
                id="totalOrders"
                type="number"
                readOnly
                className="bg-muted"
                {...register("totalOrders", { valueAsNumber: true })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="completedOrders">Completed/Delivered</Label>
              <Input
                id="completedOrders"
                type="number"
                readOnly
                className="bg-muted"
                {...register("completedOrders", { valueAsNumber: true })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="orderSource">Order Source</Label>
              <Select
                onValueChange={(value) => setValue("orderSource", value)}
                value={watch("orderSource")}
                disabled={isLoadingData}
              >
                <SelectTrigger className="w-full">
                  <SelectValue
                    placeholder={
                      isLoadingData ? "Loading..." : "Select order source"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {orderSources.map((source) => (
                    <SelectItem key={source._id} value={source._id}>
                      {source.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="orderTag">Order Tag</Label>
              <Select
                onValueChange={(value) => setValue("orderTag", value)}
                value={watch("orderTag")}
                disabled={isLoadingData}
              >
                <SelectTrigger className="w-full">
                  <SelectValue
                    placeholder={
                      isLoadingData ? "Loading..." : "Select order tag"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {orderTags.map((tag) => (
                    <SelectItem key={tag._id} value={tag._id}>
                      {tag.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="customerTag">Customer Tag</Label>
              <Select
                onValueChange={(value) => setValue("customerTag", value)}
                value={watch("customerTag")}
                disabled={isLoadingData}
              >
                <SelectTrigger className="w-full">
                  <SelectValue
                    placeholder={
                      isLoadingData ? "Loading..." : "Select customer tag"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {customerTags.map((tag) => (
                    <SelectItem key={tag._id} value={tag._id}>
                      {tag.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="district">District</Label>
              <Popover open={districtOpen} onOpenChange={setDistrictOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={districtOpen}
                    className="w-full justify-between"
                  >
                    {district
                      ? bangladeshCities.find((city) => city === district)
                      : "Select district"}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-full p-0">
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
                              setValue(
                                "district",
                                currentValue === district ? "" : currentValue
                              );
                              setDistrictOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                district === city ? "opacity-100" : "opacity-0"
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

            <div className="space-y-2">
              <Label htmlFor="thana">Thana</Label>
              <Popover open={thanaOpen} onOpenChange={setThanaOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={thanaOpen}
                    className="w-full justify-between"
                    disabled={!district || availableThanas.length === 0}
                  >
                    {watch("thana")
                      ? availableThanas.find(
                          (thana) => thana === watch("thana")
                        )
                      : district
                      ? "Select thana"
                      : "Select district first"}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-full p-0">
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
                              setValue(
                                "thana",
                                currentValue === watch("thana")
                                  ? ""
                                  : currentValue
                              );
                              setThanaOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                watch("thana") === thana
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

            <div className="space-y-2">
              <Label htmlFor="address">Address *</Label>
              <Textarea
                id="address"
                placeholder="Enter full address with area, road, house number..."
                className="min-h-[40px]"
                {...register("address")}
              />
              {errors.address && (
                <p className="text-sm text-red-500">{errors.address.message}</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </TooltipProvider>
  );
}
