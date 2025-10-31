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
import { MessageSquare, Phone } from "lucide-react";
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

  // Format phone number for WhatsApp (remove non-digit characters)
  const formattedPhone = customerPhone?.replace(/\D/g, "") || "";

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

    // Check SMS message length
    if (message.length > 160) {
      toast.warning("Message exceeds 160 characters. It may be split into multiple messages.");
    }

    setIsSending(true);

    try {
      const response = await fetch("/api/sms/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phoneNumbers: [customerPhone],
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

  const handleSendViaWhatsApp = () => {
    if (!message.trim()) {
      toast.error("Please enter a message");
      return;
    }

    if (!formattedPhone) {
      toast.error("No valid customer phone number found");
      return;
    }

    // Encode the message for URL
    const encodedMessage = encodeURIComponent(message.trim());
    
    // Create WhatsApp URL
    const whatsappUrl = `https://wa.me/${formattedPhone}?text=${encodedMessage}`;
    
    // Open WhatsApp in a new tab
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    
    toast.success("Opening WhatsApp...");
    // Don't close the dialog, let user see the message and send again if needed
  };

  const isMessageTooLong = (channel: "sms" | "whatsapp") => {
    if (channel === "sms") {
      return message.length > 160;
    }
    return message.length > 1000; // WhatsApp practical limit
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
        Send SMS/WhatsApp
      </Button>

      {/* SMS/WhatsApp Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={handleCloseDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Send Message to Customer</DialogTitle>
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
              <Label htmlFor="message" className="text-sm font-medium">
                Message
              </Label>
              <Textarea
                id="message"
                placeholder="Enter your message here..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="mt-1 min-h-[100px] resize-none"
                disabled={isSending}
                maxLength={1000}
              />
              <div className="mt-1 flex justify-between text-xs text-gray-500">
                <span>{message.length} characters</span>
                <div className="space-x-4">
                  {message.length > 160 && (
                    <span className="text-amber-600">
                      SMS: {message.length > 160 ? "Long - may split" : "OK"}
                    </span>
                  )}
                  {message.length > 1000 && (
                    <span className="text-amber-600">
                      WhatsApp: Too long
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Channel information */}
            <div className="text-xs text-gray-500 p-2 bg-blue-50 rounded-md">
              <p><strong>SMS:</strong> Limited to 160 characters per message. Longer messages will be split.</p>
              <p><strong>WhatsApp:</strong> Opens WhatsApp with your pre-filled message.</p>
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
              
              {/* WhatsApp Button */}
              <Button
                type="button"
                variant="outline"
                onClick={handleSendViaWhatsApp}
                disabled={!message.trim() || !customerPhone || isMessageTooLong("whatsapp")}
                className="min-w-[120px] border-green-500 text-green-600 hover:bg-green-50 hover:text-green-700"
              >
                <Phone className="h-4 w-4 mr-2" />
                Open WhatsApp
              </Button>
              
              {/* SMS Button */}
              <Button
                onClick={handleSendSMS}
                disabled={isSending || !message.trim() || !customerPhone || isMessageTooLong("sms")}
                className="min-w-[100px]"
              >
                {isSending ? (
                  <>
                    <span className="animate-pulse">⏳</span>
                    Sending...
                  </>
                ) : (
                  <>
                    <MessageSquare className="h-4 w-4 mr-2" />
                    Send SMS
                  </>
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