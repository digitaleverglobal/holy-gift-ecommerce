"use client";

import React, { useState, useEffect } from "react";
import { IIncompleteOrderDoc } from "../utils/interface";
import { useForm, useFieldArray, Controller } from "react-hook-form";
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

// ---------------- Districts ----------------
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

const districtOptions = districts.map((district) => ({
  value: district.toLowerCase(),
  label: district,
}));

// ---------------- Validation Schema ----------------
const orderFormSchema = z.object({
  mobile: z.string().min(11, "Mobile number must be at least 11 digits"),
  alternativeNumber: z.string().optional(),
  name: z.string().min(1, "Name is required"),
  email: z.string().optional(),
  address: z.string().min(1, "Address is required"),
  district: z.string().min(1, "District is required"),
  orderSource: z.string().optional(),
  orderTag: z.string().optional(),
  customerTag: z.string().optional(),

  products: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantId: z.string().min(1),
        name: z.string(),
        sku: z.string(),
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
  console.log(data);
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
      mobile: data?.phone,
      name: data?.customer?.name || "",
      email: data?.customer?.email || "",
      address: data?.address || "",
      district: "",
      products: [
        {
          productId: data?.product_id?._id.toString(),
          variantId: data?.product_id?._id.toString(),
          name: data?.product_id?.title,
          sku: data?.product_id?.SKU,
          quantity: data?.quantity,
          unitPrice: data?.unit_price,
        },
      ],
      orderStatus: "pending",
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
  console.log(errors);
  // Watch district and products for calculations
  const selectedDistrict = watch("district");
  const watchedProducts = watch("products");

  // Calculate shipping based on district
  useEffect(() => {
    if (selectedDistrict) {
      const isDhaka = selectedDistrict.toLowerCase() === "dhaka";
      const shippingCost = isDhaka ? 100 : 150;
      setValue("shipping", shippingCost);
    }
  }, [selectedDistrict, setValue]);

  // Calculate subtotal and grand total
  useEffect(() => {
    const subtotal = watchedProducts.reduce((sum, product) => {
      return sum + (product.quantity || 0) * (product.unitPrice || 0);
    }, 0);

    const shipping = watch("shipping") || 0;
    const grandTotal = subtotal + shipping;

    setValue("subtotal", subtotal);
    setValue("grandTotal", grandTotal);
  }, [watchedProducts, watch, setValue]);

  const onSubmit = async (values: OrderFormValues) => {
    try {
      setLoading(true);
      console.log(values);
      const response = await api.post("/api/orders/confirm", values);
      toast.success(response.data?.message || "Order submitted successfully!");
      router.refresh();
      reset();
    } catch (error: any) {
      console.error("Error submitting order:", error);
      toast.error(
        error.response?.data?.error?.message || "Failed to submit order"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost">Make Confirm</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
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

          <div>
            <label className="block text-sm font-medium mb-1">Address*</label>
            <textarea
              {...register("address")}
              className="mt-1 block w-full border rounded p-2"
              rows={3}
              disabled={loading}
            />
            {errors.address && (
              <p className="text-red-500 text-xs mt-1">
                {errors.address.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">District*</label>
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
                    <p className="font-medium text-sm">{item.name}</p>
                    <p className="text-xs text-gray-500">SKU: {item.sku}</p>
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
                    placeholder="Qty"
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

          {/* Delivery Options */}
          <div className="border-t pt-4 space-y-3">
            <h3 className="font-medium text-sm">Delivery Options</h3>

            <div className="space-y-2">
              <label className="flex items-center gap-3 p-3 border rounded cursor-pointer bg-blue-50 border-blue-200">
                <input
                  type="radio"
                  value="inside_dhaka"
                  checked={selectedDistrict?.toLowerCase() === "dhaka"}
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

              <label className="flex items-center gap-3 p-3 border rounded cursor-pointer bg-orange-50 border-orange-200">
                <input
                  type="radio"
                  value="inside_dhaka"
                  checked={selectedDistrict?.toLowerCase() !== "dhaka"}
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
                <span className="font-medium">৳{watch("subtotal") || 0}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Shipping:</span>
                <span className="font-medium">৳{watch("shipping") || 0}</span>
              </div>
              <div className="flex justify-between text-base font-bold border-t pt-2">
                <span>Grand Total:</span>
                <span>৳{watch("grandTotal") || 0}</span>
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
              {loading ? "Submitting..." : "Submit Order"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default MakeConfirm;
