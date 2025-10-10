"use client";

import React, { useState, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import { Plus, Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { blockedEntryApi } from "../lib/blockedEntryApi";
import {
  CreateBlockedEntryFormData,
  BLOCKED_ENTRY_TYPES,
} from "../types/blockedEntryTypes";

interface AddBlockedEntryDialogProps {
  onSuccess?: () => void;
  trigger?: React.ReactNode;
}

interface FormErrors {
  type?: string;
  value?: string;
  note?: string;
  general?: string;
}

export default function AddBlockedEntryDialog({
  onSuccess,
  trigger,
}: AddBlockedEntryDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<CreateBlockedEntryFormData>({
    type: "ip",
    value: "",
    note: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});

  // Reset form when dialog opens
  const handleOpenChange = useCallback((newOpen: boolean) => {
    setOpen(newOpen);
    if (newOpen) {
      setFormData({
        type: "ip",
        value: "",
        note: "",
      });
      setErrors({});
    }
  }, []);

  // Handle form field changes
  const handleFieldChange = useCallback(
    (field: keyof CreateBlockedEntryFormData, value: string) => {
      setFormData((prev) => ({ ...prev, [field]: value }));
      // Clear error when user starts typing
      if (errors[field]) {
        setErrors((prev) => ({ ...prev, [field]: undefined }));
      }
    },
    [errors]
  );

  // Validate form
  const validateForm = useCallback((): boolean => {
    const newErrors: FormErrors = {};

    // Validate type
    if (!formData.type) {
      newErrors.type = "Please select a type";
    }

    // Validate value
    if (!formData.value.trim()) {
      newErrors.value = "This field is required";
    } else {
      // Type-specific validation
      if (formData.type === "ip") {
        const ipRegex =
          /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
        if (!ipRegex.test(formData.value.trim())) {
          newErrors.value =
            "Please enter a valid IP address (e.g., 192.168.1.1)";
        }
      } else if (formData.type === "mobile") {
        const mobileRegex = /^(?:\+880|880|0)?1[3-9]\d{8}$/;
        if (!mobileRegex.test(formData.value.trim())) {
          newErrors.value =
            "Please enter a valid mobile number (e.g., 01712345678)";
        }
      }
    }

    // Validate note length
    if (formData.note && formData.note.length > 500) {
      newErrors.note = "Note cannot exceed 500 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  // Handle form submission
  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      if (!validateForm()) {
        return;
      }

      setLoading(true);
      setErrors({});

      try {
        const submitData = {
          ...formData,
          value: formData.value.trim(),
          note: formData.note?.trim() || undefined,
        };

        const result = await blockedEntryApi.create(submitData);

        if (result.success) {
          toast.success(
            `${
              formData.type === "ip" ? "IP address" : "Mobile number"
            } blocked successfully`
          );
          setOpen(false);
          onSuccess?.();
        } else {
          // Handle API errors
          if (result.message?.includes("already blocked")) {
            setErrors({
              value: `This ${formData.type} is already blocked`,
            });
          } else {
            setErrors({
              general: result.message || "Failed to block entry",
            });
          }
        }
      } catch (error: any) {
        console.error("Error creating blocked entry:", error);

        // Handle validation errors from server
        if (error.response?.status === 400) {
          const serverErrors = error.response.data?.errors || {};
          setErrors(serverErrors);
        } else if (error.response?.data?.message) {
          if (error.response.data.message.includes("already blocked")) {
            setErrors({
              value: `This ${formData.type} is already blocked`,
            });
          } else {
            setErrors({
              general: error.response.data.message,
            });
          }
        } else {
          setErrors({
            general: "Failed to block entry. Please try again.",
          });
        }
      } finally {
        setLoading(false);
      }
    },
    [formData, validateForm, onSuccess]
  );

  // Get placeholder text based on selected type
  const getPlaceholder = useCallback(() => {
    if (formData.type === "ip") {
      return "e.g., 192.168.1.1";
    }
    return "e.g., 01712345678";
  }, [formData.type]);

  // Get helper text based on selected type
  const getHelperText = useCallback(() => {
    if (formData.type === "ip") {
      return "Enter a valid IPv4 address";
    }
    return "Enter a valid Bangladesh mobile number";
  }, [formData.type]);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {trigger || (
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Block Entry
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Block IP or Mobile Number</DialogTitle>
          <DialogDescription>
            Add a new IP address or mobile number to the block list.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* General Error */}
          {errors.general && (
            <div className="p-3 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-md flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              {errors.general}
            </div>
          )}

          {/* Type Selection */}
          <div className="space-y-2">
            <Label htmlFor="type">
              Type <span className="text-destructive">*</span>
            </Label>
            <Select
              value={formData.type}
              onValueChange={(value: "ip" | "mobile") =>
                handleFieldChange("type", value)
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                {BLOCKED_ENTRY_TYPES.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.type && (
              <p className="text-sm text-destructive">{errors.type}</p>
            )}
          </div>

          {/* Value Input */}
          <div className="space-y-2">
            <Label htmlFor="value">
              {formData.type === "ip" ? "IP Address" : "Mobile Number"}{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Input
              id="value"
              placeholder={getPlaceholder()}
              value={formData.value}
              onChange={(e) => handleFieldChange("value", e.target.value)}
              className={errors.value ? "border-destructive" : ""}
            />
            {!errors.value && (
              <p className="text-xs text-muted-foreground">{getHelperText()}</p>
            )}
            {errors.value && (
              <p className="text-sm text-destructive">{errors.value}</p>
            )}
          </div>

          {/* Note Input */}
          <div className="space-y-2">
            <Label htmlFor="note">Note</Label>
            <Textarea
              id="note"
              placeholder="Optional note about why this entry is blocked..."
              value={formData.note}
              onChange={(e) => handleFieldChange("note", e.target.value)}
              className={errors.note ? "border-destructive" : ""}
              rows={3}
            />
            <div className="flex justify-between">
              {errors.note ? (
                <p className="text-sm text-destructive">{errors.note}</p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Optional description (max 500 characters)
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                {formData.note?.length || 0}/500
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {loading ? "Blocking..." : "Block Entry"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
