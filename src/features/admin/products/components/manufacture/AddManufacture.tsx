"use client";
import { Button } from "@/components/ui/button";
import { PlusIcon } from "lucide-react";
import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Product } from "../../types/products.types";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SelectComboWithSearch } from "@/features/admin/order-management/orders/components/SelectWithSearch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import api from "@/lib/api";
import { toast } from "sonner";

// Zod validation schema
const manufactureFormSchema = z.object({
  inputProducts: z.string().min(1, "Output product is required"),
  outputProduct: z.string().min(1, "Output product is required"),
  inputUnit: z.number().min(0.01, "Input unit must be greater than 0"),
  totalOutput: z.number().min(0.01, "Total output must be greater than 0"),
  status: z.enum(["completed", "pending", "cancelled"]),
  note: z.string().optional(),
});

type ManufactureFormValues = z.infer<typeof manufactureFormSchema>;

const AddManufacture = ({
  finalProducts,
  rawMaterials,
}: {
  rawMaterials: Product[];
  finalProducts: Product[];
}) => {
  const [isOpen, setIsOpen] = useState(false);

  // Convert products to SelectComboWithSearch options
  const rawMaterialOptions = rawMaterials.map((product) => ({
    value: product._id,
    label: product.title,
  }));

  const finalProductOptions = finalProducts.map((product) => ({
    value: product._id,
    label: product.title,
  }));

  const form = useForm<ManufactureFormValues>({
    resolver: zodResolver(manufactureFormSchema),
    defaultValues: {
      inputProducts: "",
      outputProduct: "",
      inputUnit: 0,
      totalOutput: 0,
      status: "pending",
      note: "",
    },
  });

  const inputUnit = form.watch("inputUnit");
  const totalOutput = form.watch("totalOutput");

  // Calculate average output per input unit
  const averageOutputPerUnit =
    inputUnit > 0 && totalOutput > 0
      ? (totalOutput / inputUnit).toFixed(2)
      : "0";

  const onSubmit = async (data: ManufactureFormValues) => {
    try {
      // Validate form data
      if (!data.inputProducts || !data.outputProduct) {
        toast.error("Please select both input and output products");
        return;
      }

      if (data.inputUnit <= 0 || data.totalOutput <= 0) {
        toast.error("Input unit and total output must be greater than 0");
        return;
      }

      // Make API call
      const response = await api.post("/products/manufacture", data);

      // Check for successful response
      if (response.status === 201) {
        toast.success(
          response?.data?.message || "Manufacture record created successfully!"
        );

        // Reset form and close dialog
        setIsOpen(false);
        form.reset();
      } else {
        throw new Error("Failed to create manufacture record");
      }
    } catch (error: any) {
      console.error(
        "Error creating manufacture record:",
        error?.response?.data
      );

      // Extract error message from response or use generic message
      const errorMessage =
        error?.response?.data?.message ||
        "Failed to create manufacture record. Please try again.";
      toast.error(errorMessage);
    }
  };

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      form.reset();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <PlusIcon className="h-4 w-4" />
          Add Manufacture
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add New Manufacture</DialogTitle>
          <DialogDescription>
            Fill in the details to add a new manufacture record.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Input Products (Raw Materials) */}
            <FormField
              control={form.control}
              name="inputProducts"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Input Products (Raw Materials)</FormLabel>
                  <FormControl>
                    <SelectComboWithSearch
                      options={rawMaterialOptions}
                      placeholder="Select raw materials..."
                      value={field.value}
                      onChange={field.onChange}
                      className="w-full"
                      buttonClassName="w-full"
                      popoverClassName="w-full"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Output Product (Final Product) */}
            <FormField
              control={form.control}
              name="outputProduct"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Output Product</FormLabel>
                  <FormControl>
                    <SelectComboWithSearch
                      options={finalProductOptions}
                      placeholder="Select final product..."
                      value={field.value}
                      onChange={field.onChange}
                      className="w-full"
                      buttonClassName="w-full"
                      popoverClassName="w-full"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Input Unit */}
              <FormField
                control={form.control}
                name="inputUnit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Input Unit</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="Enter input quantity"
                        value={field.value}
                        onChange={(e) =>
                          field.onChange(parseFloat(e.target.value) || 0)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Total Output */}
              <FormField
                control={form.control}
                name="totalOutput"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Total Output</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="Enter total output"
                        value={field.value}
                        onChange={(e) =>
                          field.onChange(parseFloat(e.target.value) || 0)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Status Field */}
            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Average Output Display */}
            <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-blue-900">
                  Average Output per Input Unit:
                </span>
                <span className="text-lg font-bold text-blue-700">
                  {averageOutputPerUnit}
                </span>
              </div>
              <p className="text-xs text-blue-600 mt-1">
                This shows how much output is produced per unit of input
              </p>
            </div>

            {/* Note */}
            <FormField
              control={form.control}
              name="note"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Note (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Add any additional notes or comments..."
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Submit Button */}
            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Create Manufacture Record</Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default AddManufacture;
