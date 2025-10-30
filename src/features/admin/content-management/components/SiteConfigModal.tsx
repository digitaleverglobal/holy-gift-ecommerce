"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Upload, X, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { ISiteConfig } from "../types/navbar.types";
import { uploadToCloudinary } from "@/lib/cloudinary";

interface SiteConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  siteConfig: ISiteConfig | null;
  onSave: (siteConfig: ISiteConfig) => void;
}

const SiteConfigModal: React.FC<SiteConfigModalProps> = ({
  isOpen,
  onClose,
  siteConfig,
  onSave,
}) => {
  const [formData, setFormData] = useState<ISiteConfig>({
    logo: "",
    favicon: "",
    customer_support_number: "",
    whatsapp_number: "",
    footer_sub_header: "",
    office_address: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingFavicon, setUploadingFavicon] = useState(false);

  useEffect(() => {
    if (siteConfig) {
      setFormData({
        logo: siteConfig.logo || "",
        favicon: siteConfig.favicon || "",
        customer_support_number: siteConfig.customer_support_number || "",
        whatsapp_number: siteConfig.whatsapp_number || "",
        footer_sub_header: siteConfig.footer_sub_header || "",
        office_address: siteConfig.office_address || "",
      });
    } else {
      setFormData({
        logo: "",
        favicon: "",
        customer_support_number: "",
        whatsapp_number: "",
        footer_sub_header: "",
        office_address: "",
      });
    }
  }, [siteConfig]);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileUpload = async (
    file: File,
    type: "logo" | "favicon"
  ): Promise<void> => {
    if (type === "logo") setUploadingLogo(true);
    if (type === "favicon") setUploadingFavicon(true);

    try {
      const uploadedUrl = await uploadToCloudinary(file);

      setFormData((prev) => ({
        ...prev,
        [type]: uploadedUrl,
      }));

      toast.success(
        `${type === "logo" ? "Logo" : "Favicon"} uploaded successfully`
      );
    } catch (error) {
      console.error("Upload error:", error);
      toast.error(`Failed to upload ${type === "logo" ? "logo" : "favicon"}`);
    } finally {
      if (type === "logo") setUploadingLogo(false);
      if (type === "favicon") setUploadingFavicon(false);
    }
  };

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    type: "logo" | "favicon"
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith("image/")) {
        toast.error("Please select an image file");
        return;
      }

      // Validate file size (max 2MB)
      if (file.size > 2 * 1024 * 1024) {
        toast.error("File size should be less than 2MB");
        return;
      }

      handleFileUpload(file, type);
    }
  };

  const removeImage = (type: "logo" | "favicon") => {
    setFormData((prev) => ({
      ...prev,
      [type]: "",
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await fetch(
        "/api/admin/content-management/site-config",
        {
          method: siteConfig ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(formData),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to save site configuration");
      }

      const result = await response.json();

      if (result.success) {
        onSave(result.data.site_config);
        toast.success("Site configuration saved successfully");
        onClose();
      } else {
        throw new Error(result.message || "Failed to save site configuration");
      }
    } catch (error: any) {
      console.error("Save error:", error);
      toast.error(error.message || "Failed to save site configuration");
    } finally {
      setIsLoading(false);
    }
  };

  const ImageUploadField = ({
    label,
    name,
    value,
    uploading,
    onFileChange,
    onRemove,
  }: {
    label: string;
    name: "logo" | "favicon";
    value: string;
    uploading: boolean;
    onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onRemove: () => void;
  }) => (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <div className="space-y-3">
        {value ? (
          <div className="relative inline-block">
            <img
              src={value}
              alt={label}
              className="w-24 h-24 object-contain border rounded-md"
            />
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="absolute -top-2 -right-2 h-6 w-6 p-0"
              onClick={onRemove}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        ) : (
          <div className="border-2 border-dashed border-gray-300 rounded-md p-6 text-center">
            <ImageIcon className="mx-auto h-12 w-12 text-gray-400" />
            <div className="mt-2">
              <Label
                htmlFor={`${name}-upload`}
                className="cursor-pointer text-sm text-blue-600 hover:text-blue-500"
              >
                {uploading ? "Uploading..." : `Upload ${label}`}
              </Label>
              <input
                id={`${name}-upload`}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={onFileChange}
                disabled={uploading}
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">
              PNG, JPG, GIF up to 2MB
            </p>
          </div>
        )}
        {uploading && (
          <div className="flex items-center justify-center">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="ml-2 text-sm">Uploading...</span>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {siteConfig ? "Edit Site Configuration" : "Site Configuration"}
          </DialogTitle>
          <DialogDescription>
            Configure your site's logo, favicon, contact information, and other
            settings.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Logo Upload */}
            <ImageUploadField
              label="Site Logo"
              name="logo"
              value={formData.logo || ""}
              uploading={uploadingLogo}
              onFileChange={(e) => handleFileChange(e, "logo")}
              onRemove={() => removeImage("logo")}
            />

            {/* Favicon Upload */}
            <ImageUploadField
              label="Favicon"
              name="favicon"
              value={formData.favicon || ""}
              uploading={uploadingFavicon}
              onFileChange={(e) => handleFileChange(e, "favicon")}
              onRemove={() => removeImage("favicon")}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Customer Support Number */}
            <div className="space-y-2">
              <Label htmlFor="customer_support_number">
                Customer Support Number
              </Label>
              <Input
                id="customer_support_number"
                name="customer_support_number"
                type="tel"
                placeholder="+1234567890"
                value={formData.customer_support_number || ""}
                onChange={handleInputChange}
              />
            </div>

            {/* WhatsApp Number */}
            <div className="space-y-2">
              <Label htmlFor="whatsapp_number">WhatsApp Number</Label>
              <Input
                id="whatsapp_number"
                name="whatsapp_number"
                type="tel"
                placeholder="+1234567890"
                value={formData.whatsapp_number || ""}
                onChange={handleInputChange}
              />
            </div>
          </div>

          {/* Footer Sub Header */}
          <div className="space-y-2">
            <Label htmlFor="footer_sub_header">Footer Sub Header</Label>
            <Textarea
              id="footer_sub_header"
              name="footer_sub_header"
              placeholder="Enter footer sub header text..."
              rows={3}
              value={formData.footer_sub_header || ""}
              onChange={handleInputChange}
              maxLength={500}
            />
            <p className="text-xs text-gray-500">
              {formData.footer_sub_header?.length || 0}/500 characters
            </p>
          </div>

          {/* Office Address */}
          <div className="space-y-2">
            <Label htmlFor="office_address">Office Address</Label>
            <Textarea
              id="office_address"
              name="office_address"
              placeholder="Enter complete office address..."
              rows={4}
              value={formData.office_address || ""}
              onChange={handleInputChange}
              maxLength={1000}
            />
            <p className="text-xs text-gray-500">
              {formData.office_address?.length || 0}/1000 characters
            </p>
          </div>

          <DialogFooter className="flex gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isLoading || uploadingLogo || uploadingFavicon}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Configuration"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default SiteConfigModal;
