"use client";

import React, { useState, useCallback, useEffect } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  Save,
  Loader2,
  User,
  Package,
  Calendar,
  Search,
  Trash2,
  Phone,
  MapPin,
  Check,
  ChevronsUpDown,
  CheckCircle,
} from "lucide-react";
import { updatePreOrder, confirmPreOrder } from "../lib/api/preOrderClient";
import { preOrderEditValidationSchema } from "../validation/preOrderValidation";
import { searchCustomerByPhone } from "@/features/admin/preOrder/lib/api/preOrderClient";
import ProductSearch from "@/features/admin/purchase/components/ProductSearch";
import Image from "next/image";
import { getFullUrl } from "@/lib/uploadToCloud";
import { thanasByCity } from "@/features/client/product/lib/bangladesh-locations";
import { districts } from "../../orders/data/order";

// Bangladesh districts - same as create form

interface PreOrderEditFormProps {
  preOrderData: {
    preOrder: any;
    items: any[];
  };
  orderSources: Array<{ _id: string; name: string }>;
  orderTags: Array<{ _id: string; name: string }>;
  admins: Array<{ _id: string; name: string }>;
}

export default function PreOrderEditForm({
  preOrderData,
  orderSources,
  orderTags,
  admins,
}: PreOrderEditFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [customerLoading, setCustomerLoading] = useState(false);
  const [existingCustomer, setExistingCustomer] = useState<any>(null);
  const [phoneSearchValue, setPhoneSearchValue] = useState("");
  const [showProductSearch, setShowProductSearch] = useState(false);
  const [districtOpen, setDistrictOpen] = useState(false);
  const [thanaOpen, setThanaOpen] = useState(false);
  const router = useRouter();
  const { preOrder, items } = preOrderData;

  // Debug: Log preOrder data to check if thana is present
  useEffect(() => {
    console.log("PreOrder Data:", preOrder);
    console.log("PreOrder Customer:", preOrder.customer);
    console.log("PreOrder Thana:", preOrder.thana);
    console.log("PreOrder District:", preOrder.district);
  }, [preOrder]);

  const form = useForm({
    resolver: zodResolver(preOrderEditValidationSchema),
    defaultValues: {
      customer: {
        name: preOrder.customer?.name || "",
        phone: preOrder.customer?.phone || "",
        alternative_phone: preOrder.customer?.alternative_phone || "",
        address: preOrder.customer?.address || preOrder.shipping_address || "",
        district: preOrder.district || preOrder.customer?.district || "",
        thana: preOrder.thana || preOrder.customer?.thana || "",
      },
      items: items.map((item: any) => ({
        product_variant_id: item.product_variant_id._id,
        quantity: item.quantity,
        unit_price: item.unit_price,
        _productDetails: item.product_variant_id,
      })),
      followup_date: preOrder.followup_date
        ? format(new Date(preOrder.followup_date), "yyyy-MM-dd")
        : "",
      followup_notes: preOrder.followup_notes || "",
      followup_status: preOrder.followup_status || "pending",
      is_star_lead: preOrder.is_star_lead || false,
      order_source: preOrder.order_source?._id || "no-source",
      order_tag: preOrder.order_tag?._id || "no-tag",
      assigned_to: preOrder.assigned_to?._id || "unassigned",
      paid_amount: preOrder.paid_amount || 0,
      payment_note: preOrder.payment_note || "",
    },
    mode: "onBlur" as const,
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  const watchedItems = form.watch("items");

  // Calculate totals
  const subtotal = watchedItems.reduce((total, item) => {
    return total + (item.quantity || 0) * (item.unit_price || 0);
  }, 0);

  // Initialize phone search value from existing customer data
  useEffect(() => {
    if (preOrder.customer?.phone) {
      setPhoneSearchValue(preOrder.customer.phone);
    }
  }, [preOrder.customer?.phone]);

  // Customer search function
  const handlePhoneSearch = async (phone: string) => {
    // Update phone in form first
    form.setValue("customer.phone", phone);
    setPhoneSearchValue(phone);

    if (phone.length >= 11) {
      setCustomerLoading(true);
      try {
        const response = await searchCustomerByPhone(phone);

        // Check if customers array exists and has data
        const customers: any[] = Array.isArray(response.data?.customers)
          ? response.data.customers
          : [];

        if (customers.length > 0 && customers[0]) {
          const foundCustomer = customers[0].customer_info || customers[0];
          setExistingCustomer(foundCustomer);

          // Populate form with existing customer data
          form.setValue("customer.name", foundCustomer.name);
          form.setValue(
            "customer.alternative_phone",
            foundCustomer.alternative_phone || ""
          );
          form.setValue("customer.address", foundCustomer.address);
          form.setValue("customer.district", foundCustomer.district);
          form.setValue("customer.thana", foundCustomer.thana || "");

          toast.success("Customer found!");
        } else {
          setExistingCustomer(null);
          // Clear other fields for new customer but keep phone
          form.setValue("customer.name", "");
          form.setValue("customer.alternative_phone", "");
          form.setValue("customer.address", "");
          form.setValue("customer.district", "");
          form.setValue("customer.thana", "");
        }
      } catch (error: any) {
        console.error("Error searching customer:", error);
        setExistingCustomer(null);
        toast.error("Failed to search customer");
      } finally {
        setCustomerLoading(false);
      }
    }
  };

  // Product selection handler
  const handleProductSelect = useCallback(
    (product: any) => {
      const existingIndex = fields.findIndex(
        (field) => field.product_variant_id === product._id
      );

      if (existingIndex >= 0) {
        // Update quantity if product already exists
        const currentQuantity = watchedItems[existingIndex]?.quantity || 0;
        form.setValue(`items.${existingIndex}.quantity`, currentQuantity + 1);
      } else {
        // Add new product
        append({
          product_variant_id: product._id,
          quantity: 1,
          unit_price: product.special_price || product.regular_price,
          _productDetails: product, // Store for display purposes
        } as any);
      }
      setShowProductSearch(false); // Close the modal after selection
    },
    [append, fields, form, watchedItems]
  );

  const onSubmit = async (data: any) => {
    console.log("Form submitted with data:", data);

    if (data.items.length === 0) {
      toast.error("Please add at least one product");
      return;
    }

    if (!form.formState.isValid) {
      toast.error("Please fix validation errors before submitting");
      return;
    }

    setIsSubmitting(true);
    try {
      // Prepare update data - include customer and items updates
      const updateData = {
        customer: {
          ...data.customer,
          phone: data.customer.phone.startsWith("+88")
            ? data.customer.phone
            : `+88${data.customer.phone.replace(/^0/, "")}`,
        },
        items: data.items.map((item: any) => ({
          product_variant_id: item.product_variant_id,
          quantity: parseInt(item.quantity.toString()),
          unit_price: parseFloat(item.unit_price.toString()),
        })),
        followup_date: data.followup_date || undefined,
        followup_notes: data.followup_notes?.trim() || undefined,
        followup_status: data.followup_status,
        is_star_lead: data.is_star_lead,
        assigned_to:
          data.assigned_to === "unassigned" ? undefined : data.assigned_to,
        order_source:
          data.order_source === "no-source" ? undefined : data.order_source,
        order_tag: data.order_tag === "no-tag" ? undefined : data.order_tag,
        paid_amount: data.paid_amount || 0,
        payment_note: data.payment_note?.trim() || undefined,
      };

      // Remove undefined values (except for customer and items)
      Object.keys(updateData).forEach((key) => {
        if (
          key !== "customer" &&
          key !== "items" &&
          (updateData as Record<string, any>)[key] === undefined
        ) {
          delete (updateData as Record<string, any>)[key];
        }
      });

      console.log("Sending update data:", updateData);
      const response = await updatePreOrder(preOrder._id, updateData);
      console.log("Update response:", response);

      if (response.success) {
        toast.success("Pre-order updated successfully!", {
          description: `Pre-order #${preOrder.invoice_id} has been updated.`,
        });
        router.push("/admin/pre-orders");
      } else {
        toast.error("Failed to update pre-order", {
          description: "Please try again.",
        });
      }
    } catch (error: any) {
      console.error("Error updating pre-order:", error);
      toast.error("Update failed", {
        description:
          error.message || "An unexpected error occurred. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-BD", {
      style: "currency",
      currency: "BDT",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const handleConfirmOrder = async () => {
    try {
      setIsConfirming(true);
      const response = await confirmPreOrder(preOrder._id);

      if (response.success) {
        toast.success(
          "Pre-order confirmed and converted to regular order successfully"
        );
        router.push("/admin/pre-orders");
      } else {
        toast.error("Failed to confirm pre-order");
      }
    } catch (error: any) {
      console.error("Error confirming pre-order:", error);
      toast.error(error.message || "Failed to confirm pre-order");
    } finally {
      setIsConfirming(false);
    }
  };

  return (
    <div className="min-h-full py-4">
      <div className="max-w-7x space-y-4">
        {/* Header Section */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 text-white">
                <Package className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-2xl font-semibold text-slate-800">
                  Edit Pre-Order
                </h1>
                <p className="text-slate-600 mt-1">
                  Update pre-order #{preOrder.invoice_id} details and manage
                  order information
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {/* <Badge variant="outline" className="text-sm">
                {preOrder.followup_status?.charAt(0).toUpperCase() +
                  preOrder.followup_status?.slice(1)}
              </Badge> */}
              <Button
                type="button"
                onClick={handleConfirmOrder}
                disabled={isConfirming || preOrder.followup_status === "closed"}
                className="bg-green-600 hover:bg-green-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isConfirming ? (
                  <>
                    <Loader2 className="h-4 w-4  animate-spin" />
                    Confirming...
                  </>
                ) : preOrder.followup_status === "closed" ? (
                  <>
                    <CheckCircle className="h-4 w-4 " />
                    Already Confirmed
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-4 w-4 " />
                    Confirm Order
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {/* Customer Information */}
            <Card className="bg-white shadow border rounded-xl overflow-hidden">
              <CardHeader className=" border-b border-slate-200">
                <CardTitle className="flex items-center gap-3 text-slate-800">
                  <div className="p-2 rounded-lg bg-gradient-to-r from-blue-500 to-indigo-600 text-white">
                    <User className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold">
                      Customer Information
                    </h2>
                    <p className="text-sm text-slate-600 font-normal">
                      Manage customer details and contact information
                    </p>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="customer.phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium mb-1">
                          Mobile Number* (Guest)
                        </FormLabel>
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                          <FormControl>
                            <Input
                              type="tel"
                              placeholder="01XXXXXXXXX"
                              value={phoneSearchValue}
                              onChange={(e) => {
                                const value = e.target.value;
                                setPhoneSearchValue(value);
                                handlePhoneSearch(value);
                              }}
                              className="pl-10"
                            />
                          </FormControl>
                          {customerLoading && (
                            <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 animate-spin text-gray-400" />
                          )}
                        </div>
                        {existingCustomer && (
                          <p className="text-xs text-green-600 mt-1">
                            ✓ Customer found! Total orders:{" "}
                            {existingCustomer.total_order || 0}
                          </p>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="customer.name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium mb-1">
                          Name *
                        </FormLabel>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                          <FormControl>
                            <Input
                              placeholder="Customer Name"
                              className="pl-10"
                              {...field}
                            />
                          </FormControl>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="customer.alternative_phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium mb-1">
                          Alternative Mobile Number
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="tel"
                            placeholder="+8801xxxxxxxxx"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="customer.district"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium mb-1">
                          District *
                        </FormLabel>
                        <Popover
                          open={districtOpen}
                          onOpenChange={setDistrictOpen}
                        >
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                role="combobox"
                                aria-expanded={districtOpen}
                                className="w-full justify-between"
                              >
                                {form.watch("customer.district")
                                  ? districts.find(
                                      (district) =>
                                        district ===
                                        form.watch("customer.district")
                                    )
                                  : "Select District"}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-full p-0">
                            <Command>
                              <CommandInput placeholder="Search district..." />
                              <CommandList>
                                <CommandEmpty>No district found.</CommandEmpty>
                                <CommandGroup>
                                  {districts.map((district) => (
                                    <CommandItem
                                      key={district}
                                      value={district}
                                      onSelect={(currentValue) => {
                                        form.setValue(
                                          "customer.district",
                                          currentValue ===
                                            form.watch("customer.district")
                                            ? ""
                                            : district
                                        );
                                        form.setValue("customer.thana", "");
                                        setDistrictOpen(false);
                                      }}
                                    >
                                      <Check
                                        className={`mr-2 h-4 w-4 ${
                                          form.watch("customer.district") ===
                                          district
                                            ? "opacity-100"
                                            : "opacity-0"
                                        }`}
                                      />
                                      {district}
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {form.watch("customer.district") && (
                    <FormField
                      control={form.control}
                      name="customer.thana"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium mb-1">
                            Thana
                          </FormLabel>
                          <Popover open={thanaOpen} onOpenChange={setThanaOpen}>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant="outline"
                                  role="combobox"
                                  aria-expanded={thanaOpen}
                                  className="w-full justify-between"
                                >
                                  {form.watch("customer.thana")
                                    ? thanasByCity[
                                        form.watch(
                                          "customer.district"
                                        ) as keyof typeof thanasByCity
                                      ]?.find(
                                        (thana) =>
                                          thana === form.watch("customer.thana")
                                      )
                                    : "Select Thana"}
                                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-full p-0">
                              <Command>
                                <CommandInput placeholder="Search thana..." />
                                <CommandList>
                                  <CommandEmpty>No thana found.</CommandEmpty>
                                  <CommandGroup>
                                    {(
                                      thanasByCity[
                                        form.watch(
                                          "customer.district"
                                        ) as keyof typeof thanasByCity
                                      ] || []
                                    ).map((thana: string) => (
                                      <CommandItem
                                        key={thana}
                                        value={thana}
                                        onSelect={(currentValue) => {
                                          form.setValue(
                                            "customer.thana",
                                            currentValue ===
                                              form.watch("customer.thana")
                                              ? ""
                                              : thana
                                          );
                                          setThanaOpen(false);
                                        }}
                                      >
                                        <Check
                                          className={`mr-2 h-4 w-4 ${
                                            form.watch("customer.thana") ===
                                            thana
                                              ? "opacity-100"
                                              : "opacity-0"
                                          }`}
                                        />
                                        {thana}
                                      </CommandItem>
                                    ))}
                                  </CommandGroup>
                                </CommandList>
                              </Command>
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </div>

                <div className="md:col-span-2">
                  <FormField
                    control={form.control}
                    name="customer.address"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium mb-1">
                          Address *
                        </FormLabel>
                        <div className="relative">
                          <MapPin className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                          <FormControl>
                            <Textarea
                              placeholder="Full Address"
                              className="pl-10 min-h-[60px]"
                              {...field}
                            />
                          </FormControl>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {existingCustomer && (
                  <div>
                    <Label className="text-sm font-medium mb-2">
                      Previous Orders
                    </Label>
                    <div className="flex gap-4 text-sm">
                      <Badge>Total: {existingCustomer.total_order ?? 0}</Badge>
                      <Badge className="bg-green-100 text-green-800">
                        Completed: {existingCustomer.total_completed_order ?? 0}
                      </Badge>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Order Items */}
            <Card className="bg-gradient-to-r from-emerald-50 to-white shadow-none border rounded-xl overflow-hidden">
              <CardHeader className=" border-b border-slate-200">
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-3 text-slate-800">
                    <div className="p-2 rounded-lg bg-gradient-to-r from-green-500 to-emerald-600 text-white">
                      <Package className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-xl font-semibold">Products</h2>
                      <p className="text-sm text-slate-600 font-normal">
                        Add and manage products for this order
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    onClick={() => setShowProductSearch(true)}
                    className="px-6 py-2 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white shadow-md transition-all duration-200 transform hover:scale-105"
                  >
                    <Search className="h-4 w-4 mr-2" />
                    Add Product
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {fields.length === 0 ? (
                  <div className="text-center py-8 border-2 border-dashed rounded-md">
                    <Package className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-semibold text-gray-900">
                      No products added
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Get started by adding a product.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Product</TableHead>
                          <TableHead>SKU</TableHead>
                          <TableHead>Quantity</TableHead>
                          <TableHead>Unit Price</TableHead>
                          <TableHead>Subtotal</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {fields.map((field, index) => {
                          const item = watchedItems[index];
                          const productDetails = (item as any)?._productDetails;
                          const itemSubtotal =
                            (item?.quantity || 0) * (item?.unit_price || 0);

                          return (
                            <TableRow key={field.id}>
                              <TableCell>
                                <div className="flex items-center gap-3">
                                  {(() => {
                                    // Get image URL - prioritize image_url if it's a string, otherwise use product images
                                    const imageUrl =
                                      productDetails?.image_url &&
                                      typeof productDetails.image_url ===
                                        "string" &&
                                      productDetails.image_url.length > 0
                                        ? productDetails.image_url
                                        : productDetails?.product_id
                                            ?.images?.[0];

                                    return imageUrl ? (
                                      <Image
                                        src={
                                          getFullUrl(imageUrl) ||
                                          "/placeholder.jpg"
                                        }
                                        alt={
                                          productDetails?.product_id?.title ||
                                          "Product"
                                        }
                                        width={40}
                                        height={40}
                                        className="w-10 h-10 object-cover rounded"
                                      />
                                    ) : null;
                                  })()}
                                  <div>
                                    <div className="font-medium text-sm">
                                      {productDetails?.product_id?.title ||
                                        "Unknown Product"}
                                    </div>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell className="text-sm text-gray-600">
                                {productDetails?.SKU || "N/A"}
                              </TableCell>
                              <TableCell>
                                <FormField
                                  control={form.control}
                                  name={`items.${index}.quantity`}
                                  render={({ field: quantityField }) => (
                                    <FormItem>
                                      <FormControl>
                                        <Input
                                          type="number"
                                          min="1"
                                          {...quantityField}
                                          onChange={(e) => {
                                            const value =
                                              parseInt(e.target.value) || 0;
                                            quantityField.onChange(value);
                                          }}
                                          className="w-20 h-8"
                                        />
                                      </FormControl>
                                    </FormItem>
                                  )}
                                />
                              </TableCell>
                              <TableCell>
                                <FormField
                                  control={form.control}
                                  name={`items.${index}.unit_price`}
                                  render={({ field: priceField }) => (
                                    <FormItem>
                                      <FormControl>
                                        <Input
                                          type="number"
                                          step="0.01"
                                          min="0"
                                          {...priceField}
                                          onChange={(e) => {
                                            const value =
                                              parseFloat(e.target.value) || 0;
                                            priceField.onChange(value);
                                          }}
                                          className="w-24 h-8"
                                        />
                                      </FormControl>
                                    </FormItem>
                                  )}
                                />
                              </TableCell>
                              <TableCell className="font-medium">
                                {formatCurrency(itemSubtotal)}
                              </TableCell>
                              <TableCell>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => remove(index)}
                                  className="text-red-600 hover:text-red-800 hover:bg-red-50"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>

                    {/* Order Summary */}
                    <div className="border-t pt-4 space-y-2">
                      <div className="flex justify-between text-lg font-semibold">
                        <span>Grand Total:</span>
                        <span>{formatCurrency(subtotal)}</span>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Pre-order Details */}
            <Card className="bg-white shadow border rounded-xl overflow-hidden">
              <CardHeader className=" border-b border-slate-200">
                <CardTitle className="flex items-center gap-3 text-slate-800">
                  <div className="p-2 rounded-lg bg-gradient-to-r from-purple-500 to-pink-600 text-white">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold">
                      Pre-order Management
                    </h2>
                    <p className="text-sm text-slate-600 font-normal">
                      Configure order settings and follow-up information
                    </p>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="followup_status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-gray-700">
                          Followup Status *
                        </FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger className="h-10">
                              <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="contacted">Contacted</SelectItem>
                            <SelectItem value="interested">
                              Interested
                            </SelectItem>
                            <SelectItem value="not_interested">
                              Not Interested
                            </SelectItem>
                            <SelectItem value="converted">Converted</SelectItem>
                            <SelectItem value="lost">🔴 Lost</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="assigned_to"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-gray-700">
                          Assigned To
                        </FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger className="h-10 w-full">
                              <SelectValue placeholder="Select employee" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="unassigned">
                              👤 Unassigned
                            </SelectItem>
                            {admins.map((admin) => (
                              <SelectItem key={admin._id} value={admin._id}>
                                👨‍💼 {admin.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage className="text-xs" />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="followup_date"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-gray-700">
                          Followup Date
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="date"
                            className="h-10"
                            min={format(new Date(), "yyyy-MM-dd")}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage className="text-xs" />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="order_source"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-gray-700">
                          Order Source
                        </FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger className="h-10 w-full">
                              <SelectValue placeholder="Select source" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="no-source">
                              📱 No source
                            </SelectItem>
                            {orderSources.map((source) => (
                              <SelectItem key={source._id} value={source._id}>
                                🎯 {source.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage className="text-xs" />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="order_tag"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-gray-700">
                          Order Tag
                        </FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger className="h-10 w-full">
                              <SelectValue placeholder="Select tag" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="no-tag">🏷️ No tag</SelectItem>
                            {orderTags.map((tag) => (
                              <SelectItem key={tag._id} value={tag._id}>
                                🏷️ {tag.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage className="text-xs" />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="paid_amount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-gray-700">
                          Paid Amount (BDT)
                        </FormLabel>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                            ৳
                          </span>
                          <FormControl>
                            <Input
                              type="number"
                              min="0"
                              max={preOrder.grand_total}
                              step="0.01"
                              placeholder="0.00"
                              className="pl-8 h-10"
                              {...field}
                              onChange={(e) =>
                                field.onChange(parseFloat(e.target.value) || 0)
                              }
                            />
                          </FormControl>
                        </div>
                        <div className="text-xs text-gray-500">
                          Maximum: {formatCurrency(preOrder.grand_total)}
                        </div>
                        <FormMessage className="text-xs" />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="is_star_lead"
                    render={({ field }) => (
                      <FormItem className="flex items-center space-x-3 space-y-0 pt-6">
                        <FormControl>
                          <input
                            type="checkbox"
                            checked={field.value}
                            onChange={field.onChange}
                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                          />
                        </FormControl>
                        <FormLabel className="text-sm font-medium text-gray-700 cursor-pointer flex items-center gap-2">
                          <span>⭐</span>
                          Mark as Star Lead
                        </FormLabel>
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="followup_notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700">
                        Follow-up Notes
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Follow-up notes..."
                          className="min-h-[100px]"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="payment_note"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700">
                        Payment Note
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Payment note..."
                          className="min-h-[80px]"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Form Validation Summary */}
            {!form.formState.isValid &&
              form.formState.isSubmitted &&
              Object.keys(form.formState.errors).length > 0 && (
                <Card className="border-red-200 bg-red-50">
                  <CardContent className="pt-4">
                    <div className="text-sm text-red-800">
                      <strong>Please fix the following errors:</strong>
                      <ul className="mt-2 list-disc list-inside space-y-1">
                        {Object.entries(form.formState.errors)
                          .filter(([key, error]) => (error as any)?.message) // Only show errors with messages
                          .map(([key, error]) => (
                            <li key={key}>
                              <span className="font-medium">
                                {key
                                  .replace(/_/g, " ")
                                  .charAt(0)
                                  .toUpperCase() +
                                  key.replace(/_/g, " ").slice(1)}
                                :
                              </span>{" "}
                              {(error as any)?.message}
                            </li>
                          ))}
                      </ul>
                    </div>
                  </CardContent>
                </Card>
              )}

            {/* Submit Button */}
            <div className="flex justify-end pt-6">
              <Button
                type="submit"
                disabled={isSubmitting}
                className="flex items-center gap-2"
              >
                {isSubmitting ? (
                  <div className="flex items-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                    <span>Updating...</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Save className="h-4 w-4" />
                    <span>Update Pre-Order</span>
                  </div>
                )}
              </Button>
            </div>
          </form>
        </Form>

        {/* Product Search Modal */}
        {showProductSearch && (
          <ProductSearch
            onSelect={handleProductSelect}
            onClose={() => setShowProductSearch(false)}
          />
        )}
      </div>
    </div>
  );
}
