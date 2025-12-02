"use client";

import { useState, useEffect } from "react";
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
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Loader2, X, MessageSquare, Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { SupportCategoriesResponse } from "@/features/admin/support/types/supportCategoryTypes";
import { supportTicketValidationSchema } from "@/features/admin/support/validations/supportValidation";

type SupportTicketInput = z.infer<typeof supportTicketValidationSchema>;

interface CustomerSupportTicketFormProps {
  onSuccess: () => void;
  supportCategoryResponse: SupportCategoriesResponse;
}

export function CustomerSupportTicketForm({
  onSuccess,
  supportCategoryResponse,
}: CustomerSupportTicketFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const categories = supportCategoryResponse.data.support_ticket_categories;
  const form = useForm<SupportTicketInput>({
    resolver: zodResolver(supportTicketValidationSchema),
    defaultValues: {
      support_category: "",
      title: "",
      customer_name: "",
      customer_number: "",
      customer_email: "",
      description: "",
      status: "pending",
      priority: "low",
    },
  });

  // Clean up object URLs when component unmounts
  useEffect(() => {
    return () => {
      files.forEach((file) => URL.revokeObjectURL(URL.createObjectURL(file)));
    };
  }, [files]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = event.target.files;
    if (selectedFiles) {
      const newFiles = Array.from(selectedFiles).filter((file) =>
        file.type.startsWith("image/")
      );
      if (selectedFiles.length > newFiles.length) {
        console.error("Only image files are allowed");
      }
      setFiles((prev) => [...prev, ...newFiles]);
      event.target.value = "";
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => {
      const newFiles = prev.filter((_, i) => i !== index);
      URL.revokeObjectURL(URL.createObjectURL(prev[index]));
      return newFiles;
    });
  };

  const handleSubmit = async (data: SupportTicketInput) => {
    setIsSubmitting(true);
    try {
      // Prepare FormData to send files directly to the API
      const formData = new FormData();

      // Add all form fields
      formData.append("support_category", data.support_category);
      formData.append("title", data.title);
      formData.append("customer_name", data.customer_name);
      formData.append("customer_number", data.customer_number);
      formData.append("customer_email", data.customer_email);
      formData.append("description", data.description);
      formData.append("status", data.status);
      formData.append("priority", data.priority);

      // Add files directly to FormData
      files.forEach((file) => {
        formData.append("attachments", file);
      });

      // Send FormData to backend API (server will handle upload to DigitalOcean Spaces)
      const response = await fetch("/api/admin/supports", {
        method: "POST",
        body: formData, // Send FormData directly (don't set Content-Type header)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error?.message || "Failed to create support ticket"
        );
      }

      // Reset form and files on success
      form.reset();
      setFiles([]);
      onSuccess();
    } catch (error: any) {
      console.error("Failed to create support ticket", error);
      // Set an error message in the form
      form.setError("root", {
        message: error.message || "Failed to submit ticket. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    files.forEach((file) => URL.revokeObjectURL(URL.createObjectURL(file)));
    form.reset();
    setFiles([]);
  };

  return (
    <div className="w-full mx-auto p-4 sm:p-6 bg-background rounded-lg border border-slate-300 backdrop-blur-sm">
      <div className="text-center mb-4 sm:mb-6">
        <div className="flex justify-center mb-3 sm:mb-4">
          <div className="p-2 sm:p-3 bg-primary/10 rounded-full">
            <MessageSquare className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
          </div>
        </div>
        <h2 className="text-xl sm:text-2xl font-semibold">Send us a Message</h2>
        <p className="text-sm sm:text-base text-muted-foreground mt-2">
          We're here to help! Describe your issue and we'll get back to you
          soon.
        </p>
      </div>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(handleSubmit)}
          className="space-y-4 sm:space-y-6"
        >
          <div className="grid gap-3 sm:gap-4 sm:grid-cols-2 items-start">
            <FormField
              control={form.control}
              name="support_category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm sm:text-base">
                    Category *
                  </FormLabel>
                  <Popover open={categoryOpen} onOpenChange={setCategoryOpen}>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={categoryOpen}
                          className="bg-background w-full h-10 sm:h-11 justify-between hover:bg-background"
                        >
                          {field.value
                            ? categories.find(
                                (category) => category._id === field.value
                              )?.category_name
                            : "Select a category..."}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0">
                      <Command>
                        <CommandInput placeholder="Search category..." />
                        <CommandEmpty>No category found.</CommandEmpty>
                        <CommandGroup>
                          {categories.map((category) => (
                            <CommandItem
                              key={category._id}
                              value={category.category_name}
                              onSelect={() => {
                                field.onChange(category._id);
                                setCategoryOpen(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  field.value === category._id
                                    ? "opacity-100"
                                    : "opacity-0"
                                )}
                              />
                              {category.category_name}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="customer_number"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm sm:text-base">
                    Phone Number *
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder="+880 1XXXXXXXXX"
                      className="bg-background h-10 sm:h-11"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm sm:text-base">
                  Subject *
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder="Brief description of your issue"
                    className="bg-background h-10 sm:h-11"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid gap-3 sm:gap-4 sm:grid-cols-2 items-start">
            <FormField
              control={form.control}
              name="customer_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm sm:text-base">
                    Your Name *
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Full name"
                      className="bg-background h-10 sm:h-11"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="customer_email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm sm:text-base">
                    Email *
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder="your@email.com"
                      className="bg-background h-10 sm:h-11"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm sm:text-base">
                  Message *
                </FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Please describe your issue or question in detail..."
                    className="resize-none bg-background min-h-[100px] sm:min-h-[120px]"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="space-y-2 sm:space-y-3">
            <FormLabel className="text-sm sm:text-base">
              Attachments (Optional)
            </FormLabel>
            <div className="flex gap-2">
              <Input
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileChange}
                className="bg-background file:bg-primary file:text-primary-foreground file:border-0 file:rounded-md file:px-2 file:py-1 sm:file:px-3 text-sm"
                id="file-input"
              />
            </div>
            {files.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-3">
                {files.map((file, index) => (
                  <div key={index} className="relative group">
                    <img
                      src={URL.createObjectURL(file)}
                      alt={file.name}
                      className="w-full h-16 sm:h-20 object-cover rounded-lg border"
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      className="absolute -top-1 -right-1 sm:-top-2 sm:-right-2 h-5 w-5 sm:h-6 sm:w-6 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => removeFile(index)}
                    >
                      <X className="h-2 w-2 sm:h-3 sm:w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
            <p className="text-xs sm:text-sm text-muted-foreground">
              You can attach screenshots to help us understand your issue
              better.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row justify-end gap-2 sm:gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
              disabled={isSubmitting}
              className="w-full sm:w-auto order-2 sm:order-1"
            >
              Reset
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="hover:bg-amber-700 transition-all w-full sm:w-auto order-1 sm:order-2"
            >
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              {isSubmitting ? "Submitting..." : "Submit"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
