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
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-2xl">📋</span>
          <h3 className="text-lg font-bold text-slate-800">
            Available Template Variables
          </h3>
        </div>

        <div className="bg-white/80 backdrop-blur-sm rounded-lg p-4 mb-4">
          <p className="text-sm text-slate-700 mb-2">
            <strong>ℹ️ How to use:</strong> Copy any variable below and paste it
            into your template content. Variables will be automatically replaced
            with actual data when SMS is sent.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Customer Information */}
          <div className="bg-white rounded-lg p-4 shadow-sm border border-slate-200">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xl">👤</span>
              <h4 className="font-semibold text-slate-800">
                Customer Information
              </h4>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex flex-col gap-1">
                <code className="bg-blue-100 text-blue-800 px-2 py-1 rounded font-mono text-xs">
                  {"{{customer_name}}"}
                </code>
                <span className="text-gray-600 text-xs ml-1">
                  Customer's full name
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <code className="bg-blue-100 text-blue-800 px-2 py-1 rounded font-mono text-xs">
                  {"{{email}}"}
                </code>
                <span className="text-gray-600 text-xs ml-1">
                  Customer's email address
                </span>
              </div>
            </div>
          </div>

          {/* Order & Invoice */}
          <div className="bg-white rounded-lg p-4 shadow-sm border border-slate-200">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xl">📦</span>
              <h4 className="font-semibold text-slate-800">
                Order & Invoice Details
              </h4>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex flex-col gap-1">
                <code className="bg-green-100 text-green-800 px-2 py-1 rounded font-mono text-xs">
                  {"{{invoice_id}}"}
                </code>
                <span className="text-gray-600 text-xs ml-1">
                  Order/Invoice ID (e.g., HG-123456)
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <code className="bg-green-100 text-green-800 px-2 py-1 rounded font-mono text-xs">
                  {"{{total_amount}}"}
                </code>
                <span className="text-gray-600 text-xs ml-1">
                  Total order amount (BDT)
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <code className="bg-green-100 text-green-800 px-2 py-1 rounded font-mono text-xs">
                  {"{{invoice_due}}"}
                </code>
                <span className="text-gray-600 text-xs ml-1">
                  Outstanding amount due
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <code className="bg-green-100 text-green-800 px-2 py-1 rounded font-mono text-xs">
                  {"{{invoice_paid}}"}
                </code>
                <span className="text-gray-600 text-xs ml-1">
                  Amount already paid
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <code className="bg-green-100 text-green-800 px-2 py-1 rounded font-mono text-xs">
                  {"{{order_items}}"}
                </code>
                <span className="text-gray-600 text-xs ml-1">
                  List of ordered products
                </span>
              </div>
            </div>
          </div>

          {/* Courier & Delivery */}
          <div className="bg-white rounded-lg p-4 shadow-sm border border-slate-200">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xl">🚚</span>
              <h4 className="font-semibold text-slate-800">
                Courier & Delivery
              </h4>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex flex-col gap-1">
                <code className="bg-purple-100 text-purple-800 px-2 py-1 rounded font-mono text-xs">
                  {"{{courier_invoice}}"}
                </code>
                <span className="text-gray-600 text-xs ml-1">
                  Courier invoice/tracking number
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <code className="bg-purple-100 text-purple-800 px-2 py-1 rounded font-mono text-xs">
                  {"{{courier_tracking}}"}
                </code>
                <span className="text-gray-600 text-xs ml-1">
                  Courier tracking link
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <code className="bg-purple-100 text-purple-800 px-2 py-1 rounded font-mono text-xs">
                  {"{{courier_name}}"}
                </code>
                <span className="text-gray-600 text-xs ml-1">
                  Courier company name
                </span>
              </div>
            </div>
          </div>

          {/* Admin/Staff Information */}
          <div className="bg-white rounded-lg p-4 shadow-sm border border-slate-200">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xl">👨‍💼</span>
              <h4 className="font-semibold text-slate-800">
                Admin/Staff Information
              </h4>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex flex-col gap-1">
                <code className="bg-orange-100 text-orange-800 px-2 py-1 rounded font-mono text-xs">
                  {"{{agent_name}}"}
                </code>
                <span className="text-gray-600 text-xs ml-1">
                  Employee/agent name (for login notifications)
                </span>
              </div>
            </div>
          </div>

          {/* Business Information */}
          <div className="bg-white rounded-lg p-4 shadow-sm border border-slate-200">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xl">🏢</span>
              <h4 className="font-semibold text-slate-800">
                Business Information
              </h4>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex flex-col gap-1">
                <code className="bg-teal-100 text-teal-800 px-2 py-1 rounded font-mono text-xs">
                  {"{{business_name}}"}
                </code>
                <span className="text-gray-600 text-xs ml-1">
                  Your business/company name
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <code className="bg-teal-100 text-teal-800 px-2 py-1 rounded font-mono text-xs">
                  {"{{support_number}}"}
                </code>
                <span className="text-gray-600 text-xs ml-1">
                  Customer support phone number
                </span>
              </div>
            </div>
          </div>

          {/* Date & Time */}
          <div className="bg-white rounded-lg p-4 shadow-sm border border-slate-200">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xl">📅</span>
              <h4 className="font-semibold text-slate-800">Date & Time</h4>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex flex-col gap-1">
                <code className="bg-pink-100 text-pink-800 px-2 py-1 rounded font-mono text-xs">
                  {"{{date_and_time}}"}
                </code>
                <span className="text-gray-600 text-xs ml-1">
                  Current date and time (full)
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <code className="bg-pink-100 text-pink-800 px-2 py-1 rounded font-mono text-xs">
                  {"{{date}}"}
                </code>
                <span className="text-gray-600 text-xs ml-1">
                  Current date only
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <code className="bg-pink-100 text-pink-800 px-2 py-1 rounded font-mono text-xs">
                  {"{{current_date}}"}
                </code>
                <span className="text-gray-600 text-xs ml-1">
                  Current date (formatted)
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <code className="bg-pink-100 text-pink-800 px-2 py-1 rounded font-mono text-xs">
                  {"{{current_time}}"}
                </code>
                <span className="text-gray-600 text-xs ml-1">
                  Current time (formatted)
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Real Examples Section */}
        <div className="mt-6 space-y-3">
          <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-l-4 border-green-500 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <span className="text-xl mt-0.5">💡</span>
              <div className="flex-1">
                <p className="font-semibold text-slate-800 mb-2">
                  Example: Order Confirmation
                </p>
                <code className="block bg-white px-3 py-2 rounded text-xs font-mono text-slate-700 border border-green-200">
                  Hi {"{{customer_name}}"}, Your order {"{{invoice_id}}"} and
                  Total Amount: {"{{total_amount}}"} has been confirmed. We will
                  call you soon!
                </code>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border-l-4 border-blue-500 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <span className="text-xl mt-0.5">💡</span>
              <div className="flex-1">
                <p className="font-semibold text-slate-800 mb-2">
                  Example: Courier Update
                </p>
                <code className="block bg-white px-3 py-2 rounded text-xs font-mono text-slate-700 border border-blue-200">
                  Hi {"{{customer_name}}"}, Your order {"{{invoice_id}}"} has
                  been given to courier company! Courier invoice:{" "}
                  {"{{courier_invoice}}"}
                </code>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-r from-amber-50 to-yellow-50 border-l-4 border-amber-500 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <span className="text-xl mt-0.5">💡</span>
              <div className="flex-1">
                <p className="font-semibold text-slate-800 mb-2">
                  Example: Admin Login Notification
                </p>
                <code className="block bg-white px-3 py-2 rounded text-xs font-mono text-slate-700 border border-amber-200">
                  {"{{agent_name}}"} Panel account logged-in at{" "}
                  {"{{date_and_time}}"} by {"{{email}}"}
                </code>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <p className="text-xs text-yellow-800">
            <strong>⚠️ Important:</strong> Make sure to use double curly braces{" "}
            <code className="bg-yellow-100 px-1 rounded">{"{{ }}"}</code> around
            variable names. Variables are case-sensitive and must match exactly.
          </p>
        </div>
      </div>
    </div>
  );
}
