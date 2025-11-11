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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "lucide-react";

interface FollowUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  productName: string;
  productId: string;
  orderId: string;
  onSubmit: (data: {
    orderId: string;
    productId: string;
    productName: string;
    scheduleDate: string;
    note: string;
    addToStaffNote: boolean;
  }) => void;
  isLoading?: boolean;
}

export function FollowUpModal({
  isOpen,
  onClose,
  productName,
  productId,
  orderId,
  onSubmit,
  isLoading = false,
}: FollowUpModalProps) {
  const [scheduleDate, setScheduleDate] = useState("");
  const [note, setNote] = useState("");
  const [addToStaffNote, setAddToStaffNote] = useState(false);

  // Get today's date in YYYY-MM-DD format for min attribute
  const today = new Date().toISOString().split("T")[0];

  const handleSubmit = () => {
    if (!scheduleDate || !note.trim()) {
      return;
    }

    onSubmit({
      orderId,
      productId,
      productName,
      scheduleDate,
      note: note.trim(),
      addToStaffNote,
    });

    // Reset form
    setScheduleDate("");
    setNote("");
    setAddToStaffNote(false);
  };

  const handleClose = () => {
    setScheduleDate("");
    setNote("");
    setAddToStaffNote(false);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-teal-600" />
            Schedule Follow-Up
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Product Name Display */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-700">Product</Label>
            <div className="px-3 py-2 bg-gray-50 rounded-md border border-gray-200">
              <p className="text-sm font-medium text-gray-900">{productName}</p>
            </div>
          </div>

          {/* Date Picker */}
          <div className="space-y-2">
            <Label htmlFor="schedule-date" className="text-sm font-medium">
              Schedule Date *
            </Label>
            <Input
              id="schedule-date"
              type="date"
              value={scheduleDate}
              onChange={(e) => setScheduleDate(e.target.value)}
              min={today}
              className="w-full"
              required
            />
            <p className="text-xs text-gray-500">
              Select a future date for the follow-up
            </p>
          </div>

          {/* Follow-up Note */}
          <div className="space-y-2">
            <Label htmlFor="followup-note" className="text-sm font-medium">
              Follow-Up Note *
            </Label>
            <Textarea
              id="followup-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Enter follow-up notes..."
              className="min-h-[100px] resize-none"
              required
            />
            <p className="text-xs text-gray-500">
              Add details about why this follow-up is needed
            </p>
          </div>

          {/* Checkbox for Staff Note */}
          <div className="flex items-center space-x-2">
            <Checkbox
              id="staff-note"
              checked={addToStaffNote}
              onCheckedChange={(checked) =>
                setAddToStaffNote(checked as boolean)
              }
            />
            <label
              htmlFor="staff-note"
              className="text-sm font-medium text-gray-700 cursor-pointer"
            >
              Also add to staff note
            </label>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={handleClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!scheduleDate || !note.trim() || isLoading}
            className="bg-teal-600 hover:bg-teal-700"
          >
            {isLoading ? "Updating..." : "Update"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
