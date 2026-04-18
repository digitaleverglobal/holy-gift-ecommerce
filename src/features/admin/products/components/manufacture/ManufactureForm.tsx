"use client";
import { Button } from "@/components/ui/button";
import { PlusIcon, EditIcon, Trash2, Plus } from "lucide-react";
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
import { useForm, useFieldArray } from "react-hook-form";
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
import { IProductVariant } from "../../types/products.types";

// Zod validation schema
const manufactureFormSchema = z.object({
  inputProducts: z
    .array(
      z.object({
        productVariant: z.string().min(1, "Product variant is required"),
        quantity: z.number().min(0.01, "Quantity must be greater than 0"),
      })
    )
    .min(1, "At least one input product is required"),
  outputProductVariant: z.string().min(1, "Output product variant is required"),
  totalOutput: z.number().min(0.01, "Total output must be greater than 0"),
  status: z.enum(["completed", "pending", "cancelled"]),
  note: z.string().optional(),
});

type ManufactureFormValues = z.infer<typeof manufactureFormSchema>;

interface ManufactureFormProps {
  finalProductVariants: IProductVariant[];
  rawMaterialVariants: IProductVariant[];
  manufacture?: IManufacture;
  trigger?: React.ReactNode;
  disabled?: boolean;
}

const ManufactureForm = ({
  finalProductVariants,
  rawMaterialVariants,
  manufacture,
  trigger,
  disabled = false,
}: ManufactureFormProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const router = useRouter();
  const isEditMode = Boolean(manufacture);

  // Convert product variants to SelectComboWithSearch options
  const rawMaterialOptions = rawMaterialVariants.map((variant) => {
    const productTitle =
      typeof variant.product_id === "object" && variant.product_id?.title
        ? variant.product_id.title
        : "Unknown Product";
    return {
      value: variant._id,
      label: `${productTitle} (Stock: ${variant.stock} ${variant.product_unit})`,
      sku: variant.SKU,
    };
  });

  const finalProductOptions = finalProductVariants.map((variant) => {
    const productTitle =
      typeof variant.product_id === "object" && variant.product_id?.title
        ? variant.product_id.title
        : "Unknown Product";
    return {
      value: variant._id,
      label: `${productTitle} (Stock: ${variant.stock} ${variant.product_unit})`,
      sku: variant.SKU,
    };
  });

  const form = useForm<ManufactureFormValues>({
    resolver: zodResolver(manufactureFormSchema),
    defaultValues: {
      inputProducts: manufacture?.inputProducts
        ? manufacture.inputProducts.map((ip: any) => ({
            productVariant:
              typeof ip.productVariant === "string"
                ? ip.productVariant
                : ip.productVariant._id,
            quantity: ip.quantity,
          }))
        : [{ productVariant: "", quantity: "" as any }],
      outputProductVariant: manufacture?.outputProductVariant || "",
      totalOutput: manufacture?.totalOutput || ("" as any),
      status: manufacture?.status || "pending",
      note: manufacture?.note || "",
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "inputProducts",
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
        inputProducts: manufacture.inputProducts
          ? manufacture.inputProducts.map((ip: any) => ({
              productVariant:
                typeof ip.productVariant === "string"
                  ? ip.productVariant
                  : ip.productVariant._id,
              quantity: ip.quantity,
            }))
          : [{ productVariant: "", quantity: 0 }],
        outputProductVariant: manufacture.outputProductVariant,
        totalOutput: manufacture.totalOutput,
        status: manufacture.status,
        note: manufacture.note || "",
      });
    }
  }, [manufacture, isOpen, form]);

  const totalOutput = form.watch("totalOutput");
  const inputProducts = form.watch("inputProducts");

  // Calculate total input units
  const totalInputUnits = inputProducts.reduce(
    (sum, item) => sum + (item.quantity || 0),
    0
  );

  // Calculate average output per input unit
  const averageOutputPerUnit =
    totalInputUnits > 0 && totalOutput > 0
      ? (totalOutput / totalInputUnits).toFixed(2)
      : "0";

  // Calculate original efficiency for edit mode
  const originalEfficiency = manufacture?.inputProducts
    ? (() => {
        const originalTotalInput = manufacture.inputProducts.reduce(
          (sum: number, item: any) => sum + (item.quantity || 0),
          0
        );
        return originalTotalInput > 0 && manufacture.totalOutput > 0
          ? (manufacture.totalOutput / originalTotalInput).toFixed(2)
          : "0";
      })()
    : "0";

  const onSubmit = async (data: ManufactureFormValues) => {
    try {
      setIsLoading(true);

      // Validate form data
      if (!data.inputProducts || data.inputProducts.length === 0) {
        toast.error("Please add at least one input product variant");
        return;
      }

      if (!data.outputProductVariant) {
        toast.error("Please select an output product variant");
        return;
      }

      if (data.totalOutput <= 0) {
        toast.error("Total output must be greater than 0");
        return;
      }

      // Validate all input products have valid data
      for (const input of data.inputProducts) {
        if (!input.productVariant || input.quantity <= 0) {
          toast.error(
            "All input product variants must have valid selection and quantity"
          );
          return;
        }
      }

      // Prepare request data
      const requestData = {
        ...data,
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
            inputProducts: [{ productVariant: "", quantity: "" as any }],
            outputProductVariant: "",
            totalOutput: "" as any,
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
        `Failed to ${
          isEditMode ? "update" : "create"
        } manufacture record. Please try again.`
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
          inputProducts: manufacture.inputProducts
            ? manufacture.inputProducts.map((ip: any) => ({
                productVariant:
                  typeof ip.productVariant === "string"
                    ? ip.productVariant
                    : ip.productVariant._id,
                quantity: ip.quantity,
              }))
            : [{ productVariant: "", quantity: "" as any }],
          outputProductVariant: manufacture.outputProductVariant,
          totalOutput: manufacture.totalOutput,
          status: manufacture.status,
          note: manufacture.note || "",
        });
      } else {
        // Clear form when closing without saving in add mode
        form.reset({
          inputProducts: [{ productVariant: "", quantity: "" as any }],
          outputProductVariant: "",
          totalOutput: "" as any,
          status: "pending",
          note: "",
        });
      }
    }
  };

  // Get selected product variant details for display
  const selectedOutputVariant = finalProductVariants.find(
    (variant) => variant._id === form.watch("outputProductVariant")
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
            {/* Input Products (Raw Materials) - Dynamic Array */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <FormLabel className="text-sm sm:text-base">
                  Input Products (Raw Materials) *
                </FormLabel>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    append({ productVariant: "", quantity: "" as any })
                  }
                  disabled={isLoading}
                  className="gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Add Product
                </Button>
              </div>

              {fields.map((field, index) => (
                <div key={field.id} className="flex gap-2 items-start">
                  <div className="flex-1 space-y-2">
                    <FormField
                      control={form.control}
                      name={`inputProducts.${index}.productVariant`}
                      render={({ field }) => (
                        <FormItem className="flex-1">
                          <FormControl>
                            <SelectComboWithSearch
                              options={rawMaterialOptions}
                              placeholder="Select raw material variant..."
                              value={field.value}
                              onChange={field.onChange}
                              className="w-full"
                              buttonClassName="w-full text-sm sm:text-base justify-start items-start grid grid-cols-1 truncate"
                              popoverClassName="w-full max-w-[calc(100vw-2rem)] sm:max-w-none"
                              disabled={isLoading}
                            />
                          </FormControl>
                          <FormMessage className="text-xs sm:text-sm" />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name={`inputProducts.${index}.quantity`}
                      render={({ field }) => (
                        <FormItem className="flex-1">
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              min="0.01"
                              placeholder="Quantity"
                              value={field.value || ""}
                              onChange={(e) =>
                                field.onChange(
                                  e.target.value === ""
                                    ? ""
                                    : parseFloat(e.target.value)
                                )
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

                  {fields.length > 1 && (
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      onClick={() => remove(index)}
                      disabled={isLoading}
                      className="mt-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}

              <div className="text-xs text-muted-foreground">
                Total Input Units: {totalInputUnits.toFixed(2)}
              </div>
            </div>

            {/* Output Product Variant (Final Product) */}
            <FormField
              control={form.control}
              name="outputProductVariant"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm sm:text-base">
                    Output Product Variant *
                  </FormLabel>
                  <FormControl>
                    <SelectComboWithSearch
                      options={finalProductOptions}
                      placeholder="Select final product variant..."
                      value={field.value}
                      onChange={field.onChange}
                      className="w-full overflow-hidden"
                      buttonClassName="w-full text-sm sm:text-base grid grid-cols-1 truncate"
                      popoverClassName="w-full max-w-[calc(100vw-2rem)] truncate overflow-hidden sm:max-w-none"
                      disabled={isLoading}
                    />
                  </FormControl>
                  {selectedOutputVariant && (
                    <div className="text-xs text-muted-foreground mt-1">
                      {typeof selectedOutputVariant.product_id === "object" &&
                        selectedOutputVariant.product_id?.title && (
                          <div className="font-medium">
                            {selectedOutputVariant.product_id.title}
                          </div>
                        )}
                      SKU: {selectedOutputVariant.SKU} | Unit:{" "}
                      {selectedOutputVariant.product_unit} | Stock:{" "}
                      {selectedOutputVariant.stock}
                    </div>
                  )}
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
                      value={field.value || ""}
                      onChange={(e) =>
                        field.onChange(
                          e.target.value === ""
                            ? ""
                            : parseFloat(e.target.value)
                        )
                      }
                      className="text-sm sm:text-base"
                      disabled={isLoading}
                    />
                  </FormControl>
                  <FormMessage className="text-xs sm:text-sm" />
                </FormItem>
              )}
            />

            {/* Efficiency Display */}
            {totalInputUnits > 0 && totalOutput > 0 && (
              <div className="p-3 bg-muted rounded-md">
                <p className="text-sm text-muted-foreground">
                  Average Output per Input Unit:{" "}
                  <span className="font-semibold text-foreground">
                    {averageOutputPerUnit}
                  </span>
                </p>
              </div>
            )}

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
                        {originalEfficiency}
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
