"use client";

import React, { useEffect, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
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
  }, [gateway]);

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
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Edit Payment Gateway</CardTitle>
        <CardDescription>
          Update your payment gateway settings. Choose between SSLCommerz and
          bKash.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Title Field */}
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter gateway title" {...field} />
                  </FormControl>
                  <FormDescription>
                    A descriptive name for this gateway configuration
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Description Field */}
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Enter gateway description"
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Brief description of this gateway configuration
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Status Field */}
            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Whether this gateway is currently active
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Type Field */}
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Gateway Type</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select gateway type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="sslcommerz">SSLCommerz</SelectItem>
                      <SelectItem value="bkash">bKash</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Choose your payment gateway provider
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Conditional Fields for SSLCommerz */}
            {watchedType === "sslcommerz" && (
              <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
                <h3 className="text-lg font-medium">
                  SSLCommerz Configuration
                </h3>

                <FormField
                  control={form.control}
                  name="storeId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Store ID</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Enter SSLCommerz Store ID"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        Your SSLCommerz store identifier
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="storePassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Store Password</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          placeholder="Enter SSLCommerz Store Password"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        Your SSLCommerz store password
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}

            {/* Conditional Fields for bKash */}
            {watchedType === "bkash" && (
              <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
                <h3 className="text-lg font-medium">bKash Configuration</h3>

                <FormField
                  control={form.control}
                  name="appKey"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>App Key</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter bKash App Key" {...field} />
                      </FormControl>
                      <FormDescription>
                        Your bKash application key
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="appSecret"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>App Secret</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          placeholder="Enter bKash App Secret"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        Your bKash application secret
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Username</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter bKash Username" {...field} />
                      </FormControl>
                      <FormDescription>
                        Your bKash account username
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          placeholder="Enter bKash Password"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        Your bKash account password
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}

            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? "Saving..." : "Update Gateway"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
};

export default EditGatewayForm;
