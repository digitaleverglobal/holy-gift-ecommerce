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
import { MessageSquare } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { IIncompleteOrderDoc } from "../../utils/interface";

interface SendSMSProps {
  selectedOrders: IIncompleteOrderDoc; // Single order, not array
}

export function SendSMS({ selectedOrders }: SendSMSProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);

  // Get customer phone number from the single order
  const customerPhone = selectedOrders.customer?.phone;
  const customerName = selectedOrders.customer?.name || "Unknown";

  // Reset message when dialog opens/closes
  useEffect(() => {
    if (!isDialogOpen) {
      setMessage("");
    }
  }, [isDialogOpen]);

  const handleOpenDialog = () => {
    if (!customerPhone) {
      toast.error("No valid customer phone number found");
      return;
    }
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    if (!isSending) {
      setIsDialogOpen(false);
    }
  };

  const handleSendSMS = async () => {
    if (!message.trim()) {
      toast.error("Please enter a message");
      return;
    }

    if (!customerPhone) {
      toast.error("No valid customer phone number found");
      return;
    }

    // Check message length (typical SMS limit is 160 characters)
    if (message.length > 160) {
      toast.warning("Message exceeds 160 characters. It may be split into multiple messages.");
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
          phoneNumbers: [customerPhone], // Send as array with one number
          message: message.trim(),
        }),
      });

      const result = await response.json();

      if (result.success) {
        toast.success(`SMS sent successfully to ${customerName}`);
        setIsDialogOpen(false);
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

  return (
    <>
      {/* Send SMS Button */}
      <Button 
        variant={'ghost'} 
        className='w-full justify-start p-2 text-sm'
        onClick={handleOpenDialog}
        disabled={!customerPhone}
      >
        <MessageSquare className="h-4 w-4 mr-2" />
        Send SMS
      </Button>

      {/* SMS Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={handleCloseDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Send SMS to Customer</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Customer Info */}
            <div>
              <Label className="text-sm font-medium">
                Recipient
              </Label>
              <div className="mt-1 p-3 bg-gray-50 rounded-md">
                <div className="text-sm">
                  <span className="font-medium">{customerName}</span>
                  <span className="text-gray-500 ml-2">- {customerPhone}</span>
                </div>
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
                className="mt-1 min-h-[100px] resize-none"
                disabled={isSending}
                maxLength={320}
              />
              <div className="mt-1 flex justify-between text-xs text-gray-500">
                <span>{message.length} characters</span>
                {message.length > 160 && (
                  <span className="text-amber-600">
                    Long message - may be split
                  </span>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3 pt-4">
              <Button
                variant="outline"
                onClick={handleCloseDialog}
                disabled={isSending}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSendSMS}
                disabled={isSending || !message.trim() || !customerPhone}
                className="min-w-[80px]"
              >
                {isSending ? (
                  <>
                    <span className="animate-pulse">⏳</span>
                    Sending...
                  </>
                ) : (
                  "Send SMS"
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default SendSMS;