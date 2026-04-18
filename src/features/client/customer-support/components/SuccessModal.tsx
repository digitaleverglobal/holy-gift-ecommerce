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
      <DialogContent className="max-w-sm sm:max-w-md text-center mx-4">
        <DialogHeader className="items-center space-y-3 sm:space-y-4">
          <div className="p-3 sm:p-4 bg-success/10 rounded-full animate-fade-in">
            <CheckCircle className="h-8 w-8 sm:h-12 sm:w-12 text-success" />
          </div>
          <DialogTitle className="text-xl sm:text-2xl font-semibold text-success">
            Thank You!
          </DialogTitle>
          <DialogDescription className="text-center text-sm sm:text-base text-muted-foreground">
            We've received your support ticket and our team will get back to you
            soon.
          </DialogDescription>
        </DialogHeader>

        {/* Content Section */}
        <div className="space-y-3 sm:space-y-4">
          {ticketNumber && (
            <div className="p-2 sm:p-3 bg-primary/5 rounded-lg border">
              <p className="text-xs sm:text-sm font-medium text-primary">
                Ticket #: {ticketNumber}
              </p>
            </div>
          )}
          <div className="flex items-center justify-center gap-2 text-xs sm:text-sm text-muted-foreground">
            <Clock className="h-3 w-3 sm:h-4 sm:w-4" />
            <span>Expected response time: 24 hours</span>
          </div>
        </div>

        <div className="flex justify-center pt-3 sm:pt-4">
          <Button
            onClick={() => onOpenChange(false)}
            className="bg-support-gradient hover:bg-primary/90 transition-all w-full sm:w-auto"
          >
            Got it, thanks!
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
