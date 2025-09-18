"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { updateCustomer } from "../lib/api/customerClient";
import { toast } from "sonner";
import { z } from "zod";

// Validation schema
const customerValidationSchema = z.object({
  name: z
    .string()
    .min(1, "Name is required")
    .max(100, "Name must be less than 100 characters"),
  phone: z
    .string()
    .min(10, "Phone number must be at least 10 digits")
    .max(20, "Phone number must be less than 20 digits")
    .regex(/^[0-9+\-\s()]+$/, "Invalid phone number format"),
  alternative_phone: z
    .string()
    .max(20, "Alternative phone must be less than 20 digits")
    .regex(/^[0-9+\-\s()]*$/, "Invalid phone number format")
    .optional()
    .or(z.literal("")),
  email: z.string().email("Invalid email format").optional().or(z.literal("")),
  address: z
    .string()
    .min(1, "Address is required")
    .max(500, "Address must be less than 500 characters"),
  district: z
    .string()
    .min(1, "District is required")
    .max(100, "District must be less than 100 characters"),
  customer_tag: z.string().optional(),
  notes: z
    .string()
    .max(1000, "Notes must be less than 1000 characters")
    .optional()
    .or(z.literal("")),
  status: z.enum(["active", "inactive", "blocked", "blacklisted"]),
});

interface CustomerTag {
  _id: string;
  name: string;
}

interface CustomerData {
  _id: string;
  name: string;
  phone: string;
  alternative_phone?: string;
  email?: string;
  address: string;
  district: string;
  customer_tag?: { _id: string; name: string };
  notes?: string;
  status: "active" | "inactive" | "blocked" | "blacklisted";
}

interface EditCustomerFormProps {
  customerData: CustomerData;
  customerTags: CustomerTag[];
}

export default function EditCustomerForm({
  customerData,
  customerTags,
}: EditCustomerFormProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});

  const [formData, setFormData] = useState({
    name: customerData.name || "",
    phone: customerData.phone || "",
    alternative_phone: customerData.alternative_phone || "",
    email: customerData.email || "",
    address: customerData.address || "",
    district: customerData.district || "",
    customer_tag: customerData.customer_tag?._id || "no-tag",
    notes: customerData.notes || "",
    status:
      customerData.status ||
      ("active" as "active" | "inactive" | "blocked" | "blacklisted"),
  });
  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));

    // Clear validation error for this field when user starts typing
    if (validationErrors[field]) {
      setValidationErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      // Validate form data with Zod
      const validatedData = customerValidationSchema.parse(formData);

      setIsLoading(true);
      const updateData = {
        ...validatedData,
        customer_tag:
          validatedData.customer_tag === "no-tag"
            ? null
            : validatedData.customer_tag || null,
      };

      await updateCustomer(customerData._id, updateData);
      toast.success("Customer updated successfully!");
      router.push("/admin/user-management/customers");
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        // Handle validation errors
        const fieldErrors: Record<string, string> = {};
        error.issues.forEach((issue) => {
          const fieldName = issue.path[0] as string;
          if (fieldName && !fieldErrors[fieldName]) {
            fieldErrors[fieldName] = issue.message;
          }
        });
        setValidationErrors(fieldErrors);
        const firstError = error.issues[0];
        toast.error(firstError.message);
      } else {
        console.error("Error updating customer:", error);
        toast.error(error.message || "Failed to update customer");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    router.push("/admin/user-management/customers");
  };

  return (
    <Card className="">
      <CardHeader>
        <CardTitle>Edit Customer Information</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="name">
                Full Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
                placeholder="Enter customer name"
                className={validationErrors.name ? "border-red-500" : ""}
              />
              {validationErrors.name && (
                <p className="text-sm text-red-500 mt-1">
                  {validationErrors.name}
                </p>
              )}
            </div>

            {/* Phone */}
            <div className="space-y-2">
              <Label htmlFor="phone">
                Phone Number <span className="text-red-500">*</span>
              </Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) => handleInputChange("phone", e.target.value)}
                placeholder="Enter phone number"
                className={validationErrors.phone ? "border-red-500" : ""}
              />
              {validationErrors.phone && (
                <p className="text-sm text-red-500 mt-1">
                  {validationErrors.phone}
                </p>
              )}
            </div>

            {/* Alternative Phone */}
            <div className="space-y-2">
              <Label htmlFor="alternative_phone">Alternative Phone</Label>
              <Input
                id="alternative_phone"
                value={formData.alternative_phone}
                onChange={(e) =>
                  handleInputChange("alternative_phone", e.target.value)
                }
                placeholder="Enter alternative phone"
              />
            </div>

            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange("email", e.target.value)}
                placeholder="Enter email address"
                className={validationErrors.email ? "border-red-500" : ""}
              />
              {validationErrors.email && (
                <p className="text-sm text-red-500 mt-1">
                  {validationErrors.email}
                </p>
              )}
            </div>

            {/* District */}
            <div className="space-y-2">
              <Label htmlFor="district">
                District <span className="text-red-500">*</span>
              </Label>
              <Input
                id="district"
                value={formData.district}
                onChange={(e) => handleInputChange("district", e.target.value)}
                placeholder="Enter district"
              />
            </div>

            {/* Status */}
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select
                value={formData.status}
                onValueChange={(value) => handleInputChange("status", value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="blocked">Blocked</SelectItem>
                  <SelectItem value="blacklisted">Blacklisted</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Customer Tag */}
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="customer_tag">Customer Tag</Label>
              <Select
                value={formData.customer_tag}
                onValueChange={(value) =>
                  handleInputChange("customer_tag", value)
                }
              >
                <SelectTrigger className="w-1/2">
                  <SelectValue placeholder="Select a tag (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="no-tag">No Tag</SelectItem>
                  {customerTags.map((tag) => (
                    <SelectItem key={tag._id} value={tag._id}>
                      {tag.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Address */}
          <div className="space-y-2">
            <Label htmlFor="address">
              Address <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="address"
              value={formData.address}
              onChange={(e) => handleInputChange("address", e.target.value)}
              placeholder="Enter full address"
              rows={3}
              className={validationErrors.address ? "border-red-500" : ""}
            />
            {validationErrors.address && (
              <p className="text-sm text-red-500 mt-1">
                {validationErrors.address}
              </p>
            )}
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => handleInputChange("notes", e.target.value)}
              placeholder="Add any additional notes about the customer"
              rows={3}
            />
          </div>

          <div className="flex gap-4 pt-4 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={isLoading}
              className="w-fit px-5 bg-red-500 text-white"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading} className="w-fit px-5 ">
              {isLoading ? "Updating..." : "Update Customer"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
