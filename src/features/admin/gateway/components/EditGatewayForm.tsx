"use client";

import React, { useEffect, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  PaymentGatewayInput,
  UpdateGatewaySchema,
} from "../validation/paymentGatewayZodSchema";
import { IPaymentGateway } from "../types/gatewayTypes";
import api from "@/lib/api";
import { CreditCard } from "lucide-react";
import z from "zod";

interface EditGatewayFormProps {
  gateway: IPaymentGateway;
  onSuccess?: () => void;
}

const EditGatewayForm = ({ gateway, onSuccess }: EditGatewayFormProps) => {
  const [isPending, startTransition] = useTransition();

  const form = useForm<z.infer<typeof UpdateGatewaySchema>>({
    resolver: zodResolver(UpdateGatewaySchema),
    defaultValues: {
      title: gateway.title ? String(gateway.title) : "",
      description: gateway.description ? String(gateway.description) : "",
      status: gateway.status
        ? (String(gateway.status) as "active" | "inactive")
        : "active",
      type: gateway.type
        ? (String(gateway.type) as "sslcommerz" | "bkash")
        : "sslcommerz",
      storeId: gateway.storeId ? String(gateway.storeId) : "",
      storePassword: gateway.storePassword ? String(gateway.storePassword) : "",
      appKey: gateway.appKey ? String(gateway.appKey) : "",
      appSecret: gateway.appSecret ? String(gateway.appSecret) : "",
      username: gateway.username ? String(gateway.username) : "",
      password: gateway.password ? String(gateway.password) : "",
    },
  });

  useEffect(() => {
    form.reset({
      title: gateway.title ? String(gateway.title) : "",
      description: gateway.description ? String(gateway.description) : "",
      status: gateway.status
        ? (String(gateway.status) as "active" | "inactive")
        : "active",
      type: gateway.type
        ? (String(gateway.type) as "sslcommerz" | "bkash")
        : "sslcommerz",
      storeId: gateway.storeId ? String(gateway.storeId) : "",
      storePassword: gateway.storePassword ? String(gateway.storePassword) : "",
      appKey: gateway.appKey ? String(gateway.appKey) : "",
      appSecret: gateway.appSecret ? String(gateway.appSecret) : "",
      username: gateway.username ? String(gateway.username) : "",
      password: gateway.password ? String(gateway.password) : "",
    });
  }, [gateway, form]);

  const watchedType = form.watch("type");

  const onSubmit = async (data: z.infer<typeof UpdateGatewaySchema>) => {
    startTransition(async () => {
      try {
        const res = await api.put(`/gateway/${gateway._id}`, data);
        if (res.data?.success) {
          toast.success(res.data.message || "Gateway updated successfully");
          if (onSuccess) onSuccess();
        } else {
          toast.error(res.data?.error?.message || "Failed to update gateway");
        }
      } catch (error: any) {
        if (error.response?.data?.error?.message) {
          toast.error(error.response.data.error.message);
        } else {
          toast.error("Network error. Please try again.");
        }
      }
    });
  };

  return (
    <div className="container mx-auto  ">
      <Card className="w-full border border-gray-200 rounded-lg shadow-none gap-0">
        <CardHeader className="border-b border-gray-200 ">
          <div className="flex items-center space-x-3">
            <CreditCard className="h-5 w-5 text-primary" />
            <CardTitle className="text-xl font-semibold text-gray-800">
              Edit Payment Gateway
            </CardTitle>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Configure your payment gateway settings for SSLCommerz or bKash.
          </p>
        </CardHeader>
        <CardContent className="p-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              {/* Title Field */}
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-gray-700">
                      Title
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter gateway title"
                        className="w-full rounded-md border border-gray-300 focus:ring-1 focus:ring-primary focus:border-primary transition-colors"
                        {...field}
                      />
                    </FormControl>
                    <p className="text-xs text-gray-500 mt-1">
                      A descriptive name for this gateway configuration
                    </p>
                    <FormMessage className="text-xs text-red-600" />
                  </FormItem>
                )}
              />

              {/* Description Field */}
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-gray-700">
                      Description
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Enter gateway description"
                        className="w-full rounded-md border border-gray-300 focus:ring-1 focus:ring-primary focus:border-primary transition-colors resize-none"
                        rows={4}
                        {...field}
                      />
                    </FormControl>
                    <p className="text-xs text-gray-500 mt-1">
                      Brief description of this gateway configuration
                    </p>
                    <FormMessage className="text-xs text-red-600" />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Status Field */}
                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700">
                        Status
                      </FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full rounded-md border border-gray-300 focus:ring-1 focus:ring-primary focus:border-primary transition-colors">
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="inactive">Inactive</SelectItem>
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-gray-500 mt-1">
                        Whether this gateway is currently active
                      </p>
                      <FormMessage className="text-xs text-red-600" />
                    </FormItem>
                  )}
                />

                {/* Type Field */}
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700">
                        Gateway Type
                      </FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full rounded-md border border-gray-300 focus:ring-1 focus:ring-primary focus:border-primary transition-colors">
                            <SelectValue placeholder="Select gateway type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="sslcommerz">SSLCommerz</SelectItem>
                          <SelectItem value="bkash">bKash</SelectItem>
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-gray-500 mt-1">
                        Choose your payment gateway provider
                      </p>
                      <FormMessage className="text-xs text-red-600" />
                    </FormItem>
                  )}
                />
              </div>

              {/* Conditional Fields for SSLCommerz */}
              {watchedType === "sslcommerz" && (
                <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
                  <h3 className="text-base font-medium text-gray-800">
                    SSLCommerz Configuration
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="storeId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium text-gray-700">
                            Store ID
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter SSLCommerz Store ID"
                              className="w-full rounded-md border border-gray-300 focus:ring-1 focus:ring-primary focus:border-primary transition-colors"
                              {...field}
                            />
                          </FormControl>
                          <p className="text-xs text-gray-500 mt-1">
                            Your SSLCommerz store identifier
                          </p>
                          <FormMessage className="text-xs text-red-600" />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="storePassword"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium text-gray-700">
                            Store Password
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="password"
                              placeholder="Enter SSLCommerz Store Password"
                              className="w-full rounded-md border border-gray-300 focus:ring-1 focus:ring-primary focus:border-primary transition-colors"
                              {...field}
                            />
                          </FormControl>
                          <p className="text-xs text-gray-500 mt-1">
                            Your SSLCommerz store password
                          </p>
                          <FormMessage className="text-xs text-red-600" />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              )}

              {/* Conditional Fields for bKash */}
              {watchedType === "bkash" && (
                <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
                  <h3 className="text-base font-medium text-gray-800">
                    bKash Configuration
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="appKey"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium text-gray-700">
                            App Key
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter bKash App Key"
                              className="w-full rounded-md border border-gray-300 focus:ring-1 focus:ring-primary focus:border-primary transition-colors"
                              {...field}
                            />
                          </FormControl>
                          <p className="text-xs text-gray-500 mt-1">
                            Your bKash application key
                          </p>
                          <FormMessage className="text-xs text-red-600" />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="appSecret"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium text-gray-700">
                            App Secret
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="password"
                              placeholder="Enter bKash App Secret"
                              className="w-full rounded-md border border-gray-300 focus:ring-1 focus:ring-primary focus:border-primary transition-colors"
                              {...field}
                            />
                          </FormControl>
                          <p className="text-xs text-gray-500 mt-1">
                            Your bKash application secret
                          </p>
                          <FormMessage className="text-xs text-red-600" />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium text-gray-700">
                            Username
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter bKash Username"
                              className="w-full rounded-md border border-gray-300 focus:ring-1 focus:ring-primary focus:border-primary transition-colors"
                              {...field}
                            />
                          </FormControl>
                          <p className="text-xs text-gray-500 mt-1">
                            Your bKash account username
                          </p>
                          <FormMessage className="text-xs text-red-600" />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium text-gray-700">
                            Password
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="password"
                              placeholder="Enter bKash Password"
                              className="w-full rounded-md border border-gray-300 focus:ring-1 focus:ring-primary focus:border-primary transition-colors"
                              {...field}
                            />
                          </FormControl>
                          <p className="text-xs text-gray-500 mt-1">
                            Your bKash account password
                          </p>
                          <FormMessage className="text-xs text-red-600" />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              )}

              <Button
                type="submit"
                className="w-fit bg-primary text-white font-medium rounded-md py-2 hover:bg-primary/90 transition-colors duration-200"
                disabled={isPending}
              >
                {isPending ? "Saving..." : "Update Gateway"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
};

export default EditGatewayForm;
