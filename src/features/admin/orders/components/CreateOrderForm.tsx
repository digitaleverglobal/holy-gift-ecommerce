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
      orderSource: "",
      orderTag: "",
      customerTag: "",
      totalOrders: 0,
      completedOrders: 0,
      products: [],
      orderStatus: "",
      orderNote: "",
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
      courierChargedToMe: false,
      attachment: undefined,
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
      const grandTotal = Math.max(0, afterDiscount) + shipping;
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
    calculateTotals,
  ]);

  const onSubmit: SubmitHandler<OrderFormData> = async (values) => {
    setIsSubmitting(true);
    try {
      console.log("Order Form Submission:", values);

      // Transform data to match your API structure
      const orderData = {
        ...values,
        // Add any additional transformations here
      };

      // Here you would typically make an API call
      // await createOrder(orderData);

      toast.success("Order created successfully!");

      // Optionally redirect or reset form
      // router.push('/admin/orders');
    } catch (error) {
      console.error("Error creating order:", error);
      toast.error("Failed to create order. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-gradient-to-br from-background via-muted/20 to-primary/5">
      <div className="container mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Create New Order</h1>
          <p className="text-muted-foreground">
            Fill in the customer information and product details to create a new
            order.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 py-4">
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
              disabled={fields.length === 0 || isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <ShoppingCart className="h-5 w-5 mr-2" />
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
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
