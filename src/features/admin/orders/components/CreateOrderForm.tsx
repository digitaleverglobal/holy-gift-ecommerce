"use client";

import { useState, useEffect, useCallback } from "react";
import { useForm, useFieldArray, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { ShoppingCart } from "lucide-react";
import { orderSchema, OrderFormData } from "../types/order-form";
import CustomerInformationCard from "./CustomerInformationCard";
import ProductsTable from "./ProductsTable";
import OrderDetailsCard from "./OrderDetailsCard";
import OrderSummaryCard from "./OrderSummaryCard";
import { OrderPaymentsForm } from "./OrderPaymentsForm";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { CourierSuccessRateCard } from "./CourierSuccessRateCard";

// API Error handling utility
interface ApiError {
  success: boolean;
  message?: string;
  error?: {
    message: string;
    details?: any;
  };
}

const handleApiError = (error: any): string => {
  if (error.response?.data) {
    const apiError = error.response.data as ApiError;
    return apiError.message || apiError.error?.message || "Unknown API error";
  }

  if (error.message) {
    return error.message;
  }

  if (typeof error === "string") {
    return error;
  }

  return "An unexpected error occurred";
};

export default function CreateOrderForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<OrderFormData>({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      mobile: "",
      alternativeNumber: "",
      name: "",
      email: "",
      address: "",
      district: "",
      thana: "",
      orderSource: "",
      orderTag: "",
      customerTag: "",
      totalOrders: 0,
      completedOrders: 0,
      products: [],
      orderStatus: "",
      orderNote: "",
      staffNote: "",
      packingNote: "",
      courierNote: "",
      date: new Date().toISOString().split("T")[0],
      referenceNo: "",
      subtotal: 0,
      discountAmount: 0,
      discountType: "amount",
      afterDiscount: 0,
      shipping: 0,
      grandTotal: 0,
      advancePayment: 0,
      due: 0,
      courierChargedToMe: 0,
      attachment: undefined,

      // Coupon default values
      couponCode: "",
      couponAmount: 0,
      couponType: "amount",

      // Payments default values
      payments: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "products",
  });

  const watchProducts = watch("products");
  const watchDiscountAmount = watch("discountAmount");
  const watchDiscountType = watch("discountType");
  const watchShipping = watch("shipping");
  const watchAdvancePayment = watch("advancePayment");
  const watchCourierChargedToMe = watch("courierChargedToMe");
  const watchCouponAmount = watch("couponAmount");
  const watchCouponType = watch("couponType");

  // Helper function to trigger recalculation - matching PurchaseForm pattern
  const calculateTotals = useCallback(() => {
    try {
      const products = getValues("products") || [];

      // Calculate subtotal from all products
      const subtotal = products.reduce(
        (sum: number, product: any, index: number) => {
          if (!product.unitPrice || !product.quantity) {
            setValue(`products.${index}.subtotal`, 0);
            return sum;
          }

          let productTotal = product.unitPrice * product.quantity;

          // Apply product-level discount
          if (product.discount && product.discount > 0) {
            if (product.discountType === "percentage") {
              productTotal =
                productTotal - (productTotal * product.discount) / 100;
            } else {
              productTotal = productTotal - product.discount;
            }
          }

          const finalProductTotal = Math.max(0, productTotal);
          setValue(`products.${index}.subtotal`, finalProductTotal, {
            shouldValidate: true,
          });

          return sum + finalProductTotal;
        },
        0
      );

      setValue("subtotal", subtotal, { shouldValidate: true });

      // Calculate order-level discount (but not coupon yet)
      let afterOrderDiscount = subtotal;
      const discountAmount = getValues("discountAmount") || 0;
      const discountType = getValues("discountType");

      if (discountAmount > 0) {
        if (discountType === "percentage") {
          afterOrderDiscount = subtotal - (subtotal * discountAmount) / 100;
        } else {
          afterOrderDiscount = subtotal - discountAmount;
        }
      }

      // Calculate grand total WITHOUT coupon (API requirement)
      const shipping = getValues("shipping") || 0;
      const courierChargedToMe = getValues("courierChargedToMe") || 0;
      const grandTotal =
        Math.max(0, afterOrderDiscount) + shipping + courierChargedToMe;
      setValue("grandTotal", grandTotal, { shouldValidate: true });

      // Now apply coupon discount for afterDiscount (display only)
      let afterDiscount = afterOrderDiscount;
      const couponAmount = getValues("couponAmount") || 0;
      const couponType = getValues("couponType");

      if (couponAmount > 0) {
        if (couponType === "percentage") {
          afterDiscount = afterDiscount - (afterDiscount * couponAmount) / 100;
        } else {
          afterDiscount = afterDiscount - couponAmount;
        }
      }

      setValue("afterDiscount", Math.max(0, afterDiscount), {
        shouldValidate: true,
      });

      // Calculate due amount based on grand total (without coupon)
      const advancePayment = getValues("advancePayment") || 0;
      const due = grandTotal - advancePayment;
      setValue("due", Math.max(0, due), { shouldValidate: true });
    } catch (error) {
      console.error("Error calculating totals:", error);
      toast.error("Error updating totals. Please try again.");
    }
  }, [setValue, getValues]);

  // Calculate totals - matching PurchaseForm pattern
  useEffect(() => {
    calculateTotals();
  }, [calculateTotals]);

  // Auto-recalculate when watched values change - matching PurchaseForm pattern
  useEffect(() => {
    const timer = setTimeout(() => {
      calculateTotals();
    }, 300); // 300ms debounce

    return () => clearTimeout(timer);
  }, [
    watchProducts,
    watchDiscountAmount,
    watchDiscountType,
    watchShipping,
    watchAdvancePayment,
    watchCourierChargedToMe,
    watchCouponAmount,
    watchCouponType,
    calculateTotals,
  ]);

  const onSubmit: SubmitHandler<OrderFormData> = async (values) => {
    setIsSubmitting(true);
    try {
      // Validate required fields before submission
      if (!values.mobile || values.mobile.length < 11) {
        throw new Error("Mobile number must be at least 11 digits");
      }

      if (!values.name || values.name.trim().length === 0) {
        throw new Error("Customer name is required");
      }

      if (!values.address || values.address.trim().length === 0) {
        throw new Error("Customer address is required");
      }

      if (!values.orderStatus || values.orderStatus.trim().length === 0) {
        throw new Error("Order status is required");
      }

      if (!values.products || values.products.length === 0) {
        throw new Error("At least one product is required");
      }

      // Validate each product
      for (let i = 0; i < values.products.length; i++) {
        const product = values.products[i];
        if (!product.variantId) {
          throw new Error(`Product ${i + 1}: Variant is required`);
        }
        if (!product.quantity || product.quantity <= 0) {
          throw new Error(`Product ${i + 1}: Quantity must be greater than 0`);
        }
        if (!product.unitPrice || product.unitPrice <= 0) {
          throw new Error(
            `Product ${i + 1}: Unit price must be greater than 0`
          );
        }
      }

      // Prepare data for API
      const formData = new FormData();

      // Add basic fields
      formData.append("mobile", values.mobile);
      formData.append("alternativeNumber", values.alternativeNumber || "");
      formData.append("name", values.name);
      formData.append("email", values.email || "");
      formData.append("address", values.address);
      formData.append("district", values.district || "");
      formData.append("thana", values.thana || "");
      formData.append("orderSource", values.orderSource || "");
      formData.append("orderTag", values.orderTag || "");
      formData.append("customerTag", values.customerTag || "");

      // Add products as JSON string
      formData.append(
        "products",
        JSON.stringify(
          values.products.map((product) => ({
            productId: product.productId,
            variantId: product.variantId,
            name: product.name,
            sku: product.sku,
            quantity: product.quantity,
            unitPrice: product.unitPrice,
            discount: product.discount || 0,
            discountType: product.discountType || "amount",
            subtotal: product.subtotal || 0,
          }))
        )
      );

      // Add order details
      formData.append("orderStatus", values.orderStatus);
      formData.append("orderNote", values.orderNote || "");
      formData.append("staffNote", values.staffNote || "");
      formData.append("packingNote", values.packingNote || "");
      formData.append("courierNote", values.courierNote || "");
      formData.append("date", values.date);
      formData.append("referenceNo", values.referenceNo || "");

      // Add financial fields
      formData.append("subtotal", (values.subtotal || 0).toString());
      formData.append(
        "discountAmount",
        (values.discountAmount || 0).toString()
      );
      formData.append("discountType", values.discountType || "amount");
      formData.append("shipping", (values.shipping || 0).toString());
      formData.append("grandTotal", (values.grandTotal || 0).toString());
      formData.append(
        "advancePayment",
        (values.advancePayment || 0).toString()
      );
      formData.append(
        "courierChargedToMe",
        (values.courierChargedToMe || 0).toString()
      );

      // Add coupon fields
      formData.append("couponCode", values.couponCode || "");
      formData.append("couponAmount", (values.couponAmount || 0).toString());
      formData.append("couponType", values.couponType || "amount");

      // Add payments as JSON string
      formData.append(
        "payments",
        JSON.stringify(
          (values.payments || []).map((payment) => ({
            amount: payment.amount,
            payment_method: payment.payment_method,
            note: payment.note || "",
          }))
        )
      );

      // Add attachment file if present
      if (values.attachment && values.attachment instanceof File) {
        formData.append("attachment_file", values.attachment);
      }

      // Make API call
      const response = await fetch("/api/admin/order", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || result.error?.message || "Failed to create order"
        );
      }

      toast.success("Order created successfully!");
      console.log("Order created:", result);

      // Reset form after successful submission
      window.location.reload();
    } catch (error: any) {
      console.error("Error creating order:", error);

      // Handle different types of errors with appropriate user feedback
      const errorMessage = handleApiError(error);
      toast.error(errorMessage, {
        duration: 5000,
        position: "top-right",
      });

      // Log detailed error for debugging
      if (process.env.NODE_ENV === "development") {
        console.error("Detailed error:", {
          error,
          formValues: values,
          timestamp: new Date().toISOString(),
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-full">
      <div className="pb-6 relative">
        <div className="mb-0">
          <h1 className="text-2xl font-semibold">Create New Order</h1>
          <p className="text-muted-foreground">
            Fill in the customer information and product details to create a new
            order.
          </p>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-6 py-4 create-order-form"
        >
          {/* Customer Information Section */}
          <CustomerInformationCard
            register={register}
            setValue={setValue}
            watch={watch}
            errors={errors}
          />

          {/* Courier Success Rate Section */}
          <CourierSuccessRateCard mobileNumber={watch("mobile") || ""} />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Products Section */}
            <div className="lg:col-span-2 space-y-6">
              <ProductsTable
                register={register}
                setValue={setValue}
                watch={watch}
                getValues={getValues}
                errors={errors}
                fields={fields}
                append={append}
                remove={remove}
                calculateTotals={calculateTotals}
              />

              {/* Order Details Section */}
              <div className="bg-white p-4 rounded-lg shadow-sm border">
                <OrderDetailsCard
                  register={register}
                  setValue={setValue}
                  watch={watch}
                  errors={errors}
                />
              </div>

              {/* Order Payments Section — same permission as the Order
                  Payments section on the order details page */}
              <StrictUserPermissionsWrapper
                permission={PERMISSIONS.ORDER.ADD_PAYMENT}
              >
                <OrderPaymentsForm
                  register={register}
                  setValue={setValue}
                  watch={watch}
                  errors={errors}
                  payments={watch("payments") || []}
                  onPaymentsChange={(payments) => {
                    setValue("payments", payments);
                    calculateTotals();
                  }}
                  grandTotal={watch("grandTotal") || 0}
                />
              </StrictUserPermissionsWrapper>
            </div>

            {/* Summary Section */}
            <OrderSummaryCard
              register={register}
              setValue={setValue}
              watch={watch}
              errors={errors}
              calculateTotals={calculateTotals}
              fieldsLength={fields.length}
            />
          </div>

          {/* Submit Button */}
          <div className="flex flex-col items-center space-y-6 pb-8">
            <Button
              type="submit"
              size="lg"
              className="px-12 py-4 text-lg bg-gradient-to-r from-gray-600 to-slate-600 text-white font-semibold hover:from-gray-700 hover:to-slate-700 transition-all duration-300  hover:shadow-xl"
              disabled={
                fields.length === 0 ||
                isSubmitting ||
                !watch("mobile") ||
                !watch("name") ||
                !watch("address") ||
                !watch("orderStatus")
              }
            >
              {isSubmitting ? <>📋 Creating Order...</> : <>📋 Create Order</>}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
