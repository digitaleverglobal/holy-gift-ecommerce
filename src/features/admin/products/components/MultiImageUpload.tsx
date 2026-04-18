"use client";

import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { getFullUrl } from "@/lib/uploadToCloud";
import {
  DragDropContext,
  Droppable,
  Draggable,
  type DropResult,
} from "@hello-pangea/dnd";
import { Upload, X, GripVertical, ImageIcon } from "lucide-react";
import { toast } from "sonner";

interface MultiImageUploadProps {
  images: (string | File)[];
  onChange: (images: (string | File)[]) => void;
  maxImages?: number;
  id?: string; // Add unique ID prop
}

export function MultiImageUpload({
  images,
  onChange,
  maxImages = 30,
  id = "image-upload",
}: MultiImageUploadProps) {
  const handleFileUpload = (files: FileList | null) => {
    if (!files) return;

    const remainingSlots = maxImages - images.length;
    const filesToUpload = Array.from(files).slice(0, remainingSlots);

    if (filesToUpload.length === 0) {
      toast.error(
        `You can only upload ${maxImages} images. Please remove some images first.`,
      );
      return;
    }

    // Validate files
    for (const file of filesToUpload) {
      // Validate file type
      if (!file.type.startsWith("image/")) {
        toast.error(`${file.name} is not an image file`);
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} is too large (max 5MB)`);
        return;
      }
    }

    // Add files to the images array
    onChange([...images, ...filesToUpload]);
    toast.success(`Added ${filesToUpload.length} image(s)`);
  };

  const removeImage = (index: number) => {
    const newImages = images.filter((_, i) => i !== index);
    // Revoke object URL if it's a File
    const image = images[index];
    if (image instanceof File) {
      URL.revokeObjectURL(URL.createObjectURL(image));
    }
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
    [images, onChange],
  );

  // Helper to get image URL for display
  const getImageUrl = (image: string | File): string => {
    if (image instanceof File) {
      return URL.createObjectURL(image);
    }
    return getFullUrl(image);
  };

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
              disabled={images.length >= maxImages}
              className="hidden"
              id={id}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => document.getElementById(id)?.click()}
              disabled={images.length >= maxImages}
            >
              <Upload className="mr-2 h-4 w-4" />
              Choose Images
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            {images.length} of {maxImages} images selected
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
                  {images.map((image, index) => {
                    const imageKey =
                      image instanceof File
                        ? `file-${index}-${image.name}`
                        : `${image}-${index}`;
                    return (
                      <Draggable
                        key={imageKey}
                        draggableId={imageKey}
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
                                src={getImageUrl(image)}
                                alt={`Product image ${index + 1}`}
                                className="w-full h-full object-cover"
                              />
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
                    );
                  })}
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
