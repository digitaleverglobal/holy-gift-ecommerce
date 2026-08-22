"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { AlertCircle, Ban } from "lucide-react";
import { skipFollowup, unskipFollowup } from "../server/skipFollowup";
import { toast } from "sonner";

interface SkipFollowupModalProps {
  isOpen: boolean;
  onClose: () => void;
  followupId: string | null;
  customerName: string;
  isSkipped: boolean;
  currentSkipReason?: string;
  onSkipComplete: () => void;
}

export function SkipFollowupModal({
  isOpen,
  onClose,
  followupId,
  customerName,
  isSkipped,
  currentSkipReason,
  onSkipComplete,
}: SkipFollowupModalProps) {
  const [reason, setReason] = useState(currentSkipReason || "");
  const [isProcessing, setIsProcessing] = useState(false);

  const handleClose = () => {
    if (!isProcessing) {
      setReason("");
      onClose();
    }
  };

  const handleSkip = async () => {
    if (!followupId) {
      toast.error("No follow-up selected");
      return;
    }

    setIsProcessing(true);

    try {
      const formData = new FormData();
      formData.append("followupId", followupId);
      formData.append("reason", reason);

      const result = isSkipped
        ? await unskipFollowup(formData)
        : await skipFollowup(formData);

      if (result.success) {
        toast.success(
          isSkipped
            ? "Follow-up restored successfully"
            : "Follow-up skipped successfully"
        );
        setReason("");
        onSkipComplete();
        onClose();
      } else {
        toast.error(result.error || "Operation failed");
      }
    } catch (error) {
      console.error("Error processing skip action:", error);
      toast.error("Failed to process skip action");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isSkipped ? (
              <>
                <Ban className="h-5 w-5 text-gray-600" />
                Restore Follow-up
              </>
            ) : (
              <>
                <AlertCircle className="h-5 w-5 text-amber-600" />
                Skip Follow-up
              </>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Customer Info */}
          <div className="p-3 bg-gray-50 rounded-md border border-gray-200">
            <p className="text-sm text-gray-600">Customer</p>
            <p className="font-medium text-gray-900">{customerName}</p>
          </div>

          {/* Warning Message */}
          {isSkipped ? (
            <div className="p-3 bg-blue-50 rounded-md border border-blue-200">
              <p className="text-sm text-blue-800">
                This will restore the follow-up and remove the skip status.
              </p>
            </div>
          ) : (
            <div className="p-3 bg-amber-50 rounded-md border border-amber-200">
              <p className="text-sm text-amber-800">
                Skipping this follow-up will mark it as inactive. You can
                restore it later if needed.
              </p>
            </div>
          )}

          {/* Skip Reason Input */}
          {!isSkipped && (
            <div>
              <Label htmlFor="skip-reason" className="text-sm font-medium">
                Reason for Skipping (Optional)
              </Label>
              <Textarea
                id="skip-reason"
                placeholder="e.g., Customer not interested, Wrong number, etc."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="mt-1 min-h-[80px] resize-none"
                disabled={isProcessing}
                maxLength={500}
              />
              <div className="mt-1 text-xs text-gray-500">
                {reason.length} / 500 characters
              </div>
            </div>
          )}

          {/* Current Skip Info (if already skipped) */}
          {isSkipped && currentSkipReason && (
            <div>
              <Label className="text-sm font-medium">Current Skip Reason</Label>
              <div className="mt-1 p-2 bg-gray-50 rounded-md text-sm text-gray-700">
                {currentSkipReason || "No reason provided"}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isProcessing}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSkip}
            disabled={isProcessing}
            variant={isSkipped ? "default" : "destructive"}
          >
            {isProcessing ? (
              <>
                <span className="animate-pulse">⏳</span>
                Processing...
              </>
            ) : isSkipped ? (
              "Restore Follow-up"
            ) : (
              "Skip Follow-up"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
