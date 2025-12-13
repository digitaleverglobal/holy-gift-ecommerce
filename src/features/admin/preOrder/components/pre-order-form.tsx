"use client";

import React, { useState, useCallback, useEffect } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Search,
  Trash2,
  Plus,
  Package,
  User,
  Calendar,
  Phone,
  MapPin,
  Loader2,
  Check,
  ChevronsUpDown,
} from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  preOrderValidationSchema,
  type PreOrderFormData,
} from "../validation/preOrderValidation";
import {
  createPreOrder,
  searchCustomerByPhone,
} from "../lib/api/preOrderClient";
import { ProductSearch } from "./product-search";
import { getFullUrl } from "@/lib/uploadToCloud";
import { thanasByCity } from "@/features/client/product/lib/bangladesh-locations";

// Bangladesh districts - same as POS OrderModal
const districts = [
  "Dhaka",
  "Chittagong",
  "Rajshahi",
  "Sylhet",
  "Barisal",
  "Khulna",
  "Rangpur",
  "Mymensingh",
  "Comilla",
  "Feni",
  "Brahmanbaria",
  "Rangamati",
  "Noakhali",
  "Chandpur",
  "Lakshmipur",
  "Chattogram",
  "Coxs Bazar",
  "Bandarban",
  "Khagrachhari",
  "Bogura",
  "Joypurhat",
  "Naogaon",
  "Natore",
  "Nawabganj",
  "Pabna",
  "Sirajganj",
  "Dinajpur",
  "Gaibandha",
  "Kurigram",
  "Lalmonirhat",
  "Nilphamari",
  "Panchagarh",
  "Thakurgaon",
  "Habiganj",
  "Moulvibazar",
  "Sunamganj",
  "Narsingdi",
  "Gazipur",
  "Shariatpur",
  "Narayanganj",
  "Tangail",
  "Kishoreganj",
  "Manikganj",
  "Munshiganj",
  "Faridpur",
  "Gopalganj",
  "Madaripur",
  "Rajbari",
  "Jhalokati",
  "Patuakhali",
  "Pirojpur",
  "Barguna",
  "Bagerhat",
  "Chuadanga",
  "Jessore",
  "Jhenaidah",
  "Kushtia",
  "Magura",
  "Meherpur",
  "Narail",
  "Satkhira",
  "Jamalpur",
  "Netrokona",
  "Sherpur",
];

interface ProductVariant {
  _id: string;
  SKU: string;
  regular_price: number;
  special_price: number;
  stock: number;
  image_url?: string;
  product_id: {
    _id: string;
    title: string;
    images: string[];
  };
}

interface Customer {
  _id: string;
  name: string;
  phone: string;
  alternative_phone?: string;
  email?: string;
  address: string;
  district: string;
  thana?: string;
  total_order: number;
  total_completed_order: number;
  notes?: string;
}

interface PreOrderFormProps {
  orderSources: Array<{ _id: string; name: string }>;
  orderTags: Array<{ _id: string; name: string }>;
}

export default function PreOrderForm({
  orderSources,
  orderTags,
}: PreOrderFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [customerLoading, setCustomerLoading] = useState(false);
  const [existingCustomer, setExistingCustomer] = useState<Customer | null>(
    null
  );
  const [phoneSearchValue, setPhoneSearchValue] = useState("");
  const [showProductSearch, setShowProductSearch] = useState(false);
  const [districtOpen, setDistrictOpen] = useState(false);
  const [thanaOpen, setThanaOpen] = useState(false);
  const router = useRouter();

  const form = useForm({
    resolver: zodResolver(preOrderValidationSchema),
    defaultValues: {
      customer: {
        name: "",
        phone: "",
        alternative_phone: "",
        address: "",
        district: "",
        thana: "",
      },
      items: [],
      followup_date: "",
      followup_notes: "",
      order_source: "",
      order_tag: "",
      paid_amount: 0,
      payment_note: "",
    },
    mode: "onChange" as const,
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  const watchedItems = form.watch("items");
  const watchedPhone = form.watch("customer.phone");

  // Calculate totals
  const subtotal = watchedItems.reduce((total, item) => {
    return total + item.quantity * item.unit_price;
  }, 0);

  // Search customer by phone - similar to POS OrderModal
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

        if (customers.length > 0) {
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

  const handleProductSelect = useCallback(
    (product: ProductVariant) => {
      const existingIndex = fields.findIndex(
        (field) => field.product_variant_id === product._id
      );

      if (existingIndex >= 0) {
        // Update quantity if product already exists
        const currentQuantity = watchedItems[existingIndex]?.quantity || 0;
        form.setValue(`items.${existingIndex}.quantity`, currentQuantity + 1);
        updateItemSubtotal(existingIndex);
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

  const updateItemSubtotal = useCallback(
    (index: number) => {
      const quantity = form.getValues(`items.${index}.quantity`);
      const unitPrice = form.getValues(`items.${index}.unit_price`);
      const subtotal = quantity * unitPrice;

      // This triggers re-render for total calculation
      form.trigger(`items.${index}`);
    },
    [form]
  );

  const onSubmit = async (data: any) => {
    if (data.items.length === 0) {
      toast.error("Please add at least one product");
      return;
    }

    setIsSubmitting(true);
    try {
      const preOrderData = {
        ...data,
        customer: {
          ...data.customer,
          phone: data.customer.phone.startsWith("+88")
            ? data.customer.phone
            : `+88${data.customer.phone.replace(/^0/, "")}`,
        },
        // Convert "none" values to undefined for API
        order_tag: data.order_tag === "none" ? undefined : data.order_tag,
        order_source:
          data.order_source === "none" ? undefined : data.order_source,
      };

      await createPreOrder(preOrderData);
      toast.success("Pre-order created successfully!");
      router.push("/admin/pre-orders");
    } catch (error: any) {
      toast.error(error.message || "Failed to create pre-order");
      console.error("Error creating pre-order:", error);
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

  const getProductDetails = (item: any) => {
    return item._productDetails as ProductVariant;
  };

  return (
    <div className="min-h-full  py-4">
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
                  Create Pre-order
                </h1>
                <p className="text-slate-600 mt-1">
                  Create a new pre-order for customers with advanced order
                  management
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              onClick={() => router.back()}
              className="px-6 py-3 border-2 hover:bg-slate-50 transition-all duration-200"
            >
              Cancel
            </Button>
          </div>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Customer Information */}
          <Card className="bg-white shadow-none border rounded-xl overflow-hidden">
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
                <div>
                  <Label htmlFor="phone" className="text-sm font-medium mb-1">
                    Mobile Number* (Guest)
                  </Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="01XXXXXXXXX"
                      value={form.watch("customer.phone")}
                      onChange={(e) => handlePhoneSearch(e.target.value)}
                      className="pl-10"
                    />
                    {customerLoading && (
                      <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 animate-spin text-gray-400" />
                    )}
                  </div>
                  {existingCustomer && (
                    <p className="text-xs text-green-600 mt-1">
                      ✓ Existing customer found
                    </p>
                  )}
                  {form.formState.errors.customer?.phone && (
                    <p className="text-sm text-red-600">
                      {form.formState.errors.customer.phone.message}
                    </p>
                  )}
                </div>

                <div>
                  <Label
                    htmlFor="alt-phone"
                    className="text-sm font-medium mb-1"
                  >
                    Alternative Mobile Number
                  </Label>
                  <Input
                    id="alt-phone"
                    placeholder="+8801xxxxxxxxx"
                    {...form.register("customer.alternative_phone")}
                  />
                </div>

                <div>
                  <Label htmlFor="name" className="text-sm font-medium mb-1">
                    Name *
                  </Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      id="name"
                      placeholder="Customer Name"
                      {...form.register("customer.name")}
                      className="pl-10"
                    />
                  </div>
                  {form.formState.errors.customer?.name && (
                    <p className="text-sm text-red-600">
                      {form.formState.errors.customer.name.message}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="date" className="text-sm font-medium mb-1">
                    Order Date *
                  </Label>
                  <Input
                    id="date"
                    type="date"
                    defaultValue={format(new Date(), "yyyy-MM-dd")}
                    readOnly
                    disabled
                  />
                </div>

                <div className="md:col-span-2">
                  <Label htmlFor="address" className="text-sm font-medium mb-1">
                    Address *
                  </Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Textarea
                      id="address"
                      placeholder="Full Address"
                      {...form.register("customer.address")}
                      className="pl-10 min-h-[60px]"
                    />
                  </div>
                  {form.formState.errors.customer?.address && (
                    <p className="text-sm text-red-600">
                      {form.formState.errors.customer.address.message}
                    </p>
                  )}
                </div>

                <div>
                  <Label
                    htmlFor="district"
                    className="text-sm font-medium mb-1"
                  >
                    District *
                  </Label>
                  <Popover open={districtOpen} onOpenChange={setDistrictOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={districtOpen}
                        className="w-full justify-between"
                      >
                        {form.watch("customer.district")
                          ? districts.find(
                              (district) =>
                                district === form.watch("customer.district")
                            )
                          : "Select District"}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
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
                                  setDistrictOpen(false);
                                }}
                              >
                                <Check
                                  className={`mr-2 h-4 w-4 ${
                                    form.watch("customer.district") === district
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
                  {form.formState.errors.customer?.district && (
                    <p className="text-sm text-red-600">
                      {form.formState.errors.customer.district.message}
                    </p>
                  )}
                </div>

                {form.watch("customer.district") && (
                  <div>
                    <Label htmlFor="thana" className="text-sm font-medium mb-1">
                      Thana
                    </Label>
                    <Popover open={thanaOpen} onOpenChange={setThanaOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={thanaOpen}
                          className="w-full justify-between"
                        >
                          {form.watch("customer.thana")
                            ? thanasByCity[
                                form.watch("customer.district")
                              ]?.find(
                                (thana) =>
                                  thana === form.watch("customer.thana")
                              )
                            : "Select Thana"}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-full p-0">
                        <Command>
                          <CommandInput placeholder="Search thana..." />
                          <CommandList>
                            <CommandEmpty>No thana found.</CommandEmpty>
                            <CommandGroup>
                              {(
                                thanasByCity[form.watch("customer.district")] ||
                                []
                              ).map((thana) => (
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
                                      form.watch("customer.thana") === thana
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
                    {form.formState.errors.customer?.thana && (
                      <p className="text-sm text-red-600">
                        {form.formState.errors.customer.thana.message}
                      </p>
                    )}
                  </div>
                )}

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
              </div>
            </CardContent>
          </Card>

          {/* Pre-order Details */}
          <Card className="bg-gradient-to-br from-yellow-50 to-white shadow-none border rounded-xl overflow-hidden">
            <CardHeader className=" border-b border-slate-200">
              <CardTitle className="flex items-center gap-3 text-slate-800">
                <div className="p-2 rounded-lg bg-gradient-to-r from-purple-500 to-pink-600 text-white">
                  <Calendar className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold">Pre-order Details</h2>
                  <p className="text-sm text-slate-600 font-normal">
                    Configure order settings and follow-up information
                  </p>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label
                    htmlFor="followup-date"
                    className="text-sm font-medium mb-1"
                  >
                    Followup Date
                  </Label>
                  <Input
                    id="followup-date"
                    type="date"
                    {...form.register("followup_date")}
                  />
                </div>

                <div>
                  <Label
                    htmlFor="order-tag"
                    className="text-sm font-medium mb-1"
                  >
                    Order Tag
                  </Label>
                  <Select
                    onValueChange={(value) => form.setValue("order_tag", value)}
                    value={form.watch("order_tag")}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select Tag" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No Tag</SelectItem>
                      {orderTags.map((tag) => (
                        <SelectItem key={tag._id} value={tag._id}>
                          {tag.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label
                    htmlFor="order-source"
                    className="text-sm font-medium mb-1"
                  >
                    Order Source
                  </Label>
                  <Select
                    onValueChange={(value) =>
                      form.setValue("order_source", value)
                    }
                    value={form.watch("order_source")}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select Source" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No Source</SelectItem>
                      {orderSources.map((source) => (
                        <SelectItem key={source._id} value={source._id}>
                          {source.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Products */}
          <Card className="bg-white shadow-none border rounded-xl overflow-hidden">
            <CardHeader className=" border-b border-slate-200">
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-3 text-slate-800">
                  <div className="p-2 rounded-lg bg-gradient-to-r from-green-500 to-emerald-600 text-white">
                    <Package className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold">Products</h2>
                    <p className="text-sm text-slate-600 font-normal">
                      Add and manage products for this pre-order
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
              {fields.length > 0 ? (
                <div className="border rounded-md">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Image</TableHead>
                        <TableHead>Variation</TableHead>
                        <TableHead>Unit Price</TableHead>
                        <TableHead>Quantity</TableHead>
                        <TableHead>Subtotal</TableHead>
                        <TableHead>Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {fields.map((field, index) => {
                        const productDetails = getProductDetails(field);
                        const quantity = watchedItems[index]?.quantity || 0;
                        const unitPrice = watchedItems[index]?.unit_price || 0;
                        const itemSubtotal = quantity * unitPrice;

                        return (
                          <TableRow key={field.id}>
                            <TableCell>
                              <div className="font-medium">
                                {productDetails?.product_id.title ||
                                  "Unknown Product"}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="h-10 w-10 rounded-md bg-gray-100 flex items-center justify-center">
                                {productDetails?.image_url ? (
                                  <img
                                    src={
                                      getFullUrl(productDetails.image_url[0]) ||
                                      "/placeholder.jpg"
                                    }
                                    alt={productDetails.product_id.title}
                                    className="h-10 w-10 rounded-md object-cover"
                                  />
                                ) : (
                                  <Package className="h-5 w-5 text-gray-400" />
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline">
                                {productDetails?.SKU || "N/A"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                step="0.01"
                                min="0"
                                className="w-24"
                                {...form.register(`items.${index}.unit_price`, {
                                  valueAsNumber: true,
                                  onChange: () => updateItemSubtotal(index),
                                })}
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                min="1"
                                className="w-20"
                                {...form.register(`items.${index}.quantity`, {
                                  valueAsNumber: true,
                                  onChange: () => updateItemSubtotal(index),
                                })}
                              />
                            </TableCell>
                            <TableCell>
                              <span className="font-medium">
                                {formatCurrency(itemSubtotal)}
                              </span>
                            </TableCell>
                            <TableCell>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => remove(index)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="text-center py-8 border-2 border-dashed rounded-md">
                  <Package className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-semibold text-gray-900">
                    No products added
                  </h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Get started by adding a product.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Note/Conversion */}
          <Card className="gap-1">
            <CardHeader>
              <CardTitle>Note/Conversion</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder="Add notes or conversation details..."
                {...form.register("followup_notes")}
              />
            </CardContent>
          </Card>

          {/* Summary */}
          <Card className="gap-1">
            <CardHeader>
              <CardTitle>Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center">
                <span>Subtotal (Tk):</span>
                <span className="font-semibold">
                  {formatCurrency(subtotal)}
                </span>
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="flex bg-amber-100 rounded flex-col md:flex-row md:items-center justify-between md:gap-4">
                  <Label
                    htmlFor="paid-amount"
                    className="text-sm font-medium mb-1"
                  >
                    Paid Amount (Tk):
                  </Label>
                  <Input
                    id="paid-amount"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0"
                    {...form.register("paid_amount", { valueAsNumber: true })}
                    className="w-28 bg-white"
                  />
                </div>

                <div>
                  <Label
                    htmlFor="payment-note"
                    className="text-sm font-medium mb-1"
                  >
                    Payment Note
                  </Label>
                  <Textarea
                    id="payment-note"
                    placeholder="Payment details or note..."
                    {...form.register("payment_note")}
                  />
                </div>
              </div>

              <p className="text-sm text-muted-foreground">
                NB: * marked are required field.
              </p>
            </CardContent>
          </Card>

          {/* Submit Button */}
          <div className="flex justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="px-8 py-3 bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 text-white shadow-lg transition-all duration-200 transform hover:scale-105"
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Creating...
                </>
              ) : (
                "Create Pre-Order"
              )}
            </Button>
          </div>
        </form>

        {/* Product Search Modal */}
        {showProductSearch && (
          <ProductSearch
            onProductSelect={handleProductSelect}
            onClose={() => setShowProductSearch(false)}
          />
        )}
      </div>
    </div>
  );
}
