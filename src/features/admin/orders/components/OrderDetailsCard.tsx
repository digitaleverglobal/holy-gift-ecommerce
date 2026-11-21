"use client";

import { useState } from "react";
import {
  UseFormRegister,
  UseFormSetValue,
  UseFormWatch,
  FieldErrors,
} from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Upload, Check, ChevronsUpDown } from "lucide-react";
import { useSession } from "next-auth/react";
import { OrderFormData } from "../types/order-form";
import { ORDER_STATUSES } from "../constants/order-constants";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { useUserPermissionsStore } from "@/store/user-permission-store";
import { cn } from "@/lib/utils";

interface OrderDetailsCardProps {
  register: UseFormRegister<OrderFormData>;
  setValue: UseFormSetValue<OrderFormData>;
  watch: UseFormWatch<OrderFormData>;
  errors: FieldErrors<OrderFormData>;
}

export default function OrderDetailsCard({
  register,
  setValue,
  watch,
  errors,
}: OrderDetailsCardProps) {
  const [orderStatusOpen, setOrderStatusOpen] = useState(false);
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);

  // Statuses are only selectable with the same per-status permission the
  // order-details page enforces on its update dropdown. Superadmin sees all.
  const { data: session } = useSession();
  const { permissionsMap } = useUserPermissionsStore();
  const isSuperAdmin = session?.user?.role === "superadmin";

  const requiredPermissionForStatus = (status: string) => {
    switch (status.toLowerCase()) {
      case "pending":
        return PERMISSIONS.ORDER.PENDING as string;
      case "processing":
        return PERMISSIONS.ORDER.PROCESSING as string;
      case "confirmed":
        return PERMISSIONS.ORDER.CONFIRMED as string;
      case "hold":
        return PERMISSIONS.ORDER.HOLD as string;
      case "cancelled":
      case "canceled":
        return PERMISSIONS.ORDER.CANCELED as string;
      case "not_responding":
        return PERMISSIONS.ORDER.NOT_RESPONDING as string;
      case "in_courier":
        return PERMISSIONS.ORDER.IN_COURIER as string;
      case "delivered":
        return PERMISSIONS.ORDER.DELIVERED as string;
      case "completed":
        return PERMISSIONS.ORDER.COMPLETED as string;
      case "failed":
        return PERMISSIONS.ORDER.FAILED as string;
      case "returned":
        return PERMISSIONS.ORDER.RETURNED as string;
      case "pending_return":
        return PERMISSIONS.ORDER.PENDING_RETURN as string;
      case "cod_changed":
        return PERMISSIONS.ORDER.COD_CHANGED as string;
      case "hand_delivery":
        return PERMISSIONS.ORDER.HAND_DELIVERY as string;
      case "damaged":
        return PERMISSIONS.ORDER.DAMAGE as string;
      case "hand_delivery_completed":
        return PERMISSIONS.ORDER.HAND_DELIVERY_COMPLETED as string;
      case "other":
        return PERMISSIONS.ORDER.OTHERS as string;
      default:
        return PERMISSIONS.ORDER.SINGLE_UPDATE_STATUS as string;
    }
  };

  const availableStatuses = ORDER_STATUSES.filter((status) => {
    if (isSuperAdmin) return true;
    const perm = requiredPermissionForStatus(status.value);
    return permissionsMap[perm] === true;
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAttachmentFile(file);
      setValue("attachment", file);
    }
  };

  return (
    <div className="space-y-6">
      {/* File Upload */}
      <div>
        <Label htmlFor="attachment">Attachment (Optional)</Label>
        <div className="flex items-center gap-2 mt-2">
          <Input
            id="attachment"
            type="file"
            accept="image/*,.pdf,.doc,.docx"
            className="file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium"
            onChange={handleFileChange}
          />
          <Upload className="h-4 w-4 text-muted-foreground" />
        </div>
        {attachmentFile && (
          <p className="text-sm text-muted-foreground mt-1">
            Selected: {attachmentFile.name}
          </p>
        )}
        {errors.attachment && (
          <p className="text-sm text-destructive mt-1">Attachment error</p>
        )}
      </div>

      {/* Order Status */}
      <div>
        <Label htmlFor="orderStatus">Order Status *</Label>
        <Popover open={orderStatusOpen} onOpenChange={setOrderStatusOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={orderStatusOpen}
              className="w-full justify-between mt-2"
            >
              {watch("orderStatus")
                ? availableStatuses.find(
                    (status) => status.value === watch("orderStatus")
                  )?.label || watch("orderStatus")
                : "Select order status"}
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-full p-0">
            <Command>
              <CommandInput placeholder="Search order status..." />
              <CommandList>
                <CommandEmpty>No status found.</CommandEmpty>
                <CommandGroup>
                  {availableStatuses.map((status) => (
                    <CommandItem
                      key={status.value}
                      value={status.value}
                      onSelect={(currentValue) => {
                        setValue(
                          "orderStatus",
                          currentValue === watch("orderStatus")
                            ? ""
                            : currentValue
                        );
                        setOrderStatusOpen(false);
                      }}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          watch("orderStatus") === status.value
                            ? "opacity-100"
                            : "opacity-0"
                        )}
                      />
                      {status.label}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
        {errors.orderStatus && (
          <p className="text-sm text-destructive mt-1">
            {errors.orderStatus.message}
          </p>
        )}
      </div>

      {/* Notes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <Label htmlFor="orderNote">Order Note/Delivery Note</Label>
          <Textarea
            id="orderNote"
            placeholder="Any special instructions for delivery..."
            className="min-h-[80px] mt-2"
            {...register("orderNote")}
          />
          {errors.orderNote && (
            <p className="text-sm text-destructive mt-1">
              {errors.orderNote.message}
            </p>
          )}
        </div>
        <div>
          <Label htmlFor="staffNote">Staff Note</Label>
          <Textarea
            id="staffNote"
            placeholder="Any special instructions for staff..."
            className="min-h-[80px] mt-2"
            {...register("staffNote")}
          />
          {errors.orderNote && (
            <p className="text-sm text-destructive mt-1">
              {errors.orderNote.message}
            </p>
          )}
        </div>

        <div>
          <Label htmlFor="packingNote">Packing Note/Sales Note</Label>
          <Textarea
            id="packingNote"
            placeholder="Special packing instructions..."
            className="min-h-[80px] mt-2"
            {...register("packingNote")}
          />
          {errors.packingNote && (
            <p className="text-sm text-destructive mt-1">
              {errors.packingNote.message}
            </p>
          )}
        </div>

        <div className="md:col-span-3">
          <Label htmlFor="courierNote">Courier Note</Label>
          <Textarea
            id="courierNote"
            placeholder="Note for the courier (e.g., handling instructions, delivery preferences)..."
            className="min-h-[80px] mt-2"
            maxLength={500}
            {...register("courierNote")}
          />
          <p className="text-xs text-muted-foreground mt-1">
            Saved as the order&apos;s courier note and sent with the parcel to
            Steadfast/Pathao. Maximum 500 characters.
          </p>
          {errors.courierNote && (
            <p className="text-sm text-destructive mt-1">
              {errors.courierNote.message}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
