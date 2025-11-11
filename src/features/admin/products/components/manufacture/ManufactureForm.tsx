"use client";
import { Button } from "@/components/ui/button";
import { PlusIcon, EditIcon } from "lucide-react";
import React, { useState, useEffect } from "react";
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
import { IManufacture } from "./ManufacturingTable";
import { useRouter } from "next/navigation";

// Zod validation schema
const manufactureFormSchema = z.object({
  inputProducts: z.string().min(1, "Input product is required"),
  outputProduct: z.string().min(1, "Output product is required"),
  inputUnit: z.number().min(0.01, "Input unit must be greater than 0"),
  totalOutput: z.number().min(0.01, "Total output must be greater than 0"),
  status: z.enum(["completed", "pending", "cancelled"]),
  note: z.string().optional(),
});

type ManufactureFormValues = z.infer<typeof manufactureFormSchema>;

interface ManufactureFormProps {
  finalProducts: Product[];
  rawMaterials: Product[];
  manufacture?: IManufacture;
  trigger?: React.ReactNode;
  disabled?: boolean;
}

const ManufactureForm = ({
  finalProducts,
  rawMaterials,
  manufacture,
  trigger,
  disabled = false,
}: ManufactureFormProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const router = useRouter();
  const isEditMode = Boolean(manufacture);

  // Convert products to SelectComboWithSearch options
  const rawMaterialOptions = rawMaterials.map((product) => ({
    value: product._id,
    label: product.title,
    sku: product.SKU,
  }));

  const finalProductOptions = finalProducts.map((product) => ({
    value: product._id,
    label: product.title,
    sku: product.SKU,
  }));

  const form = useForm<ManufactureFormValues>({
    resolver: zodResolver(manufactureFormSchema),
    defaultValues: {
      inputProducts: manufacture?.inputProducts || "",
      outputProduct: manufacture?.outputProduct || "",
      inputUnit: manufacture?.inputUnit || 0,
      totalOutput: manufacture?.totalOutput || 0,
      status: manufacture?.status || "pending",
      note: manufacture?.note || "",
    },
  });

  // API Error Handler
  const handleApiError = (error: any, defaultMessage: string) => {
    console.error("Manufacture Form API Error:", error);

    if (error?.message) {
      toast.error(error.message);
    } else if (error?.response?.data?.error) {
      toast.error(error.response.data.error);
    } else if (error?.response?.data?.message) {
      toast.error(error.response.data.message);
    } else {
      toast.error(defaultMessage);
    }
  };

  // API Success Handler
  const handleApiSuccess = (message: string) => {
    toast.success(message);
    setIsOpen(false);
    router.refresh();
  };

  // Update form when manufacture data changes
  useEffect(() => {
    if (manufacture && isOpen) {
      form.reset({
        inputProducts: manufacture.inputProducts,
        outputProduct: manufacture.outputProduct,
        inputUnit: manufacture.inputUnit,
        totalOutput: manufacture.totalOutput,
        status: manufacture.status,
        note: manufacture.note || "",
      });
    }
  }, [manufacture, isOpen, form]);

  const inputUnit = form.watch("inputUnit");
  const totalOutput = form.watch("totalOutput");

  // Calculate average output per input unit
  const averageOutputPerUnit =
    inputUnit > 0 && totalOutput > 0
      ? (totalOutput / inputUnit).toFixed(2)
      : "0";

  const onSubmit = async (data: ManufactureFormValues) => {
    try {
      setIsLoading(true);

      // Validate form data
      if (!data.inputProducts || !data.outputProduct) {
        toast.error("Please select both input and output products");
        return;
      }

      if (data.inputUnit <= 0 || data.totalOutput <= 0) {
        toast.error("Input unit and total output must be greater than 0");
        return;
      }

      // Prepare request data with calculated efficiency
      const requestData = {
        ...data,
        averageOutputPerUnit: inputUnit > 0 ? totalOutput / inputUnit : 0,
      };

      let response;

      if (isEditMode) {
        // Update existing manufacture record
        response = await api.patch(
          `/products/manufacture/${manufacture?._id}`,
          requestData
        );

        if (response.status === 200) {
          handleApiSuccess("Manufacture record updated successfully!");
        } else {
          throw new Error("Failed to update manufacture record");
        }
      } else {
        // Create new manufacture record
        response = await api.post("/products/manufacture", requestData);

        if (response.status === 201) {
          handleApiSuccess("Manufacture record created successfully!");
          // Reset form after successful creation
          form.reset({
            inputProducts: "",
            outputProduct: "",
            inputUnit: 0,
            totalOutput: 0,
            status: "pending",
            note: "",
          });
        } else {
          throw new Error("Failed to create manufacture record");
        }
      }
    } catch (error: any) {
      handleApiError(
        error,
        `Failed to ${isEditMode ? "update" : "create"} manufacture record. Please try again.`
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenChange = (open: boolean) => {
    if (disabled) return;

    setIsOpen(open);
    if (!open) {
      // Reset form when closing
      if (isEditMode && manufacture) {
        // Reset to original values when closing without saving in edit mode
        form.reset({
          inputProducts: manufacture.inputProducts,
          outputProduct: manufacture.outputProduct,
          inputUnit: manufacture.inputUnit,
          totalOutput: manufacture.totalOutput,
          status: manufacture.status,
          note: manufacture.note || "",
        });
      } else {
        // Clear form when closing without saving in add mode
        form.reset({
          inputProducts: "",
          outputProduct: "",
          inputUnit: 0,
          totalOutput: 0,
          status: "pending",
          note: "",
        });
      }
    }
  };

  // Get selected product details for display
  const selectedInputProduct = rawMaterials.find(
    (product) => product._id === form.watch("inputProducts")
  );

  const selectedOutputProduct = finalProducts.find(
    (product) => product._id === form.watch("outputProduct")
  );

  // Default trigger buttons
  const defaultTrigger = isEditMode ? (
    <Button
      variant="ghost"
      size="sm"
      className="w-full gap-2 justify-start"
      disabled={disabled}
    >
      <EditIcon className="h-4 w-4 mr-2" />
      Edit
    </Button>
  ) : (
    <Button className="gap-2" disabled={disabled}>
      <PlusIcon className="h-4 w-4" />
      Add Manufacture
    </Button>
  );

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger || defaultTrigger}</DialogTrigger>
      <DialogContent className="max-w-2xl w-[95vw] sm:w-full mx-auto max-h-[90vh] overflow-y-auto">
        <DialogHeader className="px-1 sm:px-0">
          <DialogTitle className="text-lg sm:text-xl font-semibold break-words line-clamp-2">
            {isEditMode ? "Edit Manufacture Record" : "Add New Manufacture"}
          </DialogTitle>
          <DialogDescription className="text-sm sm:text-base break-words mt-2">
            {isEditMode
              ? "Update the details of this manufacture record."
              : "Fill in the details to add a new manufacture record."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4 sm:space-y-6 px-1 sm:px-0"
          >
            {/* Input Products (Raw Materials) */}
            <FormField
              control={form.control}
              name="inputProducts"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm sm:text-base">
                    Input Products (Raw Materials) *
                  </FormLabel>
                  <FormControl>
                    <SelectComboWithSearch
                      options={rawMaterialOptions}
                      placeholder="Select raw materials..."
                      value={field.value}
                      onChange={field.onChange}
                      className="w-full"
                      buttonClassName="w-full text-sm sm:text-base justify-start items-start grid grid-cols-1 truncate"
                      popoverClassName="w-full max-w-[calc(100vw-2rem)] sm:max-w-none"
                      disabled={isLoading}
                    />
                  </FormControl>
                  {selectedInputProduct && (
                    <div className="text-xs text-muted-foreground mt-1">
                      SKU: {selectedInputProduct.SKU}
                    </div>
                  )}
                  <FormMessage className="text-xs sm:text-sm" />
                </FormItem>
              )}
            />

            {/* Output Product (Final Product) */}
            <FormField
              control={form.control}
              name="outputProduct"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm sm:text-base">
                    Output Product *
                  </FormLabel>
                  <FormControl>
                    <SelectComboWithSearch
                      options={finalProductOptions}
                      placeholder="Select final product..."
                      value={field.value}
                      onChange={field.onChange}
                      className="w-full overflow-hidden"
                      buttonClassName="w-full text-sm sm:text-base grid grid-cols-1 truncate"
                      popoverClassName="w-full max-w-[calc(100vw-2rem)] truncate overflow-hidden sm:max-w-none"
                      disabled={isLoading}
                    />
                  </FormControl>
                  {selectedOutputProduct && (
                    <div className="text-xs text-muted-foreground mt-1">
                      SKU: {selectedOutputProduct.SKU}
                    </div>
                  )}
                  <FormMessage className="text-xs sm:text-sm" />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              {/* Input Unit */}
              <FormField
                control={form.control}
                name="inputUnit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm sm:text-base">
                      Input Unit *
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        min="0.01"
                        placeholder="Enter input quantity"
                        value={field.value}
                        onChange={(e) =>
                          field.onChange(parseFloat(e.target.value) || 0)
                        }
                        className="text-sm sm:text-base"
                        disabled={isLoading}
                      />
                    </FormControl>
                    <FormMessage className="text-xs sm:text-sm" />
                  </FormItem>
                )}
              />

              {/* Total Output */}
              <FormField
                control={form.control}
                name="totalOutput"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm sm:text-base">
                      Total Output *
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        min="0.01"
                        placeholder="Enter total output"
                        value={field.value}
                        onChange={(e) =>
                          field.onChange(parseFloat(e.target.value) || 0)
                        }
                        className="text-sm sm:text-base"
                        disabled={isLoading}
                      />
                    </FormControl>
                    <FormMessage className="text-xs sm:text-sm" />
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
                  <FormLabel className="text-sm sm:text-base">
                    Status *
                  </FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                    disabled={isLoading}
                  >
                    <FormControl>
                      <SelectTrigger className="text-sm sm:text-base">
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="text-sm sm:text-base">
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage className="text-xs sm:text-sm" />
                </FormItem>
              )}
            />

            {/* Efficiency Metrics */}
            <div
              className={`p-3 rounded-lg border ${
                isEditMode
                  ? "grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4"
                  : "bg-blue-50 border-blue-200"
              }`}
            >
              {isEditMode ? (
                <>
                  {/* Current Average Output Display */}
                  <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="flex justify-between items-center flex-wrap gap-2">
                      <span className="text-xs sm:text-sm font-medium text-blue-900 break-words">
                        Current Efficiency:
                      </span>
                      <span className="text-base sm:text-lg font-bold text-blue-700 whitespace-nowrap">
                        {averageOutputPerUnit}
                      </span>
                    </div>
                    <p className="text-xs text-blue-600 mt-1">
                      Output per input unit
                    </p>
                  </div>

                  {/* Original Average Output Display */}
                  <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <div className="flex justify-between items-center flex-wrap gap-2">
                      <span className="text-xs sm:text-sm font-medium text-gray-900 break-words">
                        Original Efficiency:
                      </span>
                      <span className="text-base sm:text-lg font-bold text-gray-700 whitespace-nowrap">
                        {manufacture?.averageOutputPerUnit.toFixed(2)}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 mt-1">
                      Previous calculation
                    </p>
                  </div>
                </>
              ) : (
                /* Single efficiency display for add mode */
                <div className="flex justify-between items-start sm:items-center flex-col sm:flex-row gap-2 sm:gap-4">
                  <div className="flex-1">
                    <span className="text-sm font-medium text-blue-900 break-words">
                      Average Output per Input Unit:
                    </span>
                    <p className="text-xs text-blue-600 mt-1 break-words">
                      This shows how much output is produced per unit of input
                    </p>
                  </div>
                  <span className="text-lg font-bold text-blue-700 whitespace-nowrap sm:self-center">
                    {averageOutputPerUnit}
                  </span>
                </div>
              )}
            </div>

            {/* Note */}
            <FormField
              control={form.control}
              name="note"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm sm:text-base">
                    Note (Optional)
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Add any additional notes or comments..."
                      className="resize-none text-sm sm:text-base min-h-[80px] sm:min-h-[100px]"
                      {...field}
                      disabled={isLoading}
                    />
                  </FormControl>
                  <FormMessage className="text-xs sm:text-sm" />
                </FormItem>
              )}
            />

            {/* Submit Button */}
            <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsOpen(false)}
                disabled={isLoading}
                className="w-full sm:w-auto order-2 sm:order-1"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isLoading}
                className="w-full sm:w-auto order-1 sm:order-2"
              >
                {isLoading
                  ? `${isEditMode ? "Updating..." : "Creating..."}`
                  : `${isEditMode ? "Update" : "Create"} Manufacture Record`}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default ManufactureForm;
