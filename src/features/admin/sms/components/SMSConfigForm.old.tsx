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
import { useState } from "react";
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
  const form = useForm<SMSConfigFormValues>({
    resolver: zodResolver(updateSMSConfigSchema),
    defaultValues: initialConfig || {
      provider: SMSProvider.BULK_SMS_DHAKA,
      enabled: true,
      sendFollowupSMS: false,
      receive_sms_number: "",
      apiKey: "",
      secretKey: "",
      clientId: "",
      senderId: "",
      apiUrl: "",
      httpMethod: "GET",
      parameters: "",
      headers: "",
    },
  });

  const provider = form.watch("provider");

  async function onSubmit(values: SMSConfigFormValues) {
    setIsSubmitting(true);
    try {
      await updateSMSConfig(values);
      router.refresh();
      toast.success(" SMS configuration updated successfully!");
    } catch (error) {
      console.error("Failed to update SMS config:", error);
      toast.error("Failed to update SMS configuration.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const getProviderName = (provider: SMSProvider) => {
    if (provider === "BULK_SMS_DHAKA") return "Bulk SMS Dhaka";
    else if (provider === "BULK_SMS_BD") return "Bulk SMS BD";
    else if (provider === "REVE_SMS") return "REVE SMS";
    else if (provider === "SMSQ") return "SMSQ";
    else if (provider === "CUSTOM") return "Custom";
  };
  return (
    <div className=" mx-auto p-6 bg-white rounded-2xl  ">
      <h2 className="text-lg font-semibold mb-4">
        SMS Configuration
        <Badge className="ml-2 bg-emerald-500 text-white" variant="outline">
          ({getProviderName(initialConfig.provider)})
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

          {/* Provider-specific fields */}
          {provider === SMSProvider.BULK_SMS_DHAKA && (
            <FormField
              control={form.control}
              name="apiKey"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>API Key</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter API Key" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          {provider === SMSProvider.BULK_SMS_BD && (
            <>
              <FormField
                control={form.control}
                name="apiKey"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>API Key</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter API Key" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="senderId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sender ID</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter Sender ID" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </>
          )}

          {provider === SMSProvider.REVE_SMS && (
            <>
              <FormField
                control={form.control}
                name="apiKey"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>API Key</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter API Key" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="secretKey"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Secret Key</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter Secret Key" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="clientId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client ID (for Balance Check)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter Client ID (e.g., kafelamart)"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="senderId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sender ID (Caller ID)</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter Sender ID" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </>
          )}

          {provider === SMSProvider.SMSQ && (
            <>
              <FormField
                control={form.control}
                name="apiKey"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>API Key</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter API Key" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="clientId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client ID</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter Client ID" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="senderId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sender ID</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter Sender ID" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </>
          )}

          {provider === SMSProvider.CUSTOM && (
            <>
              <div className="flex gap-2">
                <FormField
                  control={form.control}
                  name="apiUrl"
                  render={({ field }) => (
                    <FormItem className="flex-1">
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
                  name="httpMethod"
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
                name="parameters"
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
                name="headers"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Headers (JSON format)</FormLabel>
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
            </>
          )}

          {/* Common fields */}
          <div className="flex items-center gap-6">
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
