"use client";

import React, { useState, useEffect } from "react";
import { IIncompleteOrderDoc } from "../utils/interface";
import { useForm, useFieldArray, Controller, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import api from "@/lib/api";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { SelectComboWithSearch } from "../../orders/components/SelectWithSearch";
import { CheckCircle, Plus, Trash2 } from "lucide-react";
import { IDeliveryCharge } from "@/features/client/product/types/product";
import { AddProductModal } from "@/features/admin/order-details/components/AddProductModal";
import type { IProductVariantForModal } from "@/features/admin/order-details/types/product-variant";
import { getEffectivePrice } from "@/features/admin/order-details/types/product-variant";

// Import SAME data as OrderForm
import {
  bangladeshCities,
  thanasByCity,
} from "@/features/client/product/lib/bangladesh-locations";

const districtOptions = bangladeshCities.map((city) => ({
  value: city,
  label: city,
}));

// ---------------- Validation Schema ----------------
const orderFormSchema = z.object({
  mobile: z.string().min(11, "Mobile number must be at least 11 digits"),
  alternativeNumber: z.string().optional(),
  name: z.string().min(1, "Name is required"),
  email: z.string().optional(),
  address: z.string().optional(),
  district: z.string().min(1, "District is required"),
  thana: z.string().min(1, "Thana is required"),
  orderSource: z.string().optional(),
  orderTag: z.string().optional(),
  customerTag: z.string().optional(),

  products: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantId: z.string().min(1),
        title: z.string(),
        quantity: z.number().min(1),
        unitPrice: z.number().min(0),
        discount: z.number().min(0).optional(),
        discountType: z.enum(["amount", "percentage"]).optional(),
        SKU: z.string().optional(),
        attributes: z
          .array(
            z.object({
              _id: z.string(),
              item_name: z.string(),
            }),
          )
          .optional(),
      }),
    )
    .min(1, "At least one product is required"),

  orderStatus: z.string().min(1),
  orderNote: z.string().optional(),
  staffNote: z.string().optional(),
  packingNote: z.string().optional(),

  date: z.string().min(1),
  referenceNo: z.string().optional(),
  subtotal: z.number().optional(),
  discountAmount: z.number().min(0).optional(),
  discountType: z.enum(["amount", "percentage"]).optional(),
  shipping: z.number().min(0).optional(),
  grandTotal: z.number().optional(),
  advancePayment: z.number().min(0).optional(),
  courierChargedToMe: z.number().optional(),
  paymentMethod: z.string().optional(),
  courierOption: z.string().optional(),
});

type OrderFormValues = z.infer<typeof orderFormSchema>;

// ---------------- Component ----------------
const MakeConfirm = ({ data }: { data: IIncompleteOrderDoc }) => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [availableThanas, setAvailableThanas] = useState<
    Array<{ value: string; label: string }>
  >([]);
  const [deliveryOptions, setDeliveryOptions] = useState<IDeliveryCharge[]>([]);
  const [loadingCharges, setLoadingCharges] = useState(false);
  const [deliveryError, setDeliveryError] = useState<string | null>(null);
  const [isAddProductModalOpen, setIsAddProductModalOpen] = useState(false);

  console.log("data from make confirm modal", data);
  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<OrderFormValues>({
    resolver: zodResolver(orderFormSchema),
    defaultValues: {
      mobile: data?.phone || "",
      name: data?.customer?.name || "",
      email: data?.customer?.email || "",
      address: data?.address || "",
      district: "",
      thana: "",
      products: [
        {
          variantId: data?.product_variant_id?._id?.toString() || "",
          productId:
            data?.product_variant_id?.product_id?._id?.toString() || "",
          title: data?.product_variant_id?.product_id?.title || "",
          quantity: data?.quantity || 1,
          unitPrice: data?.unit_price || 0,
          SKU: data?.product_variant_id?.SKU || "",
          attributes:
            (data?.product_variant_id as any)?.attributes?.map((attr: any) => ({
              _id: attr._id?.toString() || attr._id,
              item_name: attr.item_name,
            })) || [],
        },
      ],
      orderStatus: "confirmed",
      date: new Date().toISOString().split("T")[0],
      shipping: 150,
      subtotal: 0,
      grandTotal: 0,
      paymentMethod: "cash_on_delivery",
      courierOption: "",
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "products",
  });

  // Watch district and products
  const selectedDistrict = watch("district");
  const watchedProducts = useWatch({ control, name: "products" });
  const shipping = useWatch({ control, name: "shipping" });
  const courierOption = useWatch({ control, name: "courierOption" });

  // Fetch delivery charges on mount
  useEffect(() => {
    const fetchDeliveryCharges = async () => {
      setLoadingCharges(true);
      setDeliveryError(null);
      try {
        const res = await fetch("/api/delivery-charge", { cache: "no-store" });
        const json = await res.json();
        if (!json?.success) throw new Error(json?.error?.message || "Failed");
        setDeliveryOptions(json.data || []);
        // Set default courier option if not set
        if (!courierOption && json.data?.length) {
          setValue("courierOption", json.data[0].location);
          setValue("shipping", json.data[0].amount);
        }
      } catch (e: any) {
        setDeliveryError(e?.message || "Failed to load delivery charges");
      } finally {
        setLoadingCharges(false);
      }
    };
    fetchDeliveryCharges();
  }, []);

  // Update shipping when courier option changes
  useEffect(() => {
    if (courierOption && deliveryOptions.length > 0) {
      const selectedOption = deliveryOptions.find(
        (opt) => opt.location === courierOption,
      );
      if (selectedOption) {
        setValue("shipping", selectedOption.amount);
      }
    }
  }, [courierOption, deliveryOptions, setValue]);

  // Update thanas when district changes
  useEffect(() => {
    if (selectedDistrict) {
      const thanas = thanasByCity[selectedDistrict] || [];
      setAvailableThanas(
        thanas.map((thana) => ({
          value: thana,
          label: thana,
        })),
      );

      // Reset thana if current one is invalid
      const currentThana = watch("thana");
      if (currentThana && !thanas.includes(currentThana)) {
        setValue("thana", "");
      }
    } else {
      setAvailableThanas([]);
    }
  }, [selectedDistrict, setValue]);

  // Handle adding product from modal
  const handleAddProduct = (
    variant: IProductVariantForModal,
    quantity: number,
  ) => {
    append({
      productId: variant.product?._id?.toString() || "",
      variantId: variant._id,
      title: variant.product?.title || "",
      quantity: quantity,
      unitPrice: getEffectivePrice(variant),
      SKU: variant.SKU,
      attributes:
        variant.attributes?.map((attr) => ({
          _id: attr._id,
          item_name: attr.item_name,
        })) || [],
    });
    setIsAddProductModalOpen(false);
  };

  // Handle removing product
  const handleRemoveProduct = (index: number) => {
    if (fields.length > 1) {
      remove(index);
    } else {
      toast.error("At least one product is required");
    }
  };

  // Calculate totals
  const subtotal =
    watchedProducts?.reduce((sum, product) => {
      return sum + (product.quantity || 0) * (product.unitPrice || 0);
    }, 0) || 0;

  const grandTotal = subtotal + (shipping || 0);

  // Generate address
  const generateAddress = (district: string, thana: string) => {
    const parts = [thana, district].filter(
      (part) => part && part.trim() !== "",
    );
    return parts.join(", ");
  };

  const onSubmit = async (values: OrderFormValues) => {
    try {
      setLoading(true);

      // Use manual address if provided, otherwise generate from district/thana
      const finalAddress = values.address
        ? values.address
        : generateAddress(values.district, values.thana);

      const response = await api.post("/order-management/make-confirm/", {
        ...values,
        // Send computed totals explicitly (form defaults for these stay 0
        // because they are display-only fields, not registered inputs)
        subtotal,
        grandTotal,
        shipping: shipping || 0,
        address: finalAddress,
        incomplete_id: data?._id,
      });

      toast.success(response.data?.message || "Order confirmed successfully!");
      router.refresh();
      reset();
    } catch (error: any) {
      console.error("Error confirming order:", error);
      toast.error(
        error.response?.data?.error?.message || "Failed to confirm order",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" className="p-0">
          <CheckCircle className="h-4 w-4 mr-2" />
          Confirm Order
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] md:max-w-4xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Confirm Order</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Customer Info */}
            <div>
              <label className="block text-sm font-medium mb-1">Name*</label>
              <input
                {...register("name")}
                className="mt-1 block w-full border rounded p-2"
                disabled={loading}
              />
              {errors.name && (
                <p className="text-red-500 text-xs mt-1">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Mobile*</label>
              <input
                {...register("mobile")}
                className="mt-1 block w-full border rounded p-2"
                disabled={loading}
              />
              {errors.mobile && (
                <p className="text-red-500 text-xs mt-1">
                  {errors.mobile.message}
                </p>
              )}
            </div>

            {/* Address Field */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-1">Address</label>
              <textarea
                {...register("address")}
                className="mt-1 block w-full border rounded p-2 min-h-[80px]"
                disabled={loading}
                placeholder="Enter full address (House/Road/Area details)..."
              />
              {errors.address && (
                <p className="text-red-500 text-xs mt-1">
                  {errors.address.message}
                </p>
              )}
            </div>
          </div>

          {/* District & Thana */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                District*
              </label>
              <Controller
                name="district"
                control={control}
                render={({ field }) => (
                  <SelectComboWithSearch
                    options={districtOptions}
                    placeholder="Select district..."
                    value={field.value}
                    onChange={field.onChange}
                    buttonClassName="w-full"
                    popoverClassName="w-full"
                  />
                )}
              />
              {errors.district && (
                <p className="text-red-500 text-xs mt-1">
                  {errors.district.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Thana*</label>
              <Controller
                name="thana"
                control={control}
                render={({ field }) => (
                  <SelectComboWithSearch
                    options={availableThanas}
                    placeholder={
                      selectedDistrict
                        ? "Select thana..."
                        : "Select district first"
                    }
                    value={field.value}
                    onChange={field.onChange}
                    buttonClassName="w-full"
                    popoverClassName="w-full"
                  />
                )}
              />
              {errors.thana && (
                <p className="text-red-500 text-xs mt-1">
                  {errors.thana.message}
                </p>
              )}
              <p className="text-xs text-gray-500 mt-1">
                {selectedDistrict
                  ? "Select your thana"
                  : "Please select a district first"}
              </p>
            </div>
          </div>

          {/* Address Preview */}
          {(watch("district") && watch("thana") || watch("address")) && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-xs font-medium text-blue-900 mb-1">
                Delivery Address Preview:
              </p>
              <p className="text-sm text-blue-700">
                {watch("address") || generateAddress(watch("district"), watch("thana"))}
              </p>
            </div>
          )}

          {/* Products */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="block text-sm font-medium">Products</label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsAddProductModalOpen(true)}
                className="flex items-center gap-1 bg-emerald-600 text-white hover:text-white hover:bg-emerald-400"
              >
                <Plus className="h-4 w-4" />
                Add Product
              </Button>
            </div>
            {fields.map((item, index) => {
              // Get variant data for the first item (from incomplete order)
              const variantData = index === 0 ? data?.product_variant_id : null;
              const productSKU = item.SKU || variantData?.SKU;
              const productAttributes = item.attributes || [];

              return (
                <div
                  key={item.id}
                  className="border  border-amber-300 rounded-lg p-3 bg-gradient-to-tl  from-amber-100 via-white to-amber-100 hover:shadow-sm transition-shadow"
                >
                  <div className="flex items-start gap-3">
                    {/* Product Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex-1">
                          <h4 className="font-medium text-sm line-clamp-1">
                            {item.title}
                          </h4>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            {productSKU && (
                              <Badge variant="outline" className="text-xs">
                                {productSKU}
                              </Badge>
                            )}
                            <span className="text-xs text-gray-600">
                              ৳{item.unitPrice}
                            </span>
                            {productAttributes &&
                              productAttributes.length > 0 && (
                                <>
                                  {productAttributes.map((attr) => (
                                    <Badge
                                      key={attr._id}
                                      variant="secondary"
                                      className="text-xs"
                                    >
                                      {attr.item_name}
                                    </Badge>
                                  ))}
                                </>
                              )}
                          </div>
                        </div>
                        {fields.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveProduct(index)}
                            className="text-red-500 hover:text-red-700 hover:bg-red-50 -mt-1"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>

                      {/* Quantity and Total */}
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2">
                          <label className="text-xs text-gray-600">Qty:</label>
                          <input
                            type="number"
                            {...register(`products.${index}.quantity`, {
                              valueAsNumber: true,
                            })}
                            className="border border-gray-300 rounded px-2 py-1 w-16 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            disabled={loading}
                            min="1"
                          />
                        </div>
                        <div className="flex items-center gap-1 text-sm">
                          <span className="text-gray-600">Total:</span>
                          <span className="font-semibold text-gray-900">
                            ৳
                            {(watchedProducts[index]?.quantity || 0) *
                              (watchedProducts[index]?.unitPrice || 0)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Delivery & Summary */}
          <div className="border-t pt-4 space-y-3">
            <h3 className="font-medium text-sm">Delivery Options</h3>

            {loadingCharges ? (
              <div className="text-center py-4 text-sm text-gray-500">
                Loading delivery options...
              </div>
            ) : deliveryError ? (
              <div className="text-center py-4 text-sm text-red-500">
                {deliveryError}
              </div>
            ) : deliveryOptions.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {deliveryOptions.map((option) => (
                  <label
                    key={option._id}
                    className={`flex items-center gap-3 p-3 border rounded cursor-pointer transition-colors ${
                      courierOption === option.location
                        ? option.location === "inside_dhaka"
                          ? "bg-blue-50 border-blue-200"
                          : "bg-orange-50 border-orange-200"
                        : "bg-gray-50 border-gray-200 hover:bg-gray-100"
                    }`}
                    onClick={() => setValue("courierOption", option.location)}
                  >
                    <input
                      type="radio"
                      checked={courierOption === option.location}
                      onChange={() =>
                        setValue("courierOption", option.location)
                      }
                      className="w-4 h-4"
                    />
                    <div className="flex-1">
                      <div className="flex justify-between items-center">
                        <span className="font-medium text-sm capitalize">
                          {option.location.replace("_", " ")}
                        </span>
                        <span className="font-semibold text-sm">
                          ৳{option.amount}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 mt-1">
                        {option.location === "inside_dhaka"
                          ? "Delivery within Dhaka city"
                          : "Delivery outside Dhaka district"}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            ) : (
              <div className="text-center py-4 text-sm text-gray-500">
                No delivery options available
              </div>
            )}

            {/* Order Summary */}
            <div className="bg-gray-50 p-3 rounded space-y-2">
              <div className="flex justify-between text-sm">
                <span>Subtotal:</span>
                <span className="font-medium">৳{subtotal || 0}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Shipping:</span>
                <span className="font-medium">৳{shipping || 0}</span>
              </div>
              <div className="flex justify-between text-base font-bold border-t pt-2">
                <span>Grand Total:</span>
                <span>৳{grandTotal || 0}</span>
              </div>
            </div>

            {/* Payment Method */}
            <div>
              <h3 className="font-medium text-sm mb-2">Payment Method</h3>
              <label className="flex items-center gap-3 p-3 border rounded bg-green-50 border-green-200">
                <input
                  type="radio"
                  value="cash_on_delivery"
                  checked={true}
                  readOnly
                  className="w-4 h-4"
                />
                <div className="flex-1">
                  <span className="font-medium text-sm">Cash on Delivery</span>
                  <p className="text-xs text-gray-600 mt-1">
                    Pay when you receive the product
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* Submit */}
          <DialogFooter>
            <DialogTrigger asChild>
              <button
                type="button"
                className="px-4 py-2 rounded border mr-2"
                disabled={loading}
              >
                Close
              </button>
            </DialogTrigger>
            <Button
              type="submit"
              disabled={loading}
              className={`px-4 py-2 rounded text-white ${
                loading ? "bg-gray-400 cursor-not-allowed" : "bg-primary"
              }`}
            >
              {loading ? "Submitting..." : "Confirm Order"}
            </Button>
          </DialogFooter>
        </form>

        {/* Add Product Modal */}
        <AddProductModal
          isOpen={isAddProductModalOpen}
          onClose={() => setIsAddProductModalOpen(false)}
          onAddProduct={handleAddProduct}
        />
      </DialogContent>
    </Dialog>
  );
};

export default MakeConfirm;
