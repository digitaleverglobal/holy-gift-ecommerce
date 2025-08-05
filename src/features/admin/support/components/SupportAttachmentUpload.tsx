"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { Upload, X, ImageIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface SupportAttachmentUploadProps {
  attachments: string[];
  onChange: (attachments: string[]) => void;
  maxFiles?: number;
}

export function SupportAttachmentUpload({
  attachments,
  onChange,
  maxFiles = 3,
}: SupportAttachmentUploadProps) {
  const [isUploading, setIsUploading] = useState(false);

  const handleFileUpload = async (files: FileList | null) => {
    if (!files) return;

    const remainingSlots = maxFiles - attachments.length;
    const filesToUpload = Array.from(files).slice(0, remainingSlots);

    if (filesToUpload.length === 0) {
      toast.error(
        `You can only upload ${maxFiles} files. Please remove some files before uploading more.`
      );
      return;
    }

    setIsUploading(true);

    try {
      const uploadPromises = filesToUpload.map(async (file) => {
        // Validate file type
        if (!file.type.startsWith("image/")) {
          throw new Error(`${file.name} is not an image file`);
        }

        // Validate file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
          throw new Error(`${file.name} is too large (max 5MB)`);
        }

        const url = await uploadToCloudinary(file);
        return url;
      });

      const uploadedUrls = await Promise.all(uploadPromises);
      onChange([...attachments, ...uploadedUrls]);

      toast.success(`${filesToUpload.length} file(s) uploaded successfully`);
    } catch (error) {
      console.error("Upload error:", error);
      toast.error(
        `Failed to upload files: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    } finally {
      setIsUploading(false);
    }
  };

  const removeAttachment = (index: number) => {
    const newAttachments = attachments.filter((_, i) => i !== index);
    onChange(newAttachments);
  };

  return (
    <div className="space-y-4">
      {/* Upload Area */}
      <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-4">
        <div className="text-center space-y-2">
          <div className="mx-auto w-8 h-8 bg-muted rounded-lg flex items-center justify-center">
            <ImageIcon className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium">Upload Attachments</p>
            <p className="text-xs text-muted-foreground">
              Images only, max {maxFiles} files, 5MB each
            </p>
          </div>
          <div className="flex items-center justify-center">
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => handleFileUpload(e.target.files)}
              disabled={isUploading || attachments.length >= maxFiles}
              className="hidden"
              id="attachment-upload"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                document.getElementById("attachment-upload")?.click()
              }
              disabled={isUploading || attachments.length >= maxFiles}
            >
              {isUploading ? (
                <>
                  <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-3 w-3" />
                  Choose Files
                </>
              )}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            {attachments.length} of {maxFiles} files uploaded
          </p>
        </div>
      </div>

      {/* Attachments Grid */}
      {attachments.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {attachments.map((attachment, index) => (
            <div
              key={index}
              className="relative group rounded-lg overflow-hidden border"
            >
              <div className="aspect-square">
                <img
                  src={attachment || "/placeholder.svg"}
                  alt={`Attachment ${index + 1}`}
                  className="w-full h-full object-cover"
                />
              </div>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                className="absolute top-1 right-1 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={() => removeAttachment(index)}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
