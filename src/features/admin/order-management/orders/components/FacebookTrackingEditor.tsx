"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Facebook, Save, X } from "lucide-react";
import { toast } from "sonner";

interface FacebookTrackingData {
  ad_account_id?: string;
  campaign_id?: string;
  adset_id?: string;
  ad_id?: string;
  click_id?: string;
}

interface FacebookTrackingEditorProps {
  orderId: string;
  initialData?: FacebookTrackingData | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: FacebookTrackingData | null) => Promise<void>;
}

/**
 * FacebookTrackingEditor Component
 *
 * Modal dialog for editing Facebook ad tracking information.
 * Allows admins to manually add or update Facebook tracking data for orders.
 *
 * @param orderId - ID of the order being edited
 * @param initialData - Current Facebook tracking data
 * @param isOpen - Whether the dialog is open
 * @param onClose - Callback when dialog is closed
 * @param onSave - Callback when save is triggered
 */
export function FacebookTrackingEditor({
  orderId,
  initialData,
  isOpen,
  onClose,
  onSave,
}: FacebookTrackingEditorProps) {
  const [formData, setFormData] = useState<FacebookTrackingData>(
    initialData || {
      ad_account_id: "",
      campaign_id: "",
      adset_id: "",
      ad_id: "",
      click_id: "",
    }
  );
  const [isSaving, setIsSaving] = useState(false);

  // Update form data when initial data changes
  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
    } else {
      setFormData({
        ad_account_id: "",
        campaign_id: "",
        adset_id: "",
        ad_id: "",
        click_id: "",
      });
    }
  }, [initialData]);

  const handleInputChange = (field: keyof FacebookTrackingData, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value || undefined,
    }));
  };

  const handleSave = async () => {
    // Check if any field has a value
    const hasData = Object.values(formData).some(
      (val) => val && val.trim() !== ""
    );

    if (!hasData) {
      await onSave(null); // Clear tracking data
      return;
    }

    setIsSaving(true);
    try {
      await onSave(formData);
      toast.success("Facebook tracking data updated successfully");
      onClose();
    } catch (error) {
      toast.error("Failed to update Facebook tracking data");
      console.error("Error updating Facebook tracking:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleClear = async () => {
    setIsSaving(true);
    try {
      await onSave(null); // Clear all tracking data
      toast.success("Facebook tracking data cleared");
      onClose();
    } catch (error) {
      toast.error("Failed to clear Facebook tracking data");
      console.error("Error clearing Facebook tracking:", error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Facebook className="h-5 w-5 text-blue-600" />
            Facebook Ad Tracking
          </DialogTitle>
          <DialogDescription>
            Add or update Facebook ad tracking information for order #{orderId}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="fb-ad-account">Ad Account ID</Label>
            <Input
              id="fb-ad-account"
              placeholder="e.g., 120250027041110614"
              value={formData.ad_account_id || ""}
              onChange={(e) => handleInputChange("ad_account_id", e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              From <code className="bg-muted px-1 rounded">utm_id</code> parameter
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="fb-campaign">Campaign ID</Label>
            <Input
              id="fb-campaign"
              placeholder="e.g., 120250027041110614"
              value={formData.campaign_id || ""}
              onChange={(e) => handleInputChange("campaign_id", e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              From <code className="bg-muted px-1 rounded">utm_campaign</code>{" "}
              parameter
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="fb-adset">Ad Set ID</Label>
            <Input
              id="fb-adset"
              placeholder="e.g., 120250027041200614"
              value={formData.adset_id || ""}
              onChange={(e) => handleInputChange("adset_id", e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              From <code className="bg-muted px-1 rounded">utm_content</code>{" "}
              parameter
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="fb-ad">Ad ID</Label>
            <Input
              id="fb-ad"
              placeholder="e.g., 120250027040920614"
              value={formData.ad_id || ""}
              onChange={(e) => handleInputChange("ad_id", e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              From <code className="bg-muted px-1 rounded">utm_term</code>{" "}
              parameter
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="fb-click-id">Click ID (fbclid)</Label>
            <Input
              id="fb-click-id"
              placeholder="Facebook Click ID"
              value={formData.click_id || ""}
              onChange={(e) => handleInputChange("click_id", e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Automatically added by Facebook as <code className="bg-muted px-1 rounded">fbclid</code>
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClear}
            disabled={isSaving}
          >
            <X className="h-4 w-4 mr-1" />
            Clear All
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSaving}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Save className="h-4 w-4 mr-1" />
            {isSaving ? "Saving..." : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
