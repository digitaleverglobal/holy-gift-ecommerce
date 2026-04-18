"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { NoteData } from "../../../types/order_details";

interface NoteModalProps {
  type: "staff" | "customer";
  onClose: () => void;
  onSave: (data: NoteData) => void;
}

export function NoteModal({ type, onClose, onSave }: NoteModalProps) {
  const [note, setNote] = useState("");

  const handleSave = () => {
    if (note.trim()) {
      onSave({ note: note.trim() });
    }
  };

  const isValid = note.trim().length > 0;

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            Add {type === "staff" ? "Staff" : "Customer"} Note
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              {type === "staff" ? "Staff Note" : "Customer Note"}
            </label>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={`Enter ${type} note...`}
              className="min-h-[120px]"
            />
          </div>

          <div className="flex gap-2 pt-4">
            <Button onClick={handleSave} disabled={!isValid} className="flex-1">
              Add Note
            </Button>
            <Button variant="outline" onClick={onClose} className="flex-1">
              Cancel
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
