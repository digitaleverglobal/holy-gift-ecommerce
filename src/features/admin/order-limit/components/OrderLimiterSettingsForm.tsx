"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import {
  Loader2,
  Settings,
  Clock,
  Shield,
  Users,
  MessageCircle,
  Check,
} from "lucide-react";
import { OrderLimiterService } from "../services/orderLimiterService";
import {
  orderLimiterSettingsSchemaWithCustomValidation,
  OrderLimiterSettingsFormData,
} from "../validation/orderLimiterValidation";
import { OrderLimiterServerResponse } from "../lib/orderLimiterApiServer";

interface OrderLimiterSettingsFormProps {
  initialData?: OrderLimiterServerResponse | null;
}

export function OrderLimiterSettingsForm({
  initialData,
}: OrderLimiterSettingsFormProps) {
  const [isSaving, setIsSaving] = useState(false);

  const form = useForm<OrderLimiterSettingsFormData>({
    resolver: zodResolver(orderLimiterSettingsSchemaWithCustomValidation),
    defaultValues: initialData?.data || {
      enable_order_limiter: false,
      time_limit_minutes: 60,
      maximum_orders: 1,
      check_by_device_id: true,
      check_by_ip_address: false,
      check_by_phone_number: false,
      enable_success_rate_blocking: false,
      minimum_success_rate: 50,
      success_rate_failure_message:
        "Your order cannot be processed due to security concerns. Please contact customer support.",
      custom_message:
        "You are allowed to place maximum {max_orders} order(s) within {block_time} hours. Please try again later.",
    },
  });

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = form;

  // Watch form values for conditional rendering
  const enableOrderLimiter = watch("enable_order_limiter");
  const enableSuccessRateBlocking = watch("enable_success_rate_blocking");

  const onSubmit = async (data: OrderLimiterSettingsFormData) => {
    try {
      setIsSaving(true);

      // Validate settings before submission
      const validationErrors = OrderLimiterService.validateSettings(data);
      if (validationErrors.length > 0) {
        toast.error(validationErrors.join(", "));
        return;
      }

      const response = await OrderLimiterService.updateSettings(data);

      if (response.success) {
        toast.success("Order limiter settings updated successfully");
      } else {
        throw new Error(response.message || "Failed to update settings");
      }
    } catch (error) {
      console.error("Error saving settings:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to save settings",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Order Limiter Settings
        </h1>
        <p className="text-muted-foreground">
          Manage order limiting settings for enhanced security
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Main Settings */}
          <Card className="">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Main Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium">
                  Enable Order Limiter
                </Label>
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={enableOrderLimiter}
                    onCheckedChange={(checked) =>
                      setValue("enable_order_limiter", checked)
                    }
                  />
                  <span className="text-sm text-muted-foreground">
                    Master switch to enable/disable order limiting functionality
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Time Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Time Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label
                  htmlFor="time_limit_minutes"
                  className="text-sm font-medium"
                >
                  Time Limit (minutes)
                </Label>
                <Input
                  id="time_limit_minutes"
                  type="number"
                  placeholder="60"
                  {...register("time_limit_minutes", { valueAsNumber: true })}
                  className="w-full"
                  disabled={!enableOrderLimiter}
                />
                <p className="text-xs text-muted-foreground">
                  The time period during which orders are limited
                </p>
                {errors.time_limit_minutes && (
                  <p className="text-xs text-destructive">
                    {errors.time_limit_minutes.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="maximum_orders" className="text-sm font-medium">
                  Maximum Orders
                </Label>
                <Input
                  id="maximum_orders"
                  type="number"
                  placeholder="1"
                  {...register("maximum_orders", { valueAsNumber: true })}
                  className="w-full"
                  disabled={!enableOrderLimiter}
                />
                <p className="text-xs text-muted-foreground">
                  Maximum number of orders allowed within the time limit
                </p>
                {errors.maximum_orders && (
                  <p className="text-xs text-destructive">
                    {errors.maximum_orders.message}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Check Methods */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Check Methods
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="check_by_device_id"
                    checked={watch("check_by_device_id")}
                    onCheckedChange={(checked) =>
                      setValue("check_by_device_id", !!checked)
                    }
                    disabled={!enableOrderLimiter}
                  />
                  <div className="grid gap-1.5 leading-none">
                    <Label
                      htmlFor="check_by_device_id"
                      className="text-sm font-medium cursor-pointer"
                    >
                      Device ID
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Limit orders based on device identification
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="check_by_ip_address"
                    checked={watch("check_by_ip_address")}
                    onCheckedChange={(checked) =>
                      setValue("check_by_ip_address", !!checked)
                    }
                    disabled={!enableOrderLimiter}
                  />
                  <div className="grid gap-1.5 leading-none">
                    <Label
                      htmlFor="check_by_ip_address"
                      className="text-sm font-medium cursor-pointer"
                    >
                      IP Address
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Limit orders based on customer IP address
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="check_by_phone_number"
                    checked={watch("check_by_phone_number")}
                    onCheckedChange={(checked) =>
                      setValue("check_by_phone_number", !!checked)
                    }
                    disabled={!enableOrderLimiter}
                  />
                  <div className="grid gap-1.5 leading-none">
                    <Label
                      htmlFor="check_by_phone_number"
                      className="text-sm font-medium cursor-pointer"
                    >
                      Phone Number
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Limit orders based on customer phone number
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Fraud Protection */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Fraud Protection
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium">
                  Enable Success Rate Blocking
                </Label>
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={enableSuccessRateBlocking}
                    onCheckedChange={(checked) =>
                      setValue("enable_success_rate_blocking", checked)
                    }
                    disabled={!enableOrderLimiter}
                  />
                  <span className="text-sm text-muted-foreground">
                    Enable blocking orders based on customer success rate
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="minimum_success_rate"
                  className="text-sm font-medium"
                >
                  Minimum Success Rate (%)
                </Label>
                <Input
                  id="minimum_success_rate"
                  type="number"
                  placeholder="50"
                  {...register("minimum_success_rate", { valueAsNumber: true })}
                  className="w-full"
                  disabled={!enableOrderLimiter || !enableSuccessRateBlocking}
                />
                <p className="text-xs text-muted-foreground">
                  Orders from customers with success rate below this percentage
                  will be blocked during checkout
                </p>
                {errors.minimum_success_rate && (
                  <p className="text-xs text-destructive">
                    {errors.minimum_success_rate.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="success_rate_failure_message"
                  className="text-sm font-medium"
                >
                  Success Rate Failure Message
                </Label>
                <Textarea
                  id="success_rate_failure_message"
                  placeholder="Your order cannot be processed due to security concerns. Please contact customer support."
                  {...register("success_rate_failure_message")}
                  className="min-h-[80px] resize-none"
                  disabled={!enableOrderLimiter || !enableSuccessRateBlocking}
                />
                <p className="text-xs text-muted-foreground">
                  Message shown to customers when their order is blocked due to
                  low success rate
                </p>
                {errors.success_rate_failure_message && (
                  <p className="text-xs text-destructive">
                    {errors.success_rate_failure_message.message}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Order Notice Message - Full Width */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageCircle className="h-5 w-5" />
              Order Notice Message
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="custom_message" className="text-sm font-medium">
                Custom Message
              </Label>
              <Textarea
                id="custom_message"
                placeholder="You are allowed to place maximum {max_orders} order(s) within {block_time} hours. Please try again later."
                {...register("custom_message")}
                className="min-h-[100px] resize-none"
                disabled={!enableOrderLimiter}
              />
              <div className="text-xs text-muted-foreground space-y-1">
                <p>Available placeholders:</p>
                <div className="flex flex-wrap gap-4">
                  <code className="bg-muted px-2 py-1 rounded text-xs">
                    {"{max_orders}"} - Shows maximum allowed orders
                  </code>
                  <code className="bg-muted px-2 py-1 rounded text-xs">
                    {"{block_time}"} - Shows block time in hours
                  </code>
                </div>
              </div>
              {errors.custom_message && (
                <p className="text-xs text-destructive">
                  {errors.custom_message.message}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="flex justify-start">
          <Button type="submit" className="px-8" disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Check className="mr-2 h-4 w-4" />
                Save Settings
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
