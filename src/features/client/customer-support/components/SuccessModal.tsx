import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CheckCircle, Clock } from "lucide-react";

interface SuccessModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ticketNumber?: string;
}

export function SuccessModal({
  open,
  onOpenChange,
  ticketNumber,
}: SuccessModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md text-center">
        <DialogHeader className="items-center space-y-4">
          <div className="p-4 bg-success/10 rounded-full animate-fade-in">
            <CheckCircle className="h-12 w-12 text-success" />
          </div>
          <DialogTitle className="text-2xl font-semibold text-success">
            Thank You!
          </DialogTitle>
          <DialogDescription className="text-center space-y-3">
            <div className="text-base">
              We've received your support ticket and our team will get back to
              you soon.
            </div>
            {ticketNumber && (
              <div className="p-3 bg-primary/5 rounded-lg border">
                <p className="text-sm font-medium text-primary">
                  Ticket #: {ticketNumber}
                </p>
              </div>
            )}
            <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span>Expected response time: 24 hours</span>
            </div>
          </DialogDescription>
        </DialogHeader>

        <div className="flex justify-center pt-4">
          <Button
            onClick={() => onOpenChange(false)}
            className="bg-support-gradient hover:bg-primary/90 transition-all"
          >
            Got it, thanks!
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
