"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  Calendar,
  Mail,
  Phone,
  MapPin,
  DollarSign,
  Hash,
  Building,
} from "lucide-react";

interface Supplier {
  _id: number;
  name: string;
  email: string;
  address: string;
  phone: number;
  previous_due: number;
  created_at: string;
  updated_at: string;
}

interface ViewSupplierDialogProps {
  supplier: Supplier | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ViewSupplierDialog({
  supplier,
  open,
  onOpenChange,
}: ViewSupplierDialogProps) {
  if (!supplier) return null;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const formatPhone = (phone: number) => {
    const phoneStr = phone.toString();
    return phoneStr.replace(/(\d{3})(\d{3})(\d{4})/, "($1) $2-$3");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="min-w-1/2 max-h-[90vh] overflow-y-auto hide-scrollbar">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building className="h-5 w-5" />
            {supplier.name}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Basic Info */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Hash className="h-4 w-4" />
                Supplier ID
              </div>
              <Badge variant="outline" className="font-mono">
                #{supplier._id}
              </Badge>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <DollarSign className="h-4 w-4" />
                Previous Due
              </div>
              <Badge
                variant={
                  supplier.previous_due > 0 ? "destructive" : "secondary"
                }
                className="font-mono"
              >
                {formatCurrency(supplier.previous_due)}
              </Badge>
            </div>
          </div>

          {/* Contact Information */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold">Contact Information</h4>

            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 border rounded-lg">
                <Mail className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">Email</p>
                  <p className="text-sm text-muted-foreground">
                    {supplier.email}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 border rounded-lg">
                <Phone className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">Phone</p>
                  <p className="text-sm text-muted-foreground font-mono">
                    {formatPhone(supplier.phone)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 border rounded-lg">
                <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="font-medium">Address</p>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {supplier.address}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Payment Status */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold">Payment Status</h4>
            <div className="p-4 border rounded-lg">
              <div className="flex items-center justify-between">
                <span className="font-medium">Outstanding Amount:</span>
                <Badge
                  variant={
                    supplier.previous_due > 0 ? "destructive" : "secondary"
                  }
                  className="text-lg px-3 py-1"
                >
                  {formatCurrency(supplier.previous_due)}
                </Badge>
              </div>
              {supplier.previous_due > 0 && (
                <p className="text-sm text-muted-foreground mt-2">
                  This supplier has an outstanding balance that needs to be
                  settled.
                </p>
              )}
            </div>
          </div>

          {/* Timestamps */}
          <div className="pt-4 border-t">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Calendar className="h-4 w-4" />
                  Created
                </div>
                <p className="text-sm text-muted-foreground">
                  {new Date(supplier.created_at).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Calendar className="h-4 w-4" />
                  Last Updated
                </div>
                <p className="text-sm text-muted-foreground">
                  {new Date(supplier.updated_at).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
