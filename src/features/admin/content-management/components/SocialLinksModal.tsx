"use client";

import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  ISocialLink,
  SocialPlatform,
  CreateSocialLinkInput,
  UpdateSocialLinkInput,
} from "../types/social-links.types";
import SocialIcon from "@/components/Shared/SocialIcon";

const socialPlatforms: SocialPlatform[] = [
  "facebook",
  "twitter",
  "instagram",
  "youtube",
  "linkedin",
  "tiktok",
  "pinterest",
  "whatsapp",
  "telegram",
  "discord",
];

const socialLinkSchema = z.object({
  platform: z.enum([
    "facebook",
    "twitter",
    "instagram",
    "youtube",
    "linkedin",
    "tiktok",
    "pinterest",
    "whatsapp",
    "telegram",
    "discord",
  ]),
  url: z
    .string()
    .min(1, "URL is required")
    .refine((val) => {
      try {
        new URL(val);
        return true;
      } catch {
        return false;
      }
    }, "Please enter a valid URL (must include http:// or https://)"),
  isActive: z.boolean(),
  priority: z.number().min(0, "Priority must be at least 0"),
});

type SocialLinkFormData = z.infer<typeof socialLinkSchema>;

interface SocialLinksModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (socialLink: ISocialLink) => void;
  socialLink: ISocialLink | null;
  existingPlatforms: SocialPlatform[];
}

const SocialLinksModal: React.FC<SocialLinksModalProps> = ({
  isOpen,
  onClose,
  onSave,
  socialLink,
  existingPlatforms,
}) => {
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<SocialLinkFormData>({
    resolver: zodResolver(socialLinkSchema),
    defaultValues: {
      platform: socialLink?.platform || ("facebook" as SocialPlatform),
      url: socialLink?.url || "",
      isActive: socialLink?.isActive ?? true,
      priority: socialLink?.priority ?? 0,
    },
  });

  useEffect(() => {
    if (socialLink) {
      form.reset({
        platform: socialLink.platform,
        url: socialLink.url,
        isActive: socialLink.isActive,
        priority: socialLink.priority,
      });
    } else {
      form.reset({
        platform: "facebook" as SocialPlatform,
        url: "",
        isActive: true,
        priority: 0,
      });
    }
  }, [socialLink, form]);

  const handleSubmit = async (data: SocialLinkFormData) => {
    setIsLoading(true);
    try {
      const endpoint = socialLink
        ? `/api/admin/social-links/${socialLink.id}`
        : "/api/admin/social-links";

      const method = socialLink ? "PUT" : "POST";

      const payload = socialLink
        ? (data as UpdateSocialLinkInput)
        : (data as CreateSocialLinkInput);

      const response = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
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

  const getAvailablePlatforms = () => {
    return socialPlatforms.filter(
      (platform) => !existingPlatforms.includes(platform)
    );
  };

  const capitalizePlatform = (platform: string) => {
    return platform.charAt(0).toUpperCase() + platform.slice(1);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>
            {socialLink ? "Edit Social Link" : "Add Social Link"}
          </DialogTitle>
          <DialogDescription>
            {socialLink
              ? "Update your social media link details."
              : "Add a new social media link to your navigation."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="platform"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Platform</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value}
                    disabled={!!socialLink} // Disable platform change when editing
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a platform">
                          {field.value && (
                            <div className="flex items-center space-x-2">
                              <SocialIcon
                                name={field.value}
                                className="h-4 w-4"
                              />
                              <span>{capitalizePlatform(field.value)}</span>
                            </div>
                          )}
                        </SelectValue>
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {(socialLink
                        ? [socialLink.platform]
                        : getAvailablePlatforms()
                      ).map((platform) => (
                        <SelectItem key={platform} value={platform}>
                          <div className="flex items-center space-x-2">
                            <SocialIcon name={platform} className="h-4 w-4" />
                            <span>{capitalizePlatform(platform)}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    {socialLink
                      ? "Platform cannot be changed when editing"
                      : "Select the social media platform"}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>URL</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="https://example.com/yourprofile"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    The complete URL to your social media profile
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="priority"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Priority</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min="0"
                      max="999"
                      placeholder="0"
                      value={field.value}
                      onChange={(e) =>
                        field.onChange(Number(e.target.value) || 0)
                      }
                    />
                  </FormControl>
                  <FormDescription>
                    Lower numbers appear first (0 = highest priority)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                  <div className="space-y-0.5">
                    <FormLabel>Active</FormLabel>
                    <FormDescription>
                      Show this social link in the navigation
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {socialLink ? "Update" : "Create"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default SocialLinksModal;
