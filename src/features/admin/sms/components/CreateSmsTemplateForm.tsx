"use client";

import React, { useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  createSmsTemplateSchema,
  CreateSmsTemplateValues,
} from "../validations/smsTemplate.validation";
import { createSmsTemplate } from "../lib/api/smsTemplateClient";
import { useRouter } from "next/navigation";

export default function CreateSmsTemplateForm({
  onCreated,
}: {
  onCreated?: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const form = useForm<CreateSmsTemplateValues>({
    resolver: zodResolver(createSmsTemplateSchema),
    defaultValues: {
      key: "",
      title: "",
      type: "",
      content: "",
      enabled: true,
    },
  });

  const onSubmit = (values: CreateSmsTemplateValues) => {
    startTransition(async () => {
      try {
        await createSmsTemplate(values);
        toast.success("✅ Template created successfully!");
        router.refresh();
        form.reset();
        onCreated?.();
      } catch (err) {
        toast.error("❌ Failed to create template.");
      }
    });
  };

  return (
    <div className="p-6 bg-white rounded-2xl  border mx-auto">
      <h2 className="text-lg font-semibold mb-4">Create SMS Template</h2>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="key"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Template Key</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. order_created" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Title</FormLabel>
                <FormControl>
                  <Input placeholder="Optional title" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Type</FormLabel>
                <FormControl>
                  <Input placeholder="Optional type" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="content"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Content</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Hi {customer_name}, your order {invoice_id} has been placed."
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button type="submit" disabled={isPending} className="w-fit">
            {isPending ? "Creating..." : "Create Template"}
          </Button>
        </form>
      </Form>
    </div>
  );
}
