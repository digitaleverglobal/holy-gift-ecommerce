"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Calendar } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

// Validation schema for income
const incomeValidationSchema = z.object({
  income_date: z.date(),
  amount: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, "Invalid amount format")
    .refine(
      (val) => Number.parseFloat(val) > 0,
      "Amount must be greater than 0"
    ),
  purpose: z.number().min(1, "Please select a purpose"),
  income_note: z.string().optional(),
});

type IncomeInput = z.infer<typeof incomeValidationSchema>;

interface Income {
  _id: number;
  income_date: string;
  amount: number;
  purpose: number;
  income_note: string;
  created_at: string;
  updated_at: string;
}

interface IncomePurpose {
  _id: number;
  purpose: string;
  created_at: string;
  updated_at: string;
}

interface EditIncomeDialogProps {
  income: Income | null;
  incomePurposes: IncomePurpose[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: IncomeInput & { _id: number }) => void;
}

export function EditIncomeDialog({
  income,
  incomePurposes,
  open,
  onOpenChange,
  onSubmit,
}: EditIncomeDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<IncomeInput>({
    resolver: zodResolver(incomeValidationSchema),
    defaultValues: {
      income_date: new Date(),
      amount: "",
      purpose: 0,
      income_note: "",
    },
  });

  // Update form when income changes
  useEffect(() => {
    if (income) {
      form.reset({
        income_date: new Date(income.income_date),
        amount: income.amount.toString(),
        purpose: income.purpose,
        income_note: income.income_note || "",
      });
    }
  }, [income, form]);

  const handleSubmit = async (data: IncomeInput) => {
    if (!income) return;

    setIsSubmitting(true);
    try {
      // Prepare data for submission with correct types
      const submitData = {
        ...data,
        _id: income._id,
      };

      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000));
      console.log("Updated income data:", submitData);
      onSubmit(submitData);
    } catch (error) {
      console.error("Error updating income:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!income) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Income</DialogTitle>
          <DialogDescription>
            Update the income information. Changes will be saved immediately.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-6"
          >
            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="income_date"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Income Date *</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={cn(
                              "w-full pl-3 text-left font-normal cursor-pointer",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value ? (
                              format(field.value, "PPP")
                            ) : (
                              <span>Pick a date</span>
                            )}
                            <Calendar className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <CalendarComponent
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) =>
                            date > new Date() || date < new Date("1900-01-01")
                          }
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        {...field}
                        className="cursor-pointer"
                      />
                    </FormControl>
                    <FormDescription>
                      Enter the income amount in USD
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="purpose"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Purpose *</FormLabel>
                  <Select
                    onValueChange={(value) =>
                      field.onChange(Number.parseInt(value))
                    }
                    value={field.value.toString()}
                  >
                    <FormControl>
                      <SelectTrigger className="cursor-pointer">
                        <SelectValue placeholder="Select income purpose" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {incomePurposes.map((purpose) => (
                        <SelectItem
                          key={purpose._id}
                          value={purpose._id.toString()}
                          className="cursor-pointer"
                        >
                          {purpose.purpose}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Choose the category that best describes this income
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="income_note"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Note</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Add any additional details about this income..."
                      className="resize-none cursor-pointer"
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Optional: Add more details about this income
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
                className="cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="cursor-pointer"
              >
                {isSubmitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {isSubmitting ? "Updating..." : "Update Income"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
