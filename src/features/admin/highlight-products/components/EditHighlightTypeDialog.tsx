"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { IHighlightProductType } from "../types";

interface EditHighlightTypeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  highlightType: IHighlightProductType;
}

const formSchema = z.object({
  title: z.string().min(2, "Title must be at least 2 characters"),
  title_color: z.string().min(1, "Please select a color"),
  display_order: z.number().min(1, "Display order must be at least 1"),
  status: z.enum(["active", "inactive"]),
  max_products: z
    .number()
    .min(1, "Max products must be at least 1")
    .max(10, "Max products cannot exceed 10"),
});

type FormValues = z.infer<typeof formSchema>;

const tailwindColorOptions = [
  { value: "text-red-600", label: "Red", color: "text-red-600" },
  { value: "text-blue-600", label: "Blue", color: "text-blue-600" },
  { value: "text-green-600", label: "Green", color: "text-green-600" },
  { value: "text-yellow-600", label: "Yellow", color: "text-yellow-600" },
  { value: "text-purple-600", label: "Purple", color: "text-purple-600" },
  { value: "text-pink-600", label: "Pink", color: "text-pink-600" },
  { value: "text-indigo-600", label: "Indigo", color: "text-indigo-600" },
  { value: "text-gray-600", label: "Gray", color: "text-gray-600" },
];

export function EditHighlightTypeDialog({
  open,
  onOpenChange,
  highlightType,
}: EditHighlightTypeDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: highlightType.title,
      title_color: highlightType.title_color,
      display_order: highlightType.display_order,
      status: highlightType.status,
      max_products: highlightType.max_products,
    },
  });

  const onSubmit = async (data: FormValues) => {
    setIsLoading(true);
    try {
      const response = await fetch(
        `/api/admin/highlight-product-types/${highlightType._id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      );

      const result = await response.json();

      if (!result.status) {
        toast.error(result.message || "Failed to update highlight type");
        return;
      }

      toast.success("Highlight type updated successfully");
      onOpenChange(false);
      router.refresh();
    } catch (error) {
      console.error("Error updating highlight type:", error);
      toast.error("Failed to update highlight type");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Edit Highlight Type</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., FLASH SALE TODAY" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="title_color"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title Color</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select color" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {tailwindColorOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          <div className="flex items-center gap-2">
                            <span className={`${option.color} font-semibold`}>
                              ●
                            </span>
                            {option.label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="display_order"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Display Order</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={1}
                        {...field}
                        onChange={(e) =>
                          field.onChange(parseInt(e.target.value) || 1)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="max_products"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Max Products</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={1}
                        max={10}
                        {...field}
                        onChange={(e) =>
                          field.onChange(parseInt(e.target.value) || 3)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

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
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end space-x-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? "Updating..." : "Update"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
