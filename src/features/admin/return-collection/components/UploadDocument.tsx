"use client";

import React, { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Upload, Download, FileSpreadsheet, X } from "lucide-react";
import { toast } from "sonner";

interface UploadDocumentProps {
  onDataUploaded?: (uploadedOrders: any[]) => void;
}

const UploadDocument = ({ onDataUploaded }: UploadDocumentProps) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (
        !file.name.endsWith(".xlsx") &&
        !file.name.endsWith(".xls") &&
        !file.name.endsWith(".csv")
      ) {
        toast.error("Please upload a valid Excel file (.xlsx, .xls, or .csv)");
        return;
      }

      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        toast.error("File size must be less than 10MB");
        return;
      }

      setSelectedFile(file);
      toast.success("File selected successfully");
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error("Please select a file first");
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch("/api/admin/return-collection/upload-file", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();
      console.log("Result::", result);
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Upload failed");
      }

      // Pass foundOrders to parent component if callback exists
      const { updated, foundOrders, notFound } = result.results || {};

      if (onDataUploaded && foundOrders && foundOrders.length > 0) {
        onDataUploaded(foundOrders);
      }

      // Show detailed success message
      let message = `File uploaded successfully! ${
        updated || 0
      } orders updated.`;

      if (notFound && notFound.length > 0) {
        message += ` ${notFound.length} invoice(s) not found in database.`;
        toast.warning(message, {
          description: `Not found: ${notFound.slice(0, 5).join(", ")}${
            notFound.length > 5 ? "..." : ""
          }`,
          duration: 5000,
        });
      } else {
        toast.success(message);
      }

      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      // Optionally refresh the table data here
      // You might want to trigger a refresh of the CollectionTable
    } catch (error: any) {
      console.error("Upload error:", error);
      toast.error(error.message || "Failed to upload file");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownloadSample = () => {
    toast.info("Downloading sample file...");

    // Match the format expected by the API route
    const sampleData = `Invoice,COD Amount,Delivery Status
HG-ORDER-12345,1500,Returned
HG-ORDER-67890,2500,Cancelled
HG-ORDER-11223,3200,Partially Delivered`;

    const blob = new Blob([sampleData], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "return_collection_sample.csv";
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    toast.info("File removed");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <FileSpreadsheet className="w-5 h-5" />
          Upload Return Collection Document
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-3 flex-wrap">
          {/* File Input Button */}
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="hidden"
              id="file-upload"
            />
            <label htmlFor="file-upload">
              <Button
                type="button"
                variant="outline"
                className="gap-2 cursor-pointer"
                asChild
              >
                <span>
                  <Upload className="w-4 h-4" />
                  Choose File
                </span>
              </Button>
            </label>
          </div>

          {/* Selected File Display */}
          {selectedFile && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-accent rounded-md">
              <FileSpreadsheet className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm">{selectedFile.name}</span>
              <span className="text-xs text-muted-foreground">
                ({(selectedFile.size / 1024).toFixed(2)} KB)
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={handleRemoveFile}
              >
                <X className="w-3 h-3" />
              </Button>
            </div>
          )}

          {/* Upload Button */}
          <Button
            onClick={handleUpload}
            disabled={!selectedFile || isUploading}
            className="gap-2"
          >
            {isUploading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                Upload
              </>
            )}
          </Button>

          {/* Download Sample Button */}
          <Button
            variant="outline"
            onClick={handleDownloadSample}
            className="gap-2"
          >
            <Download className="w-4 h-4" />
            Download Sample
          </Button>

          {/* Help Text */}
          <p className="text-xs text-muted-foreground w-full mt-2">
            Supported formats: .xlsx, .xls, .csv (Max size: 10MB)
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default UploadDocument;
