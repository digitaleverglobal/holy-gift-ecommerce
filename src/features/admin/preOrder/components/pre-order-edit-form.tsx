"use client";

import React, { useState, useCallback } from "react";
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
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  Save,
  ArrowLeft,
  Loader2,
  User,
  Package,
  Calendar,
  FileText,
} from "lucide-react";
import { updatePreOrder } from "../lib/api/preOrderClient";
import { preOrderEditValidationSchema } from "../validation/preOrderValidation";

// Bangladesh districts - same as create form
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
  const router = useRouter();
  const { preOrder, items } = preOrderData;

  const form = useForm({
    resolver: zodResolver(preOrderEditValidationSchema),
    defaultValues: {
      customer: {
        name: preOrder.customer?.name || "",
        phone: preOrder.customer?.phone?.replace("+88", "") || "",
        alternative_phone:
          preOrder.customer?.alternative_phone?.replace("+88", "") || "",
        address: preOrder.customer?.address || "",
        district: preOrder.customer?.district || "",
      },
      followup_date: preOrder.followup_date
        ? format(new Date(preOrder.followup_date), "yyyy-MM-dd")
        : "",
      followup_notes: preOrder.followup_notes || "",
      followup_status: preOrder.followup_status || "pending",
      is_star_lead: preOrder.is_star_lead || false,
      order_source: preOrder.order_source?._id || "",
      order_tag: preOrder.order_tag?._id || "",
      assigned_to: preOrder.assigned_to?._id || "",
      paid_amount: preOrder.paid_amount || 0,
      payment_note: preOrder.payment_note || "",
    },
    mode: "onChange" as const,
  });

  const onSubmit = async (data: any) => {
    setIsSubmitting(true);
    try {
      // Prepare update data - only include fields that can be updated
      const updateData = {
        followup_date: data.followup_date || undefined,
        followup_notes: data.followup_notes || undefined,
        followup_status: data.followup_status,
        is_star_lead: data.is_star_lead,
        assigned_to: data.assigned_to || undefined,
        order_source: data.order_source || undefined,
        order_tag: data.order_tag || undefined,
        paid_amount: data.paid_amount,
        payment_note: data.payment_note || undefined,
      };

      // Remove undefined values
      Object.keys(updateData).forEach((key) => {
        if ((updateData as Record<string, any>)[key] === undefined) {
          delete (updateData as Record<string, any>)[key];
        }
      });

      const response = await updatePreOrder(preOrder._id, updateData);

      if (response.success) {
        toast.success("Pre-order updated successfully");
        router.push("/admin/pre-orders");
      } else {
        toast.error("Failed to update pre-order");
      }
    } catch (error: any) {
      console.error("Error updating pre-order:", error);
      toast.error(error.message || "Failed to update pre-order");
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 rounded">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.back()}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            <div>
              <h1 className="text-2xl font-semibold">Edit Pre-Order</h1>
              <p className="text-muted-foreground">
                Update pre-order #{preOrder.invoice_id}
              </p>
            </div>
          </div>
          <Badge variant="outline" className="text-sm">
            {preOrder.followup_status?.charAt(0).toUpperCase() +
              preOrder.followup_status?.slice(1)}
          </Badge>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Customer Information - Read Only Display */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5 text-blue-600" />
                  Customer Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Customer Name</Label>
                    <div className="p-3 bg-gray-50 rounded-md">
                      {preOrder.customer?.name}
                    </div>
                  </div>
                  <div>
                    <Label>Phone Number</Label>
                    <div className="p-3 bg-gray-50 rounded-md">
                      {preOrder.customer?.phone}
                    </div>
                  </div>
                  <div>
                    <Label>Alternative Phone</Label>
                    <div className="p-3 bg-gray-50 rounded-md">
                      {preOrder.customer?.alternative_phone || "N/A"}
                    </div>
                  </div>
                  <div>
                    <Label>District</Label>
                    <div className="p-3 bg-gray-50 rounded-md">
                      {preOrder.customer?.district}
                    </div>
                  </div>
                </div>
                <div>
                  <Label>Address</Label>
                  <div className="p-3 bg-gray-50 rounded-md">
                    {preOrder.customer?.address}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Order Items - Read Only Display */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-5 w-5 text-green-600" />
                  Order Items
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {items.map((item, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                    >
                      <div className="flex items-center gap-4">
                        {item.product_variant_id?.image_url && (
                          <img
                            src={item.product_variant_id.image_url}
                            alt={item.product_variant_id?.product_id?.title}
                            className="w-16 h-16 object-cover rounded-md"
                          />
                        )}
                        <div>
                          <h4 className="font-medium">
                            {item.product_variant_id?.product_id?.title}
                          </h4>
                          <p className="text-sm text-gray-600">
                            SKU: {item.product_variant_id?.SKU}
                          </p>
                          <p className="text-sm text-gray-600">
                            Quantity: {item.quantity}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium">
                          {formatCurrency(item.unit_price)}
                        </div>
                        <div className="text-sm text-gray-600">
                          Total: {formatCurrency(item.subtotal)}
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Order Summary */}
                  <div className="border-t pt-4 space-y-2">
                    <div className="flex justify-between text-lg font-semibold">
                      <span>Grand Total:</span>
                      <span>{formatCurrency(preOrder.grand_total)}</span>
                    </div>
                    <div className="flex justify-between text-sm text-gray-600">
                      <span>Paid Amount:</span>
                      <span>{formatCurrency(preOrder.paid_amount)}</span>
                    </div>
                    <div className="flex justify-between text-sm text-gray-600">
                      <span>Due Amount:</span>
                      <span>{formatCurrency(preOrder.due_amount)}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Editable Pre-order Details */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-purple-600" />
                  Pre-order Management
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="followup_status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Followup Status</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="pending">🟡 Pending</SelectItem>
                            <SelectItem value="contacted">
                              🔵 Contacted
                            </SelectItem>
                            <SelectItem value="closed">🟢 Closed</SelectItem>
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
                        <FormLabel>Assigned To</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select employee" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="">Unassigned</SelectItem>
                            {admins.map((admin) => (
                              <SelectItem key={admin._id} value={admin._id}>
                                {admin.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="followup_date"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Followup Date</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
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
                        <FormLabel>Order Source</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select source" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="">No source</SelectItem>
                            {orderSources.map((source) => (
                              <SelectItem key={source._id} value={source._id}>
                                {source.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="order_tag"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Order Tag</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select tag" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="">No tag</SelectItem>
                            {orderTags.map((tag) => (
                              <SelectItem key={tag._id} value={tag._id}>
                                {tag.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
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
                        <FormLabel>Paid Amount</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            {...field}
                            onChange={(e) =>
                              field.onChange(parseFloat(e.target.value) || 0)
                            }
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="is_star_lead"
                    render={({ field }) => (
                      <FormItem className="flex items-center space-x-2 space-y-0 pt-2">
                        <FormControl>
                          <input
                            type="checkbox"
                            checked={field.value}
                            onChange={field.onChange}
                            className="h-4 w-4 rounded border"
                          />
                        </FormControl>
                        <FormLabel className="text-sm font-medium">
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
                      <FormLabel>Followup Notes</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Add followup notes..."
                          className="resize-none"
                          rows={3}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="payment_note"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Payment Note</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Add payment note..."
                          className="resize-none"
                          rows={2}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Submit Button */}
            <div className="flex items-center justify-end gap-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.back()}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="min-w-[120px]"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Updating...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Update Pre-order
                  </>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}
