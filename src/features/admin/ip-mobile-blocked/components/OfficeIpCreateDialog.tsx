import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { CreateOfficeIpSchema } from "@/features/admin/ip-mobile-blocked/validation/officeIpValidation";
import type { CreateOfficeIpForm } from "@/features/admin/ip-mobile-blocked/types/officeIpTypes";
import { z } from "zod";

interface OfficeIpCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

const OfficeIpCreateDialog: React.FC<OfficeIpCreateDialogProps> = ({
  open,
  onOpenChange,
  onSuccess,
}) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<CreateOfficeIpForm>({
    ip_address: "",
    description: "",
    is_active: true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});

    try {
      // Validate form data
      const validatedData = CreateOfficeIpSchema.parse(formData);

      const response = await fetch("/api/admin/office-ip", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(validatedData),
      });

      const result = await response.json();

      if (result.success) {
        toast.success("Office IP added successfully");

        // Reset form
        setFormData({
          ip_address: "",
          description: "",
          is_active: true,
        });

        onSuccess();
      } else {
        throw new Error(result.message || "Failed to create office IP");
      }
    } catch (error) {
      console.error("Error creating office IP:", error);

      if (error instanceof z.ZodError) {
        // Handle validation errors
        const fieldErrors: Record<string, string> = {};
        error.issues.forEach((issue) => {
          if (issue.path.length > 0) {
            fieldErrors[issue.path[0] as string] = issue.message;
          }
        });
        setErrors(fieldErrors);

        toast.error("Please check the form for errors");
      } else {
        toast.error(
          error instanceof Error ? error.message : "Failed to create office IP"
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (
    field: keyof CreateOfficeIpForm,
    value: string | boolean
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));

    // Clear error for this field
    if (errors[field as string]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field as string];
        return newErrors;
      });
    }
  };

  const handleClose = () => {
    if (!loading) {
      setFormData({
        ip_address: "",
        description: "",
        is_active: true,
      });
      setErrors({});
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Office IP</DialogTitle>
          <DialogDescription>
            Add a new IP address to the office whitelist. Only whitelisted IPs
            can access admin functions.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="ip_address">
              IP Address <span className="text-red-500">*</span>
            </Label>
            <Input
              id="ip_address"
              type="text"
              placeholder="192.168.1.1"
              value={formData.ip_address}
              onChange={(e) => handleInputChange("ip_address", e.target.value)}
              className={errors.ip_address ? "border-red-500" : ""}
              disabled={loading}
            />
            {errors.ip_address && (
              <p className="text-sm text-red-500">{errors.ip_address}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Optional description for this IP address"
              value={formData.description}
              onChange={(e) => handleInputChange("description", e.target.value)}
              className={errors.description ? "border-red-500" : ""}
              disabled={loading}
              rows={3}
            />
            {errors.description && (
              <p className="text-sm text-red-500">{errors.description}</p>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="is_active"
              checked={formData.is_active}
              onCheckedChange={(checked) =>
                handleInputChange("is_active", checked)
              }
              disabled={loading}
            />
            <Label htmlFor="is_active">Active</Label>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Add IP
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default OfficeIpCreateDialog;
