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
import { Loader2, Upload, X } from "lucide-react";
import { SupportTicket, updateSupportTicket } from "../lib/api/support-tickets";
import {
  getSupportCategories,
  SupportCategory,
} from "../lib/api/support-categories";
import { toast } from "sonner";

// Cloudinary upload function
export const uploadToCloudinary = async (file: File): Promise<string> => {
  const formData = new FormData();
  formData.append("file", file);
  formData.append(
    "upload_preset",
    process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || "your_upload_preset"
  );

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`,
    {
      method: "POST",
      body: formData,
    }
  );

  if (!response.ok) {
    throw new Error("Failed to upload image");
  }

  const data = await response.json();
  return data.secure_url;
};

// Cloudinary delete function
export const deleteFromCloudinary = async (publicId: string): Promise<void> => {
  const response = await fetch("/api/cloudinary/delete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ publicId }),
  });

  if (!response.ok) {
    throw new Error("Failed to delete image from Cloudinary");
  }
};

// Validation schema
const updateTicketValidationSchema = z.object({
  support_category: z.string().min(1, "Please select a category"),
  title: z
    .string()
    .min(1, "Title is required")
    .max(200, "Title must be less than 200 characters"),
  customer_name: z.string().min(1, "Customer name is required"),
  customer_number: z.string().min(1, "Customer number is required"),
  customer_email: z.string().email("Invalid email address"),
  description: z.string().min(1, "Description is required"),
  status: z.enum(["pending", "inprogress", "resolved", "closed"]),
  priority: z.enum(["low", "medium", "high"]),
});

type UpdateTicketInput = z.infer<typeof updateTicketValidationSchema>;

interface EditSupportTicketDialogProps {
  ticket: SupportTicket | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function EditSupportTicketDialog({
  ticket,
  open,
  onOpenChange,
  onSuccess,
}: EditSupportTicketDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [categories, setCategories] = useState<SupportCategory[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [existingUrls, setExistingUrls] = useState<string[]>([]);

  const form = useForm<UpdateTicketInput>({
    resolver: zodResolver(updateTicketValidationSchema),
    defaultValues: {
      support_category: "",
      title: "",
      customer_name: "",
      customer_number: "",
      customer_email: "",
      description: "",
      status: "pending",
      priority: "medium",
    },
  });

  // Fetch categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await getSupportCategories({ status: "active" });
        setCategories(response.data.support_ticket_categories);
      } catch (error) {
        console.error("Failed to fetch categories:", error);
        toast.error("Failed to fetch support categories");
      }
    };

    if (open) {
      fetchCategories();
    }
  }, [open]);

  // Update form and existing URLs when ticket changes
  useEffect(() => {
    if (ticket) {
      form.reset({
        support_category: ticket.support_category._id,
        title: ticket.title,
        customer_name: ticket.customer_name,
        customer_number: ticket.customer_number,
        customer_email: ticket.customer_email,
        description: ticket.description,
        priority: ticket.priority,
        status: ticket.status,
      });
      setExistingUrls(ticket.attachments || []);
      setFiles([]);
    }
  }, [ticket, form]);

  // Clean up object URLs when dialog closes or files change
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
        toast.error("Only image files are allowed");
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

  const removeExistingUrl = async (index: number) => {
    const url = existingUrls[index];
    try {
      // Extract public ID from Cloudinary URL
      const publicId = url.split("/").pop()?.split(".")[0];
      if (publicId) {
        await deleteFromCloudinary(publicId);
      }
      setExistingUrls((prev) => prev.filter((_, i) => i !== index));
    } catch (error) {
      toast.error("Failed to delete image from Cloudinary");
    }
  };

  const handleSubmit = async (data: UpdateTicketInput) => {
    if (!ticket) return;

    setIsSubmitting(true);
    try {
      // Upload new files to Cloudinary
      const uploadPromises = files.map((file) => uploadToCloudinary(file));
      const newAttachmentUrls = await Promise.all(uploadPromises);

      // Combine existing URLs (not removed) with new URLs
      const allAttachments = [...existingUrls, ...newAttachmentUrls];

      // Include attachments in the payload
      const payload = {
        ...data,
        attachments: allAttachments,
      };

      await updateSupportTicket(ticket.id, payload);
      form.reset();
      setFiles([]);
      setExistingUrls([]);
      onSuccess();
    } catch (error: any) {
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Failed to update support ticket"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      files.forEach((file) => URL.revokeObjectURL(URL.createObjectURL(file)));
      form.reset();
      setFiles([]);
      setExistingUrls([]);
    }
    onOpenChange(newOpen);
  };

  if (!ticket) return null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="min-w-1/2 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Support Ticket</DialogTitle>
          <DialogDescription>
            Update ticket #{ticket.ticket_number} information.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-4"
          >
            <div className="grid gap-4 md:grid-cols-2 items-start">
              <FormField
                control={form.control}
                name="support_category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {categories.map((category) => (
                          <SelectItem key={category._id} value={category._id}>
                            {category.category_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select priority" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                      </SelectContent>
                    </Select>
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
                  <FormLabel>Title *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Brief description of the issue"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid gap-4 md:grid-cols-3 items-start">
              <FormField
                control={form.control}
                name="customer_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Customer Name *</FormLabel>
                    <FormControl>
                      <Input placeholder="John Doe" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="customer_number"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number *</FormLabel>
                    <FormControl>
                      <Input placeholder="+1234567890" {...field} />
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
                    <FormLabel>Email *</FormLabel>
                    <FormControl>
                      <Input placeholder="john@example.com" {...field} />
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
                  <FormLabel>Description *</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Detailed description of the issue..."
                      className="resize-none"
                      rows={4}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-2">
              <FormLabel>Attachments</FormLabel>
              <div className="flex gap-2">
                <Input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileChange}
                  className="max-w-sm"
                  id="file-input"
                />
                <Button
                  type="button"
                  onClick={() => document.getElementById("file-input")?.click()}
                  size="sm"
                >
                  <Upload className="h-4 w-4" />
                </Button>
              </div>
              {(existingUrls.length > 0 || files.length > 0) && (
                <div className="flex flex-wrap gap-4">
                  {existingUrls.map((url, index) => (
                    <div key={`url-${index}`} className="relative w-32 h-32">
                      <img
                        src={url}
                        alt={`Attachment ${index + 1}`}
                        className="w-full h-full object-cover rounded-md border"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute top-1 right-1 h-6 w-6 rounded-full"
                        onClick={() => removeExistingUrl(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  {files.map((file, index) => (
                    <div key={`file-${index}`} className="relative w-32 h-32">
                      <img
                        src={URL.createObjectURL(file)}
                        alt={file.name}
                        className="w-full h-full object-cover rounded-md border"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute top-1 right-1 h-6 w-6 rounded-full"
                        onClick={() => removeFile(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              <FormDescription>
                Upload images to attach to this ticket (e.g., screenshots).
              </FormDescription>
            </div>

            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status *</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="inprogress">In Progress</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                      <SelectItem value="closed">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {isSubmitting ? "Updating..." : "Update Ticket"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
