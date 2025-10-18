"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import { toast } from "sonner";
import { OrderDetailsProps } from "../types";

interface SendSMSDialogProps {
  isOpen: boolean;
  onClose: () => void;
  selectedOrders: OrderDetailsProps[];
}

export function SendSMSDialog({
  isOpen,
  onClose,
  selectedOrders,
}: SendSMSDialogProps) {
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);

  // Get unique customer phone numbers from selected orders
  const customerPhones = selectedOrders
    .map((order) => order.customer?.phone)
    .filter((phone): phone is string => Boolean(phone))
    .filter((phone, index, arr) => arr.indexOf(phone) === index); // Remove duplicates

  const handleSendSMS = async () => {
    if (!message.trim()) {
      toast.error("Please enter a message");
      return;
    }

    if (customerPhones.length === 0) {
      toast.error("No valid customer phone numbers found");
      return;
    }

    setIsSending(true);

    try {
      // Call the SMS API route
      const response = await fetch("/api/sms/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phoneNumbers: customerPhones,
          message: message.trim(),
        }),
      });

      const result = await response.json();

      if (result.success) {
        toast.success(result.message);
        // Close dialog on success
        onClose();
        setMessage("");
      } else {
        toast.error(result.message || "Failed to send SMS");

        // Log detailed errors if available
        if (result.data?.errors) {
          console.error("SMS sending errors:", result.data.errors);
        }
      }
    } catch (error) {
      console.error("Error sending SMS:", error);
      toast.error("Failed to send SMS - network error");
    } finally {
      setIsSending(false);
    }
  };

  const handleClose = () => {
    if (!isSending) {
      onClose();
      setMessage("");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Send SMS to Selected Customers</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Customer Info */}
          <div>
            <Label className="text-sm font-medium">
              Recipients ({customerPhones.length} customers)
            </Label>
            <div className="mt-1 p-3 bg-gray-50 rounded-md max-h-32 overflow-y-auto">
              {customerPhones.length > 0 ? (
                <div className="space-y-1">
                  {customerPhones.map((phone, index) => {
                    // Find the customer name for this phone
                    const order = selectedOrders.find(
                      (o) => o.customer?.phone === phone
                    );
                    return (
                      <div key={index} className="text-sm">
                        <span className="font-medium">
                          {order?.customer?.name || "Unknown"}
                        </span>{" "}
                        - {phone}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-gray-500">
                  No valid phone numbers found in selected orders
                </p>
              )}
            </div>
          </div>

          {/* Message Input */}
          <div>
            <Label htmlFor="sms-message" className="text-sm font-medium">
              Message
            </Label>
            <Textarea
              id="sms-message"
              placeholder="Enter your SMS message here..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="mt-1 min-h-[100px] sm:focus-visible:ring-0 focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:outline-none"
              disabled={isSending}
            />
            <div className="mt-1 text-xs text-gray-500">
              {message.length} characters
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 pt-4">
            <Button
              variant="outline"
              onClick={handleClose}
              disabled={isSending}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSendSMS}
              disabled={
                isSending || !message.trim() || customerPhones.length === 0
              }
              className="min-w-[80px]"
            >
              {isSending ? "Sending..." : "Send SMS"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
