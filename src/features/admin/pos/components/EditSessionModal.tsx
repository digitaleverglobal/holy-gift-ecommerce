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
import { POSSession } from "../lib/api/posSessionService";
import {
  updatePOSSession,
  UpdatePOSSessionData,
} from "../lib/api/posSessionsListService";
import { toast } from "sonner";

interface EditSessionModalProps {
  session: POSSession;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function EditSessionModal({
  session,
  isOpen,
  onClose,
  onSuccess,
}: EditSessionModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState<UpdatePOSSessionData>({
    opening_cash: session.opening_cash,
    closing_cash: session.closing_cash ?? undefined,
    notes: session.notes || "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      await updatePOSSession(session._id, formData);
      toast.success("Session updated successfully");
      onSuccess();
    } catch (error: any) {
      toast.error(error.message || "Failed to update session");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit POS Session</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="opening_cash">Opening Cash</Label>
            <Input
              id="opening_cash"
              type="number"
              step="0.01"
              value={formData.opening_cash}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  opening_cash: parseFloat(e.target.value),
                })
              }
              required
            />
          </div>

          {session.status === "closed" && (
            <div className="space-y-2">
              <Label htmlFor="closing_cash">Closing Cash</Label>
              <Input
                id="closing_cash"
                type="number"
                step="0.01"
                value={formData.closing_cash ?? ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    closing_cash: e.target.value
                      ? parseFloat(e.target.value)
                      : undefined,
                  })
                }
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) =>
                setFormData({ ...formData, notes: e.target.value })
              }
              placeholder="Add any notes about this session..."
              rows={4}
            />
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
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
