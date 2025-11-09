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
import api from "@/lib/api";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { SelectComboWithSearch } from "../../orders/components/SelectWithSearch";
import { CheckCircle } from "lucide-react";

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
  district: z.string().min(1, "District is required"),
  thana: z.string().min(1, "Thana is required"),
  areaVillage: z.string().min(1, "Area/Village is required"),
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
      })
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
});

type OrderFormValues = z.infer<typeof orderFormSchema>;

// ---------------- Component ----------------
const MakeConfirm = ({ data }: { data: IIncompleteOrderDoc }) => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [availableThanas, setAvailableThanas] = useState<
    Array<{ value: string; label: string }>
  >([]);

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
      district: "",
      thana: "",
      areaVillage: "",
      products: [
        {
          variantId: data?.product_variant_id?._id?.toString() || "",
          productId:
            data?.product_variant_id?.product_id?._id?.toString() || "",
          title: data?.product_variant_id?.product_id?.title || "",
          quantity: data?.quantity || 1,
          unitPrice: data?.unit_price || 0,
        },
      ],
      orderStatus: "confirmed",
      date: new Date().toISOString().split("T")[0],
      shipping: 150,
      subtotal: 0,
      grandTotal: 0,
      paymentMethod: "cash_on_delivery",
    },
  });

  const { fields } = useFieldArray({
    control,
    name: "products",
  });

  // Watch district and products
  const selectedDistrict = watch("district");
  const watchedProducts = useWatch({ control, name: "products" });
  const shipping = useWatch({ control, name: "shipping" });

  // Update thanas when district changes
  useEffect(() => {
    if (selectedDistrict) {
      const thanas = thanasByCity[selectedDistrict] || [];
      setAvailableThanas(
        thanas.map((thana) => ({
          value: thana,
          label: thana,
        }))
      );

      // Reset thana if current one is invalid
      const currentThana = watch("thana");
      if (currentThana && !thanas.includes(currentThana)) {
        setValue("thana", "");
      }
    } else {
      setAvailableThanas([]);
    }
  }, [selectedDistrict, setValue, watch]);

  // Update shipping based on district
  useEffect(() => {
    if (selectedDistrict) {
      const isInsideDhaka = selectedDistrict === "Dhaka City";
      const shippingCost = isInsideDhaka ? 100 : 150;
      setValue("shipping", shippingCost);
    }
  }, [selectedDistrict, setValue]);

  // Calculate totals
  const subtotal =
    watchedProducts?.reduce((sum, product) => {
      return sum + (product.quantity || 0) * (product.unitPrice || 0);
    }, 0) || 0;

  const grandTotal = subtotal + (shipping || 0);

  // Generate address
  const generateAddress = (
    district: string,
    thana: string,
    areaVillage: string
  ) => {
    const parts = [areaVillage, thana, district].filter(
      (part) => part && part.trim() !== ""
    );
    return parts.join(", ");
  };

  const onSubmit = async (values: OrderFormValues) => {
    try {
      setLoading(true);

      const generatedAddress = generateAddress(
        values.district,
        values.thana,
        values.areaVillage
      );

      const response = await api.post("/order-management/make-confirm/", {
        ...values,
        address: generatedAddress,
        incomplete_id: data?._id,
      });

      toast.success(response.data?.message || "Order confirmed successfully!");
      router.refresh();
      reset();
    } catch (error: any) {
      console.error("Error confirming order:", error);
      toast.error(
        error.response?.data?.error?.message || "Failed to confirm order"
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
      <DialogContent className="max-h-[90vh] md:max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Confirm Order</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Customer Info */}
          <div>
            <label className="block text-sm font-medium mb-1">Name*</label>
            <input
              {...register("name")}
              className="mt-1 block w-full border rounded p-2"
              disabled={loading}
            />
            {errors.name && (
              <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>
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

          <div>
            <label className="block text-sm font-medium mb-1">
              Area/Village*
            </label>
            <textarea
              {...register("areaVillage")}
              className="mt-1 block w-full border rounded p-2"
              rows={2}
              placeholder="Enter your area or village name"
              disabled={loading}
            />
            {errors.areaVillage && (
              <p className="text-red-500 text-xs mt-1">
                {errors.areaVillage.message}
              </p>
            )}
            <p className="text-xs text-gray-500 mt-1">
              Provide your area or village name for precise delivery
            </p>
          </div>

          {/* Address Preview */}
          {watch("district") && watch("thana") && watch("areaVillage") && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-xs font-medium text-blue-900 mb-1">
                Delivery Address Preview:
              </p>
              <p className="text-sm text-blue-700">
                {generateAddress(
                  watch("district"),
                  watch("thana"),
                  watch("areaVillage")
                )}
              </p>
            </div>
          )}

          {/* Products */}
          <div className="space-y-2">
            <label className="block text-sm font-medium">Products</label>
            {fields.map((item, index) => (
              <div
                key={item.id}
                className="border p-3 rounded space-y-2 bg-gray-50"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <p className="font-medium text-sm">{item.title}</p>
                    <p className="text-xs text-gray-500">
                      SKU: {data?.product_variant_id?.SKU}
                    </p>
                    <p className="text-sm text-gray-700 mt-1">
                      Price: ৳{item.unitPrice}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-sm font-medium">Quantity:</label>
                  <input
                    type="number"
                    {...register(`products.${index}.quantity`, {
                      valueAsNumber: true,
                    })}
                    className="border p-2 w-20 rounded"
                    disabled={loading}
                    min="1"
                  />
                  <p className="text-sm text-gray-600 ml-2">
                    Total: ৳
                    {(watchedProducts[index]?.quantity || 0) *
                      (watchedProducts[index]?.unitPrice || 0)}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Delivery & Summary */}
          <div className="border-t pt-4 space-y-3">
            <h3 className="font-medium text-sm">Delivery Options</h3>

            <div className="space-y-2">
              <label
                className={`flex items-center gap-3 p-3 border rounded cursor-pointer ${
                  selectedDistrict === "Dhaka City"
                    ? "bg-blue-50 border-blue-200"
                    : "bg-gray-50 border-gray-200"
                }`}
              >
                <input
                  type="radio"
                  checked={selectedDistrict === "Dhaka City"}
                  readOnly
                  className="w-4 h-4"
                />
                <div className="flex-1">
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-sm">Inside Dhaka</span>
                    <span className="font-semibold text-sm">৳100</span>
                  </div>
                  <p className="text-xs text-gray-600 mt-1">
                    Delivery within Dhaka city
                  </p>
                </div>
              </label>

              <label
                className={`flex items-center gap-3 p-3 border rounded cursor-pointer ${
                  selectedDistrict && selectedDistrict !== "Dhaka City"
                    ? "bg-orange-50 border-orange-200"
                    : "bg-gray-50 border-gray-200"
                }`}
              >
                <input
                  type="radio"
                  checked={selectedDistrict !== "Dhaka City"}
                  readOnly
                  className="w-4 h-4"
                />
                <div className="flex-1">
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-sm">Outside Dhaka</span>
                    <span className="font-semibold text-sm">৳150</span>
                  </div>
                  <p className="text-xs text-gray-600 mt-1">
                    Delivery outside Dhaka district
                  </p>
                </div>
              </label>
            </div>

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
      </DialogContent>
    </Dialog>
  );
};

export default MakeConfirm;
