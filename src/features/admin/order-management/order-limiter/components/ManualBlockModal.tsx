"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Shield, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

interface ManualBlockModalProps {
  onSuccess?: () => void;
}

export function ManualBlockModal({ onSuccess }: ManualBlockModalProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    phoneNumber: "",
    ipAddress: "",
    reason: "",
    blockByPhone: false,
    blockByIp: false,
    isPermanent: false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.blockByPhone && !formData.blockByIp) {
      toast.error("Please select at least one blocking criteria");
      return;
    }

    if (formData.blockByPhone && !formData.phoneNumber.trim()) {
      toast.error("Phone number is required when blocking by phone");
      return;
    }

    if (formData.blockByIp && !formData.ipAddress.trim()) {
      toast.error("IP address is required when blocking by IP");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/admin/block-status/manual", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phone_number: formData.blockByPhone
            ? formData.phoneNumber.trim()
            : null,
          ip_address: formData.blockByIp ? formData.ipAddress.trim() : null,
          reason: formData.reason.trim() || null,
          is_permanent: formData.isPermanent,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success("Customer blocked successfully", {
          description: data.message || "The customer has been blocked.",
        });

        // Reset form
        setFormData({
          phoneNumber: "",
          ipAddress: "",
          reason: "",
          blockByPhone: false,
          blockByIp: false,
          isPermanent: false,
        });

        setOpen(false);
        router.refresh();
        onSuccess?.();
      } else {
        throw new Error(data.message || "Failed to block customer");
      }
    } catch (error: any) {
      toast.error("Failed to block customer", {
        description: error.message || "Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Shield className="h-4 w-4" />
          Block Customer Manually
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Block Customer Manually</DialogTitle>
            <DialogDescription>
              Block a customer by phone number or IP address. At least one
              criterion must be selected.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            {/* Phone Number Section */}
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="blockByPhone"
                  checked={formData.blockByPhone}
                  onCheckedChange={(checked) =>
                    setFormData({
                      ...formData,
                      blockByPhone: checked as boolean,
                    })
                  }
                />
                <Label htmlFor="blockByPhone" className="font-medium">
                  Block by Phone Number
                </Label>
              </div>
              {formData.blockByPhone && (
                <Input
                  id="phoneNumber"
                  placeholder="Enter phone number (e.g., 01712345678)"
                  value={formData.phoneNumber}
                  onChange={(e) =>
                    setFormData({ ...formData, phoneNumber: e.target.value })
                  }
                  disabled={isLoading}
                />
              )}
            </div>

            {/* IP Address Section */}
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="blockByIp"
                  checked={formData.blockByIp}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, blockByIp: checked as boolean })
                  }
                />
                <Label htmlFor="blockByIp" className="font-medium">
                  Block by IP Address
                </Label>
              </div>
              {formData.blockByIp && (
                <Input
                  id="ipAddress"
                  placeholder="Enter IP address (e.g., 192.168.1.1)"
                  value={formData.ipAddress}
                  onChange={(e) =>
                    setFormData({ ...formData, ipAddress: e.target.value })
                  }
                  disabled={isLoading}
                />
              )}
            </div>

            {/* Reason */}
            <div className="space-y-2">
              <Label htmlFor="reason" className="font-medium">
                Reason for Blocking (Optional)
              </Label>
              <Textarea
                id="reason"
                placeholder="Enter the reason for blocking this customer (optional)..."
                value={formData.reason}
                onChange={(e) =>
                  setFormData({ ...formData, reason: e.target.value })
                }
                disabled={isLoading}
                rows={3}
              />
            </div>

            {/* Permanent Block Checkbox */}
            <div className="flex items-center space-x-2 p-3 bg-amber-50 border border-amber-200 rounded-md">
              <Checkbox
                id="isPermanent"
                checked={formData.isPermanent}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, isPermanent: checked as boolean })
                }
              />
              <Label
                htmlFor="isPermanent"
                className="font-medium text-amber-900"
              >
                Permanent Block (Customer will never be auto-unblocked)
              </Label>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Blocking...
                </>
              ) : (
                <>
                  <Shield className="mr-2 h-4 w-4" />
                  Block Customer
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
