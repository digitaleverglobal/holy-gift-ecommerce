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
      area_village: "",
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

      // Calculate order-level discount
      let afterDiscount = subtotal;
      const discountAmount = getValues("discountAmount") || 0;
      const discountType = getValues("discountType");

      if (discountAmount > 0) {
        if (discountType === "percentage") {
          afterDiscount = subtotal - (subtotal * discountAmount) / 100;
        } else {
          afterDiscount = subtotal - discountAmount;
        }
      }

      setValue("afterDiscount", Math.max(0, afterDiscount), {
        shouldValidate: true,
      });

      // Calculate grand total
      const shipping = getValues("shipping") || 0;
      const courierChargedToMe = getValues("courierChargedToMe") || 0;
      const grandTotal =
        Math.max(0, afterDiscount) + shipping + courierChargedToMe;
      setValue("grandTotal", grandTotal, { shouldValidate: true });

      // Calculate due amount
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
    calculateTotals,
  ]);

  const onSubmit: SubmitHandler<OrderFormData> = async (values) => {
    setIsSubmitting(true);
    try {
      console.log("Order Form Submission:", values);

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
      const orderData = {
        mobile: values.mobile,
        alternativeNumber: values.alternativeNumber,
        name: values.name,
        email: values.email,
        address: values.address,
        district: values.district,
        thana: values.thana,
        area_village: values.area_village,
        orderSource: values.orderSource,
        orderTag: values.orderTag,
        customerTag: values.customerTag,
        products: values.products.map((product) => ({
          productId: product.productId,
          variantId: product.variantId,
          name: product.name,
          sku: product.sku,
          quantity: product.quantity,
          unitPrice: product.unitPrice,
          discount: product.discount || 0,
          discountType: product.discountType || "amount",
          subtotal: product.subtotal || 0,
        })),
        orderStatus: values.orderStatus,
        orderNote: values.orderNote,
        staffNote: values.staffNote,
        packingNote: values.packingNote,
        date: values.date,
        referenceNo: values.referenceNo,
        subtotal: values.subtotal || 0,
        discountAmount: values.discountAmount || 0,
        discountType: values.discountType || "amount",
        shipping: values.shipping || 0,
        grandTotal: values.grandTotal || 0,
        advancePayment: values.advancePayment || 0,
        courierChargedToMe: values.courierChargedToMe || 0,

        // Coupon fields
        couponCode: values.couponCode,
        couponAmount: values.couponAmount || 0,
        couponType: values.couponType || "amount",

        // Payments - transform to API format (remove id and date fields)
        payments: (values.payments || []).map((payment) => ({
          amount: payment.amount,
          payment_method: payment.payment_method,
          note: payment.note || "",
        })),
      };

      // Make API call
      const response = await fetch("/api/admin/order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(orderData),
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
    <div className="bg-gradient-to-br from-background via-muted/20 to-primary/5 min-h-full">
      <div className="py-6 relative">
        <div className="mb-6">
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
              <Card>
                <CardContent className="pt-6">
                  <OrderDetailsCard
                    register={register}
                    setValue={setValue}
                    watch={watch}
                    errors={errors}
                  />
                </CardContent>
              </Card>

              {/* Order Payments Section */}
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
            </div>

            {/* Summary Section */}
            <OrderSummaryCard
              register={register}
              setValue={setValue}
              watch={watch}
              errors={errors}
              calculateTotals={calculateTotals}
            />
          </div>

          {/* Submit Button */}
          <div className="flex flex-col items-center space-y-6 pb-8">
            <Button
              type="submit"
              size="lg"
              className="gradient-primary text-primary-foreground px-12 py-4 text-lg font-medium hover:opacity-90 hover:scale-105 transition-all duration-300 shadow-elevated"
              disabled={
                fields.length === 0 ||
                isSubmitting ||
                !watch("mobile") ||
                !watch("name") ||
                !watch("address") ||
                !watch("orderStatus")
              }
            >
              {isSubmitting ? (
                <>
                  <ShoppingCart className="h-5 w-5 mr-2 animate-spin" />
                  Creating Order...
                </>
              ) : (
                <>
                  <ShoppingCart className="h-5 w-5 mr-2" />
                  Create Order
                </>
              )}
            </Button>

            <div className="text-center space-y-2">
              <p className="text-sm text-muted-foreground bg-muted/30 px-4 py-2 rounded-lg border border-border/50">
                <strong>Required Fields:</strong> Fields marked with * are
                mandatory to complete the order.
              </p>

              {(fields.length === 0 ||
                !watch("mobile") ||
                !watch("name") ||
                !watch("address") ||
                !watch("orderStatus")) && (
                <p className="text-sm text-amber-600 bg-amber-50 px-4 py-2 rounded-lg border border-amber-200">
                  <strong>Incomplete Form:</strong> Please fill all required
                  fields and add at least one product.
                </p>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
