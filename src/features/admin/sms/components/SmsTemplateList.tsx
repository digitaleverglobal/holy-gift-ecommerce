"use client";

import React, { useState, useTransition } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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
        toast.success("✅ Template updated");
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
    <div className="p-6 bg-white rounded-2xl  border  mx-auto space-y-4">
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
                    onChange={(e) =>
                      handleChange(template._id!, "type", e.target.value)
                    }
                    className="bg-white"
                  />
                </div>
                <div className="flex  gap-2 flex-shrink-0">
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
                <div className="">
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
    </div>
  );
}
