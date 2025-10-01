"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { ISocialLink, SocialPlatform } from "../types/social-links.types";
import SocialIcon from "@/components/Shared/SocialIcon";

interface SocialLinksModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (socialLink: ISocialLink) => void;
  socialLink?: ISocialLink | null;
  existingPlatforms?: SocialPlatform[];
}

const platforms: { value: SocialPlatform; label: string }[] = [
  { value: "facebook", label: "Facebook" },
  { value: "twitter", label: "Twitter" },
  { value: "instagram", label: "Instagram" },
  { value: "youtube", label: "YouTube" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "tiktok", label: "TikTok" },
  { value: "pinterest", label: "Pinterest" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "telegram", label: "Telegram" },
  { value: "discord", label: "Discord" },
];

const SocialLinksModalSimple: React.FC<SocialLinksModalProps> = ({
  isOpen,
  onClose,
  onSave,
  socialLink,
  existingPlatforms = [],
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    platform: socialLink?.platform || ("facebook" as SocialPlatform),
    url: socialLink?.url || "",
    isActive: socialLink?.isActive ?? true,
    priority: socialLink?.priority || 0,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset form when modal opens/closes or socialLink changes
  useEffect(() => {
    if (isOpen) {
      setFormData({
        platform: socialLink?.platform || ("facebook" as SocialPlatform),
        url: socialLink?.url || "",
        isActive: socialLink?.isActive ?? true,
        priority: socialLink?.priority || 0,
      });
      setErrors({});
    }
  }, [isOpen, socialLink]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.platform) {
      newErrors.platform = "Platform is required";
    }

    if (!formData.url) {
      newErrors.url = "URL is required";
    } else {
      try {
        new URL(formData.url);
      } catch {
        newErrors.url = "Please enter a valid URL";
      }
    }

    if (formData.priority < 0) {
      newErrors.priority = "Priority must be at least 0";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    try {
      const endpoint = socialLink
        ? `/api/admin/social-links/${socialLink.id}`
        : "/api/admin/social-links";

      const method = socialLink ? "PUT" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      // Handle response parsing more carefully
      let result;
      const contentType = response.headers.get("content-type");

      if (contentType && contentType.includes("application/json")) {
        result = await response.json();
      } else {
        const text = await response.text();
        throw new Error(`Server error: ${response.status} - ${text}`);
      }

      if (!response.ok) {
        throw new Error(
          result.message || `HTTP error! status: ${response.status}`
        );
      }

      if (!result.status) {
        throw new Error(result.message || "Failed to save social link");
      }

      // Check if we have the expected data structure
      if (!result.data || !result.data.social_link) {
        console.error("Unexpected response structure:", result);
        throw new Error("Invalid response format from server");
      }

      onSave(result.data.social_link);
      toast.success(
        socialLink
          ? "Social link updated successfully"
          : "Social link created successfully"
      );
      onClose();
    } catch (error: any) {
      console.error("Save error:", error);
      toast.error(error.message || "Failed to save social link");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {formData.platform && (
              <SocialIcon name={formData.platform} className="h-5 w-5" />
            )}
            {socialLink ? "Edit Social Link" : "Add Social Link"}
          </DialogTitle>
          <DialogDescription>
            {socialLink
              ? "Update your social media link information."
              : "Add a new social media link to your website navigation."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="platform">Platform *</Label>
            <Select
              value={formData.platform}
              onValueChange={(value: SocialPlatform) =>
                setFormData({ ...formData, platform: value })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a platform" />
              </SelectTrigger>
              <SelectContent>
                {platforms.map((platform) => {
                  const isDisabled =
                    !socialLink && existingPlatforms.includes(platform.value);
                  return (
                    <SelectItem
                      key={platform.value}
                      value={platform.value}
                      disabled={isDisabled}
                      className="flex items-center gap-2"
                    >
                      <div className="flex items-center gap-2">
                        <SocialIcon name={platform.value} className="h-4 w-4" />
                        <span>{platform.label}</span>
                        {isDisabled && (
                          <span className="text-xs text-muted-foreground">
                            (Already added)
                          </span>
                        )}
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
            {errors.platform && (
              <p className="text-sm text-red-500">{errors.platform}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="url">URL *</Label>
            <Input
              id="url"
              placeholder="https://example.com/yourprofile"
              value={formData.url}
              onChange={(e) =>
                setFormData({ ...formData, url: e.target.value })
              }
            />
            {errors.url && <p className="text-sm text-red-500">{errors.url}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="priority">Priority</Label>
            <Input
              id="priority"
              type="number"
              placeholder="0"
              value={formData.priority}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  priority: parseInt(e.target.value) || 0,
                })
              }
            />
            <p className="text-xs text-muted-foreground">
              Lower numbers appear first (0 = highest priority)
            </p>
            {errors.priority && (
              <p className="text-sm text-red-500">{errors.priority}</p>
            )}
          </div>

          <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm">
            <div className="space-y-0.5">
              <Label>Active</Label>
              <div className="text-sm text-muted-foreground">
                Display this social link in the navigation
              </div>
            </div>
            <Switch
              checked={formData.isActive}
              onCheckedChange={(checked) =>
                setFormData({ ...formData, isActive: checked })
              }
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {socialLink ? "Update" : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default SocialLinksModalSimple;
