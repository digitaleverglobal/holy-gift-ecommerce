"use client";

import React, { useState, useTransition } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ISmsTemplate } from "../types/smsTemplate.types";
import { updateSmsTemplate } from "../lib/api/smsTemplateClient";
import { useRouter } from "next/navigation";
import { Textarea } from "@/components/ui/textarea";

export default function SmsTemplateList({
  templates,
}: {
  templates: ISmsTemplate[];
}) {
  const [templateStates, setTemplateStates] = useState(() =>
    templates.map((t) => ({ ...t, edited: false }))
  );
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleChange = (id: string, field: keyof ISmsTemplate, value: any) => {
    setTemplateStates((prev) =>
      prev.map((t) =>
        t._id === id ? { ...t, [field]: value, edited: true } : t
      )
    );
  };

  const handleSave = (id: string) => {
    const template = templateStates.find((t) => t._id === id);
    if (!template) return;

    startTransition(async () => {
      try {
        const { _id, edited, ...payload } = template;
        await updateSmsTemplate(_id!, payload);
        toast.success("Template updated");
        setTemplateStates((prev) =>
          prev.map((t) => (t._id === id ? { ...t, edited: false } : t))
        );
        router.refresh();
      } catch (err) {
        toast.error("❌ Update failed");
      }
    });
  };

  return (
    <div className="p-6 bg-white rounded-2xl  border  mx-auto space-y-6">
      <h2 className="text-lg font-semibold mb-4">SMS Templates</h2>

      <div className="space-y-4">
        {templateStates.map((template) => (
          <div
            key={template._id}
            className="border bg-secondary rounded-lg p-4 flex flex-col md:flex-row gap-4 items-start md:items-center"
          >
            <div className="flex-1 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 items-end gap-4 mb-2">
                <div>
                  <span>Title:</span>
                  <Input
                    value={template.title || ""}
                    onChange={(e) =>
                      handleChange(template._id!, "title", e.target.value)
                    }
                    className="bg-white"
                  />
                </div>

                <div>
                  <span>Type:</span>
                  <Input
                    value={template.type || ""}
                    // onChange={(e) =>
                    //   handleChange(template._id!, "type", e.target.value)
                    // }
                    disabled
                    className="bg-gray-100 cursor-not-allowed"
                  />
                </div>
                <div className="flex  gap-2 flex-shrink-0 items-center">
                  <Button
                    variant={template.enabled ? "destructive" : "default"}
                    onClick={() =>
                      handleChange(template._id!, "enabled", !template.enabled)
                    }
                  >
                    {template.enabled ? "Disable" : "Enable"}
                  </Button>
                  {template.edited && (
                    <Button
                      onClick={() => handleSave(template._id!)}
                      disabled={isPending}
                    >
                      {isPending ? "Saving..." : "Save"}
                    </Button>
                  )}
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <span>Content: </span>
                <Textarea
                  value={template.content}
                  onChange={(e) =>
                    handleChange(template._id!, "content", e.target.value)
                  }
                  className="bg-white h-24"
                />
                <div className="flex items-center gap-2 mt-2 text-sm text-gray-600">
                  <Badge
                    variant={template.enabled ? "default" : "destructive"}
                    className={`text-xs ${
                      template.enabled
                        ? "bg-green-200 text-green-800"
                        : "bg-red-200 text-red-800"
                    } `}
                  >
                    Current Status: {template.enabled ? "Enabled" : "Disabled"}
                  </Badge>
                  <span className="bg-red-200 rounded-2xl px-2">
                    {template.usage_count || 0}
                  </span>{" "}
                  sms sent using this template.
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      {/* Template Variables Guide */}
      <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
        <h3 className="text-md font-semibold text-slate-800 mb-3">
          📋 Available Template Variables
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
          <div className="space-y-1">
            <h4 className="font-medium text-slate-700">👤 Customer Info</h4>
            <div className="space-y-0.5 text-gray-600">
              <div>
                <code className="bg-slate-100 px-1 rounded">
                  {"{customer_name}"}
                </code>{" "}
                - Customer's full name
              </div>
              <div>
                <code className="bg-slate-100 px-1 rounded">{"{email}"}</code> -
                Customer's email address
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <h4 className="font-medium text-slate-700">📋 Invoice/Order</h4>
            <div className="space-y-0.5 text-gray-600">
              <div>
                <code className="bg-slate-100 px-1 rounded">
                  {"{invoice_id}"}
                </code>{" "}
                - Unique invoice identifier
              </div>
              <div>
                <code className="bg-slate-100 px-1 rounded">
                  {"{reference_no}"}
                </code>{" "}
                - Order reference number
              </div>
              <div>
                <code className="bg-slate-100 px-1 rounded">
                  {"{invoice_due}"}
                </code>{" "}
                - Outstanding amount due
              </div>
              <div>
                <code className="bg-slate-100 px-1 rounded">
                  {"{invoice_paid}"}
                </code>{" "}
                - Amount already paid
              </div>
              <div>
                <code className="bg-slate-100 px-1 rounded">
                  {"{order_items}"}
                </code>{" "}
                - List of ordered products
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <h4 className="font-medium text-slate-700">🚚 Courier/Delivery</h4>
            <div className="space-y-0.5 text-gray-600">
              <div>
                <code className="bg-slate-100 px-1 rounded">
                  {"{courier_invoice}"}
                </code>{" "}
                - Courier invoice number
              </div>
              <div>
                <code className="bg-slate-100 px-1 rounded">
                  {"{courier_tracking}"}
                </code>{" "}
                - Courier tracking link
              </div>
              <div>
                <code className="bg-slate-100 px-1 rounded">
                  {"{courier_name}"}
                </code>{" "}
                - Courier service provider
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <h4 className="font-medium text-slate-700">🏢 Business Info</h4>
            <div className="space-y-0.5 text-gray-600">
              <div>
                <code className="bg-slate-100 px-1 rounded">
                  {"{business_name}"}
                </code>{" "}
                - Your business/company name
              </div>
              <div>
                <code className="bg-slate-100 px-1 rounded">
                  {"{support_number}"}
                </code>{" "}
                - Company support phone
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <h4 className="font-medium text-slate-700">📅 Date & Time</h4>
            <div className="space-y-0.5 text-gray-600">
              <div>
                <code className="bg-slate-100 px-1 rounded">{"{date}"}</code> -
                Current date
              </div>
              <div>
                <code className="bg-slate-100 px-1 rounded">
                  {"{date_and_time}"}
                </code>{" "}
                - Current date and time
              </div>
              <div>
                <code className="bg-slate-100 px-1 rounded">
                  {"{current_date}"}
                </code>{" "}
                - Current date (formatted)
              </div>
              <div>
                <code className="bg-slate-100 px-1 rounded">
                  {"{current_time}"}
                </code>{" "}
                - Current time (formatted)
              </div>
              <div>
                <code className="bg-slate-100 px-1 rounded">{"{year}"}</code> -
                Current year
              </div>
              <div>
                <code className="bg-slate-100 px-1 rounded">{"{month}"}</code> -
                Current month
              </div>
              <div>
                <code className="bg-slate-100 px-1 rounded">{"{day}"}</code> -
                Current day
              </div>
            </div>
          </div>
        </div>

        <div className="mt-3 p-3 bg-slate-100 rounded-lg">
          <p className="text-sm text-slate-800">
            <strong>💡 Example Usage:</strong> <br />
            <code className="bg-white px-2 py-1 rounded text-xs">
              Hello {"{customer_name}"}, your order {"{invoice_id}"} totaling{" "}
              {"{invoice_due}"} BDT has been confirmed. Track your order:{" "}
              {"{courier_tracking}"}. Contact us: {"{support_number}"} -{" "}
              {"{business_name}"}
            </code>
          </p>
        </div>
      </div>
    </div>
  );
}
