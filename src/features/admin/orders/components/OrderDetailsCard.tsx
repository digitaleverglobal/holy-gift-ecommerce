"use client";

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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Upload } from "lucide-react";
import { OrderFormData } from "../types/order-form";
import { ORDER_STATUSES } from "../constants/order-constants";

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
            {...register("attachment")}
          />
          <Upload className="h-4 w-4 text-muted-foreground" />
        </div>
        {errors.attachment && (
          <p className="text-sm text-destructive mt-1">Attachment error</p>
        )}
      </div>

      {/* Order Status */}
      <div>
        <Label htmlFor="orderStatus">Order Status *</Label>
        <Select
          onValueChange={(value) => setValue("orderStatus", value)}
          defaultValue={watch("orderStatus")}
        >
          <SelectTrigger className="mt-2">
            <SelectValue placeholder="Select order status" />
          </SelectTrigger>
          <SelectContent>
            {ORDER_STATUSES.map((status) => (
              <SelectItem key={status.value} value={status.value}>
                {status.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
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
      </div>
    </div>
  );
}
