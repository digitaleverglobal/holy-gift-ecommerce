"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { updateSMSConfigSchema } from "../validations/smsConfig.validation";
import { SMSProvider } from "../types/smsConfig.types";
import { updateSMSConfig } from "../lib/api/smsConfigClient";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

type SMSConfigFormValues = z.infer<typeof updateSMSConfigSchema>;

interface SMSConfigFormProps {
  initialConfig: SMSConfigFormValues;
}

export default function SMSConfigForm({ initialConfig }: SMSConfigFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  // Initialize default values for all provider configs
  const getDefaultValues = (): SMSConfigFormValues => {
    const base = {
      provider: initialConfig.provider || SMSProvider.BULK_SMS_DHAKA,
      enabled: initialConfig.enabled ?? true,
      sendFollowupSMS: initialConfig.sendFollowupSMS ?? false,
      receive_sms_number: initialConfig.receive_sms_number || "",
      bulkSmsDhakaConfig: initialConfig.bulkSmsDhakaConfig || { apiKey: "" },
      bulkSmsBdConfig: initialConfig.bulkSmsBdConfig || {
        apiKey: "",
        senderId: "",
      },
      smsInBdConfig: initialConfig.smsInBdConfig || {
        apiKey: "",
        senderId: "8809617614969",
      },
      reveSmsConfig: initialConfig.reveSmsConfig || {
        apiKey: "",
        secretKey: "",
        clientId: "",
        senderId: "",
      },
      smsqConfig: initialConfig.smsqConfig || {
        apiKey: "",
        clientId: "",
        senderId: "",
      },
      customConfig: initialConfig.customConfig || {
        apiUrl: "",
        httpMethod: "GET" as const,
        parameters: "",
        headers: "",
      },
    };

    // Type assertion based on provider
    return base as SMSConfigFormValues;
  };

  const form = useForm<SMSConfigFormValues>({
    resolver: zodResolver(updateSMSConfigSchema) as any,
    defaultValues: getDefaultValues(),
  });

  const provider = form.watch("provider");

  // Reset form when provider changes to ensure all configs are preserved
  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      if (name === "provider") {
        // Don't reset, just ensure the current config has default values
        const currentValues = form.getValues();

        // Ensure all provider configs exist with defaults
        if (!currentValues.bulkSmsDhakaConfig) {
          form.setValue("bulkSmsDhakaConfig", { apiKey: "" });
        }
        if (!currentValues.bulkSmsBdConfig) {
          form.setValue("bulkSmsBdConfig", { apiKey: "", senderId: "" });
        }
        if (!currentValues.smsInBdConfig) {
          form.setValue("smsInBdConfig", {
            apiKey: "",
            senderId: "8809617614969",
          });
        }
        if (!currentValues.reveSmsConfig) {
          form.setValue("reveSmsConfig", {
            apiKey: "",
            secretKey: "",
            clientId: "",
            senderId: "",
          });
        }
        if (!currentValues.smsqConfig) {
          form.setValue("smsqConfig", {
            apiKey: "",
            clientId: "",
            senderId: "",
          });
        }
        if (!currentValues.customConfig) {
          form.setValue("customConfig", {
            apiUrl: "",
            httpMethod: "GET",
            parameters: "",
            headers: "",
          });
        }
      }
    });
    return () => subscription.unsubscribe();
  }, [form]);

  async function onSubmit(values: SMSConfigFormValues) {
    setIsSubmitting(true);
    try {
      await updateSMSConfig(values);
      router.refresh();
      toast.success("SMS configuration updated successfully!");
    } catch (error) {
      console.error("Failed to update SMS config:", error);
      toast.error("Failed to update SMS configuration.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const getProviderName = (provider: SMSProvider) => {
    const names = {
      BULK_SMS_DHAKA: "Bulk SMS Dhaka",
      BULK_SMS_BD: "Bulk SMS BD",
      SMS_IN_BD: "SMS in BD",
      REVE_SMS: "REVE SMS",
      SMSQ: "SMSQ",
      CUSTOM: "Custom",
    };
    return names[provider] || provider;
  };

  return (
    <div className="mx-auto p-6 bg-white rounded-2xl">
      <h2 className="text-lg font-semibold mb-4">
        SMS Configuration
        <Badge className="ml-2 bg-emerald-500 text-white" variant="outline">
          ({getProviderName(provider)})
        </Badge>
      </h2>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Provider Select */}
          <FormField
            control={form.control}
            name="provider"
            render={({ field }) => (
              <FormItem>
                <FormLabel>SMS Provider</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select provider" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={SMSProvider.BULK_SMS_DHAKA}>
                      Bulk SMS Dhaka
                    </SelectItem>
                    <SelectItem value={SMSProvider.BULK_SMS_BD}>
                      Bulk SMS BD
                    </SelectItem>
                    <SelectItem value={SMSProvider.SMS_IN_BD}>
                      SMS in BD
                    </SelectItem>
                    <SelectItem value={SMSProvider.REVE_SMS}>
                      REVE SMS
                    </SelectItem>
                    <SelectItem value={SMSProvider.SMSQ}>SMSQ</SelectItem>
                    <SelectItem value={SMSProvider.CUSTOM}>Custom</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Receive SMS Number - Required for all providers */}
          <FormField
            control={form.control}
            name="receive_sms_number"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Receive SMS Number *</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Enter phone number to receive SMS notifications (e.g., 01700000000)"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Provider-specific fields - BULK SMS DHAKA */}
          {provider === SMSProvider.BULK_SMS_DHAKA && (
            <div className="space-y-4 border-l-4 border-emerald-500 pl-4">
              <h3 className="font-medium text-sm text-gray-700">
                Bulk SMS Dhaka Credentials
              </h3>
              <FormField
                control={form.control}
                name="bulkSmsDhakaConfig.apiKey"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>API Key</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter Bulk SMS Dhaka API Key"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          )}

          {/* Provider-specific fields - BULK SMS BD */}
          {provider === SMSProvider.BULK_SMS_BD && (
            <div className="space-y-4 border-l-4 border-blue-500 pl-4">
              <h3 className="font-medium text-sm text-gray-700">
                Bulk SMS BD Credentials
              </h3>
              <FormField
                control={form.control}
                name="bulkSmsBdConfig.apiKey"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>API Key</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter Bulk SMS BD API Key"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="bulkSmsBdConfig.senderId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sender ID</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter Bulk SMS BD Sender ID"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          )}

          {/* Provider-specific fields - SMS IN BD */}
          {provider === SMSProvider.SMS_IN_BD && (
            <div className="space-y-4 border-l-4 border-purple-500 pl-4">
              <h3 className="font-medium text-sm text-gray-700">
                SMS in BD Credentials
              </h3>
              <FormField
                control={form.control}
                name="smsInBdConfig.apiKey"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>API Token</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter SMS in BD API Token"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="smsInBdConfig.senderId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sender ID</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="8809617614969 or 8809617614972"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          )}

          {/* Provider-specific fields - REVE SMS */}
          {provider === SMSProvider.REVE_SMS && (
            <div className="space-y-4 border-l-4 border-orange-500 pl-4">
              <h3 className="font-medium text-sm text-gray-700">
                REVE SMS Credentials
              </h3>
              <FormField
                control={form.control}
                name="reveSmsConfig.apiKey"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>API Key</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter REVE SMS API Key" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="reveSmsConfig.secretKey"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Secret Key</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter REVE SMS Secret Key"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="reveSmsConfig.clientId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Client ID (Optional - for Balance Check)
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., yourcompanyname" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="reveSmsConfig.senderId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sender ID (Caller ID)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter REVE SMS Sender ID"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          )}

          {/* Provider-specific fields - SMSQ */}
          {provider === SMSProvider.SMSQ && (
            <div className="space-y-4 border-l-4 border-pink-500 pl-4">
              <h3 className="font-medium text-sm text-gray-700">
                SMSQ Credentials
              </h3>
              <FormField
                control={form.control}
                name="smsqConfig.apiKey"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>API Key</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter SMSQ API Key" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="smsqConfig.clientId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client ID</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter SMSQ Client ID" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="smsqConfig.senderId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sender ID</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter SMSQ Sender ID" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          )}

          {/* Provider-specific fields - CUSTOM */}
          {provider === SMSProvider.CUSTOM && (
            <div className="space-y-4 border-l-4 border-gray-500 pl-4">
              <h3 className="font-medium text-sm text-gray-700">
                Custom API Configuration
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="customConfig.apiUrl"
                  render={({ field }) => (
                    <FormItem className="md:col-span-2">
                      <FormLabel>API URL</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="https://api.example.com/sms"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="customConfig.httpMethod"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>HTTP Method</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select method" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="GET">GET</SelectItem>
                          <SelectItem value="POST">POST</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="customConfig.parameters"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Parameters</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="api_token=xxx&message={sms_text}&contact_number={mobile_number}"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="customConfig.headers"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Headers (Optional, JSON format)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder='{"Authorization": "Bearer xxx"}'
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          )}

          {/* Common fields */}
          <div className="flex items-center gap-6 pt-4 border-t">
            <FormField
              control={form.control}
              name="enabled"
              render={({ field }) => (
                <FormItem className="flex items-center gap-2">
                  <FormLabel>Enabled</FormLabel>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="sendFollowupSMS"
              render={({ field }) => (
                <FormItem className="flex items-center gap-2">
                  <FormLabel>Send Followup SMS</FormLabel>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>

          <Button type="submit" className="w-fit" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : "Save Configuration"}
          </Button>
        </form>
      </Form>
    </div>
  );
}
