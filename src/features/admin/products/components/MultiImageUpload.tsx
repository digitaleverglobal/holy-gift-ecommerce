"use client";

import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { uploadToSpaces, getFullUrl } from "@/lib/uploadToCloud";
import {
  DragDropContext,
  Droppable,
  Draggable,
  type DropResult,
} from "@hello-pangea/dnd";
import { Upload, X, GripVertical, ImageIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface MultiImageUploadProps {
  images: string[];
  onChange: (images: string[]) => void;
  maxImages?: number;
  id?: string; // Add unique ID prop
}

export function MultiImageUpload({
  images,
  onChange,
  maxImages = 6,
  id = "image-upload",
}: MultiImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);

  const handleFileUpload = async (files: FileList | null) => {
    if (!files) return;

    const remainingSlots = maxImages - images.length;
    const filesToUpload = Array.from(files).slice(0, remainingSlots);

    if (filesToUpload.length === 0) {
      toast.error(
        `You can only upload ${maxImages} images. Please remove some images first.`
      );
      return;
    }

    setIsUploading(true);

    try {
      const uploadPromises = filesToUpload.map(async (file, index) => {
        // Validate file type
        if (!file.type.startsWith("image/")) {
          throw new Error(`${file.name} is not an image file`);
        }

        // Validate file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
          throw new Error(`${file.name} is too large (max 5MB)`);
        }

        setUploadingIndex(images.length + index);
        const uploadResult = await uploadToSpaces({
          file,
          folderName: "products",
        });
        setUploadingIndex(null);

        if (!uploadResult.success) {
          throw new Error(
            `Failed to upload ${file.name}: ${uploadResult.error}`
          );
        }

        return uploadResult.relativePath;
      });

      const uploadResults = await Promise.all(uploadPromises);
      const uploadedUrls = uploadResults.filter((url): url is string => !!url);
      onChange([...images, ...uploadedUrls]);

      toast.success(`Successfully uploaded ${uploadedUrls.length} image(s).`);
    } catch (error) {
      console.error("Upload error:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to upload images"
      );
    } finally {
      setIsUploading(false);
      setUploadingIndex(null);
    }
  };

  const removeImage = (index: number) => {
    const newImages = images.filter((_, i) => i !== index);
    onChange(newImages);
  };

  const handleDragEnd = useCallback(
    (result: DropResult) => {
      if (!result.destination) return;

      const items = Array.from(images);
      const [reorderedItem] = items.splice(result.source.index, 1);
      items.splice(result.destination.index, 0, reorderedItem);

      onChange(items);
    },
    [images, onChange]
  );

  return (
    <div className="space-y-4">
      {/* Upload Area */}
      <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6">
        <div className="text-center space-y-4">
          <div className="mx-auto w-12 h-12 bg-muted rounded-lg flex items-center justify-center">
            <ImageIcon className="h-6 w-6 text-muted-foreground" />
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-medium">Upload Product Images</h3>
            <p className="text-sm text-muted-foreground">
              Drag and drop images here, or click to browse. Maximum {maxImages}{" "}
              images.
            </p>
          </div>
          <div className="flex items-center justify-center gap-4">
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => handleFileUpload(e.target.files)}
              disabled={isUploading || images.length >= maxImages}
              className="hidden"
              id={id}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => document.getElementById(id)?.click()}
              disabled={isUploading || images.length >= maxImages}
            >
              {isUploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Choose Images
                </>
              )}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            {images.length} of {maxImages} images uploaded
          </p>
        </div>
      </div>

      {/* Image Grid */}
      {images.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium">Product Images</h4>
            <p className="text-xs text-muted-foreground">
              Drag to reorder • First image will be the main image
            </p>
          </div>

          <DragDropContext onDragEnd={handleDragEnd}>
            <Droppable droppableId="images" direction="horizontal">
              {(provided) => (
                <div
                  {...provided.droppableProps}
                  ref={provided.innerRef}
                  className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4"
                >
                  {images.map((image, index) => (
                    <Draggable
                      key={`${image}-${index}`}
                      draggableId={`${image}-${index}`}
                      index={index}
                    >
                      {(provided, snapshot) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          className={`relative group rounded-lg overflow-hidden border-2 ${
                            snapshot.isDragging
                              ? "border-primary"
                              : "border-border"
                          } ${
                            index === 0
                              ? "ring-2 ring-primary ring-offset-2"
                              : ""
                          }`}
                        >
                          <div className="aspect-square">
                            <img
                              src={getFullUrl(image) || "/placeholder.svg"}
                              alt={`Product image ${index + 1}`}
                              className="w-full h-full object-cover"
                            />
                            {uploadingIndex === index && (
                              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                <Loader2 className="h-6 w-6 text-white animate-spin" />
                              </div>
                            )}
                          </div>

                          {/* Drag Handle */}
                          <div
                            {...provided.dragHandleProps}
                            className="absolute top-2 left-2 p-1 bg-black/50 rounded cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <GripVertical className="h-4 w-4 text-white" />
                          </div>

                          {/* Remove Button */}
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            className="absolute top-2 right-2 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => removeImage(index)}
                          >
                            <X className="h-3 w-3" />
                          </Button>

                          {/* Main Image Badge */}
                          {index === 0 && (
                            <div className="absolute bottom-2 left-2 bg-primary text-primary-foreground text-xs px-2 py-1 rounded">
                              Main
                            </div>
                          )}
                        </div>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>
        </div>
      )}
    </div>
  );
}
