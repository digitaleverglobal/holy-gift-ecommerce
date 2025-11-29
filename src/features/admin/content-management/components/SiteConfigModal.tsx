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
    site_name: "",
    logo: "",
    favicon: "",
    customer_support_number: "",
    whatsapp_number: "",
    footer_sub_header: "",
    office_address: "",
    // Color Configuration Fields
    navbar_bg_color: "#ffffff",
    navbar_text_primary_color: "#000000",
    navbar_text_secondary_color: "#6b7280",
    top_navbar_bg_color: "#212222",
    top_navbar_text_color: "#ffffff",
    footer_bg_color: "#212222",
    footer_text_primary_color: "#ffffff",
    footer_text_secondary_color: "#9ca3af",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingFavicon, setUploadingFavicon] = useState(false);

  useEffect(() => {
    if (siteConfig) {
      setFormData({
        site_name: siteConfig.site_name || "",
        logo: siteConfig.logo || "",
        favicon: siteConfig.favicon || "",
        customer_support_number: siteConfig.customer_support_number || "",
        whatsapp_number: siteConfig.whatsapp_number || "",
        footer_sub_header: siteConfig.footer_sub_header || "",
        office_address: siteConfig.office_address || "",
        // Color Configuration Fields
        navbar_bg_color: siteConfig.navbar_bg_color || "#ffffff",
        navbar_text_primary_color:
          siteConfig.navbar_text_primary_color || "#000000",
        navbar_text_secondary_color:
          siteConfig.navbar_text_secondary_color || "#6b7280",
        top_navbar_bg_color: siteConfig.top_navbar_bg_color || "#212222",
        top_navbar_text_color: siteConfig.top_navbar_text_color || "#ffffff",
        footer_bg_color: siteConfig.footer_bg_color || "#212222",
        footer_text_primary_color:
          siteConfig.footer_text_primary_color || "#ffffff",
        footer_text_secondary_color:
          siteConfig.footer_text_secondary_color || "#9ca3af",
      });
    } else {
      setFormData({
        site_name: "",
        logo: "",
        favicon: "",
        customer_support_number: "",
        whatsapp_number: "",
        footer_sub_header: "",
        office_address: "",
        // Color Configuration Fields
        navbar_bg_color: "#ffffff",
        navbar_text_primary_color: "#000000",
        navbar_text_secondary_color: "#6b7280",
        top_navbar_bg_color: "#212222",
        top_navbar_text_color: "#ffffff",
        footer_bg_color: "#212222",
        footer_text_primary_color: "#ffffff",
        footer_text_secondary_color: "#9ca3af",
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
      console.log(result);
      if (result.status) {
        onSave(result.data.site_config);
        // toast.success("Site configuration saved successfully");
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
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {siteConfig ? "Edit Site Configuration" : "Site Configuration"}
          </DialogTitle>
          <DialogDescription>
            Configure your site's logo, favicon and other settings.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Site Name */}
          <div className="space-y-2">
            <Label htmlFor="site_name">Site Name</Label>
            <Input
              id="site_name"
              name="site_name"
              type="text"
              placeholder="Enter your site name"
              value={formData.site_name || ""}
              onChange={handleInputChange}
              maxLength={100}
            />
            <p className="text-xs text-muted-foreground">
              This name will appear in the navbar, footer, and browser title.
            </p>
          </div>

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

          {/* Color Configuration Section */}
          <div className="space-y-6 border-t pt-6">
            <div className="space-y-2">
              <h3 className="text-lg font-medium text-gray-900">
                Color Configuration
              </h3>
              <p className="text-sm text-gray-600">
                Customize your site's colors to match your brand.
              </p>
            </div>

            {/* Navbar Colors */}
            <div className="space-y-4">
              <h4 className="text-md font-medium text-gray-800 border-b pb-2">
                Navbar Colors
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Navbar Background Color */}
                <div className="space-y-2">
                  <Label htmlFor="navbar_bg_color">
                    Navbar Background Color
                  </Label>
                  <div className="flex items-center space-x-3">
                    <input
                      type="color"
                      id="navbar_bg_color"
                      name="navbar_bg_color"
                      value={formData.navbar_bg_color || "#ffffff"}
                      onChange={handleInputChange}
                      className="w-12 h-10 rounded-md border border-gray-300 cursor-pointer"
                    />
                    <Input
                      type="text"
                      placeholder="#ffffff"
                      value={formData.navbar_bg_color || "#ffffff"}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          navbar_bg_color: e.target.value,
                        }))
                      }
                      className="flex-1 font-mono text-sm"
                      pattern="^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$"
                    />
                  </div>
                </div>

                {/* Navbar Primary Text Color */}
                <div className="space-y-2">
                  <Label htmlFor="navbar_text_primary_color">
                    Navbar Primary Text Color
                  </Label>
                  <div className="flex items-center space-x-3">
                    <input
                      type="color"
                      id="navbar_text_primary_color"
                      name="navbar_text_primary_color"
                      value={formData.navbar_text_primary_color || "#000000"}
                      onChange={handleInputChange}
                      className="w-12 h-10 rounded-md border border-gray-300 cursor-pointer"
                    />
                    <Input
                      type="text"
                      placeholder="#000000"
                      value={formData.navbar_text_primary_color || "#000000"}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          navbar_text_primary_color: e.target.value,
                        }))
                      }
                      className="flex-1 font-mono text-sm"
                      pattern="^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$"
                    />
                  </div>
                </div>

                {/* Navbar Secondary Text Color */}
                <div className="space-y-2">
                  <Label htmlFor="navbar_text_secondary_color">
                    Navbar Secondary Text Color
                  </Label>
                  <div className="flex items-center space-x-3">
                    <input
                      type="color"
                      id="navbar_text_secondary_color"
                      name="navbar_text_secondary_color"
                      value={formData.navbar_text_secondary_color || "#6b7280"}
                      onChange={handleInputChange}
                      className="w-12 h-10 rounded-md border border-gray-300 cursor-pointer"
                    />
                    <Input
                      type="text"
                      placeholder="#6b7280"
                      value={formData.navbar_text_secondary_color || "#6b7280"}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          navbar_text_secondary_color: e.target.value,
                        }))
                      }
                      className="flex-1 font-mono text-sm"
                      pattern="^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Top Navbar Colors */}
            <div className="space-y-4">
              <h4 className="text-md font-medium text-gray-800 border-b pb-2">
                Top Navbar Colors
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Top Navbar Background Color */}
                <div className="space-y-2">
                  <Label htmlFor="top_navbar_bg_color">
                    Top Navbar Background Color
                  </Label>
                  <div className="flex items-center space-x-3">
                    <input
                      type="color"
                      id="top_navbar_bg_color"
                      name="top_navbar_bg_color"
                      value={formData.top_navbar_bg_color || "#212222"}
                      onChange={handleInputChange}
                      className="w-12 h-10 rounded-md border border-gray-300 cursor-pointer"
                    />
                    <Input
                      type="text"
                      placeholder="#212222"
                      value={formData.top_navbar_bg_color || "#212222"}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          top_navbar_bg_color: e.target.value,
                        }))
                      }
                      className="flex-1 font-mono text-sm"
                      pattern="^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$"
                    />
                  </div>
                </div>

                {/* Top Navbar Text Color */}
                <div className="space-y-2">
                  <Label htmlFor="top_navbar_text_color">
                    Top Navbar Text Color
                  </Label>
                  <div className="flex items-center space-x-3">
                    <input
                      type="color"
                      id="top_navbar_text_color"
                      name="top_navbar_text_color"
                      value={formData.top_navbar_text_color || "#ffffff"}
                      onChange={handleInputChange}
                      className="w-12 h-10 rounded-md border border-gray-300 cursor-pointer"
                    />
                    <Input
                      type="text"
                      placeholder="#ffffff"
                      value={formData.top_navbar_text_color || "#ffffff"}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          top_navbar_text_color: e.target.value,
                        }))
                      }
                      className="flex-1 font-mono text-sm"
                      pattern="^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Colors */}
            <div className="space-y-4">
              <h4 className="text-md font-medium text-gray-800 border-b pb-2">
                Footer Colors
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Footer Background Color */}
                <div className="space-y-2">
                  <Label htmlFor="footer_bg_color">
                    Footer Background Color
                  </Label>
                  <div className="flex items-center space-x-3">
                    <input
                      type="color"
                      id="footer_bg_color"
                      name="footer_bg_color"
                      value={formData.footer_bg_color || "#212222"}
                      onChange={handleInputChange}
                      className="w-12 h-10 rounded-md border border-gray-300 cursor-pointer"
                    />
                    <Input
                      type="text"
                      placeholder="#212222"
                      value={formData.footer_bg_color || "#212222"}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          footer_bg_color: e.target.value,
                        }))
                      }
                      className="flex-1 font-mono text-sm"
                      pattern="^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$"
                    />
                  </div>
                </div>

                {/* Footer Primary Text Color */}
                <div className="space-y-2">
                  <Label htmlFor="footer_text_primary_color">
                    Footer Primary Text Color
                  </Label>
                  <div className="flex items-center space-x-3">
                    <input
                      type="color"
                      id="footer_text_primary_color"
                      name="footer_text_primary_color"
                      value={formData.footer_text_primary_color || "#ffffff"}
                      onChange={handleInputChange}
                      className="w-12 h-10 rounded-md border border-gray-300 cursor-pointer"
                    />
                    <Input
                      type="text"
                      placeholder="#ffffff"
                      value={formData.footer_text_primary_color || "#ffffff"}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          footer_text_primary_color: e.target.value,
                        }))
                      }
                      className="flex-1 font-mono text-sm"
                      pattern="^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$"
                    />
                  </div>
                </div>

                {/* Footer Secondary Text Color */}
                <div className="space-y-2">
                  <Label htmlFor="footer_text_secondary_color">
                    Footer Secondary Text Color
                  </Label>
                  <div className="flex items-center space-x-3">
                    <input
                      type="color"
                      id="footer_text_secondary_color"
                      name="footer_text_secondary_color"
                      value={formData.footer_text_secondary_color || "#9ca3af"}
                      onChange={handleInputChange}
                      className="w-12 h-10 rounded-md border border-gray-300 cursor-pointer"
                    />
                    <Input
                      type="text"
                      placeholder="#9ca3af"
                      value={formData.footer_text_secondary_color || "#9ca3af"}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          footer_text_secondary_color: e.target.value,
                        }))
                      }
                      className="flex-1 font-mono text-sm"
                      pattern="^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Color Preview Section */}
            <div className="space-y-4">
              <h4 className="text-md font-medium text-gray-800 border-b pb-2">
                Color Preview
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Navbar Preview */}
                <div className="space-y-2">
                  <Label>Navbar Preview</Label>
                  <div
                    className="p-4 rounded-lg border"
                    style={{ backgroundColor: formData.navbar_bg_color }}
                  >
                    <div
                      className="text-lg font-medium"
                      style={{ color: formData.navbar_text_primary_color }}
                    >
                      Primary Text
                    </div>
                    <div
                      className="text-sm"
                      style={{ color: formData.navbar_text_secondary_color }}
                    >
                      Secondary Text
                    </div>
                  </div>
                </div>

                {/* Footer Preview */}
                <div className="space-y-2">
                  <Label>Footer Preview</Label>
                  <div
                    className="p-4 rounded-lg border"
                    style={{ backgroundColor: formData.footer_bg_color }}
                  >
                    <div
                      className="text-lg font-medium"
                      style={{ color: formData.footer_text_primary_color }}
                    >
                      Primary Text
                    </div>
                    <div
                      className="text-sm"
                      style={{ color: formData.footer_text_secondary_color }}
                    >
                      Secondary Text
                    </div>
                  </div>
                </div>
              </div>
            </div>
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
