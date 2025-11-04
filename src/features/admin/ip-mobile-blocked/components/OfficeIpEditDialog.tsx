import React, { useState, useEffect } from "react";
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
import { UpdateOfficeIpSchema } from "@/features/admin/ip-mobile-blocked/validation/officeIpValidation";
import type {
  UpdateOfficeIpForm,
  OfficeIpTableData,
} from "@/features/admin/ip-mobile-blocked/types/officeIpTypes";
import { z } from "zod";

interface OfficeIpEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  item: OfficeIpTableData;
}

const OfficeIpEditDialog: React.FC<OfficeIpEditDialogProps> = ({
  open,
  onOpenChange,
  onSuccess,
  item,
}) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<UpdateOfficeIpForm>({
    ip_address: "",
    description: "",
    is_active: true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Initialize form data when item changes
  useEffect(() => {
    if (item) {
      setFormData({
        ip_address: item.ip_address,
        description: item.description || "",
        is_active: item.is_active,
      });
    }
  }, [item]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});

    try {
      // Validate form data
      const validatedData = UpdateOfficeIpSchema.parse(formData);

      const response = await fetch(`/api/admin/office-ip/${item._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(validatedData),
      });

      const result = await response.json();

      if (result.success) {
        toast.success("Office IP updated successfully");

        onSuccess();
      } else {
        throw new Error(result.message || "Failed to update office IP");
      }
    } catch (error) {
      console.error("Error updating office IP:", error);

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
          error instanceof Error
            ? error.message
            : "Failed to update office IP"
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (
    field: keyof UpdateOfficeIpForm,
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
      setErrors({});
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Office IP</DialogTitle>
          <DialogDescription>
            Update the IP address details in the office whitelist.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="edit_ip_address">
              IP Address <span className="text-red-500">*</span>
            </Label>
            <Input
              id="edit_ip_address"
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
            <Label htmlFor="edit_description">Description</Label>
            <Textarea
              id="edit_description"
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
              id="edit_is_active"
              checked={formData.is_active}
              onCheckedChange={(checked) =>
                handleInputChange("is_active", checked)
              }
              disabled={loading}
            />
            <Label htmlFor="edit_is_active">Active</Label>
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
              Update IP
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default OfficeIpEditDialog;
