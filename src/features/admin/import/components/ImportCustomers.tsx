"use client";

import React, { useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Download, Upload, Trash2, RotateCcw, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import * as XLSX from "xlsx";

interface CustomerRow {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  district?: string;
  thana?: string;
  isRemoved: boolean;
}

export function ImportCustomers() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".xlsx") && !file.name.endsWith(".xls")) {
      toast.error("Please select a valid Excel file (.xlsx or .xls)");
      return;
    }

    setIsLoading(true);
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        // Skip header row and process data
        const rows = jsonData.slice(1) as any[][];
        const processedCustomers: CustomerRow[] = rows
          .filter((row) => row.length > 0 && row[0]) // Filter out empty rows
          .map((row, index) => ({
            id: `customer-${index}`,
            name: row[0] || "",
            phone: row[1] || "",
            email: row[2] || "",
            address: row[3] || "",
            district: row[4] || "",
            thana: row[5] || "",
            isRemoved: false,
          }));

        setCustomers(processedCustomers);
        toast.success(
          `Successfully loaded ${processedCustomers.length} customers`
        );
      } catch (error) {
        console.error("Error parsing Excel file:", error);
        toast.error("Failed to parse Excel file. Please check the format.");
      } finally {
        setIsLoading(false);
      }
    };

    reader.readAsArrayBuffer(file);
  };

  const downloadExample = () => {
    const exampleData = [
      ["Name*", "Phone*", "Email", "Address", "District", "Thana"],
      [
        "John Doe",
        "+8801712345678",
        "john@example.com",
        "Dhaka, Bangladesh",
        "Dhaka",
        "Dhanmondi",
      ],
      [
        "Jane Smith",
        "+8801798765432",
        "jane@example.com",
        "Chittagong, Bangladesh",
        "Chittagong",
        "Panchlaish",
      ],
    ];

    const ws = XLSX.utils.aoa_to_sheet(exampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Customers");
    XLSX.writeFile(wb, "customer_import_example.xlsx");
    toast.success("Example file downloaded!");
  };

  const removeRow = (id: string) => {
    setCustomers((prev) =>
      prev.map((customer) =>
        customer.id === id ? { ...customer, isRemoved: true } : customer
      )
    );
  };

  const undoRemove = (id: string) => {
    setCustomers((prev) =>
      prev.map((customer) =>
        customer.id === id ? { ...customer, isRemoved: false } : customer
      )
    );
  };

  const handleUpload = async () => {
    const validCustomers = customers.filter((customer) => !customer.isRemoved);

    if (validCustomers.length === 0) {
      toast.error("No customers to upload");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/admin/customers/bulk-import", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customers: validCustomers,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to import customers");
      }

      // Show detailed results
      if (data.data.created > 0) {
        toast.success(`Successfully created ${data.data.created} customer(s)`, {
          duration: 5000,
        });
      }

      if (data.data.skipped > 0) {
        toast.info(`Skipped ${data.data.skipped} existing customer(s)`, {
          duration: 5000,
        });
      }

      if (data.data.failed > 0) {
        toast.error(`Failed to create ${data.data.failed} customer(s)`, {
          duration: 5000,
        });
      }

      // Log detailed results for debugging
      console.log("Import results:", data.data.details);

      // Clear the form after successful upload
      if (data.data.created > 0 || data.data.skipped > 0) {
        setCustomers([]);
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      }
    } catch (error: any) {
      console.error("Error uploading customers:", error);
      toast.error(error.message || "Failed to upload customers");
    } finally {
      setIsLoading(false);
    }
  };

  const activeCustomers = customers.filter((customer) => !customer.isRemoved);
  const removedCustomers = customers.filter((customer) => customer.isRemoved);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5" />
          Import Customers
        </CardTitle>
        <p className="text-sm text-gray-600">
          Upload an Excel file to import customer data. Required fields: Name,
          Phone
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <Input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileUpload}
              disabled={isLoading}
            />
          </div>
          <Button
            variant="outline"
            onClick={downloadExample}
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Download Example
          </Button>
        </div>

        {customers.length > 0 && (
          <>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Badge variant="default">Total: {customers.length}</Badge>
                <Badge variant="secondary">
                  Active: {activeCustomers.length}
                </Badge>
                {removedCustomers.length > 0 && (
                  <Badge variant="destructive">
                    Removed: {removedCustomers.length}
                  </Badge>
                )}
              </div>
              <Button
                onClick={handleUpload}
                disabled={activeCustomers.length === 0 || isLoading}
                className="flex items-center gap-2"
              >
                <Upload className="h-4 w-4" />
                {isLoading
                  ? "Uploading..."
                  : `Upload (${activeCustomers.length})`}
              </Button>
            </div>

            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Address</TableHead>
                    <TableHead>District</TableHead>
                    <TableHead>Thana</TableHead>
                    <TableHead className="w-24">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {customers.map((customer) => (
                    <TableRow
                      key={customer.id}
                      className={
                        customer.isRemoved ? "opacity-50 bg-red-50" : ""
                      }
                    >
                      <TableCell className="font-medium">
                        {customer.name}
                        {!customer.name && (
                          <AlertCircle className="inline h-4 w-4 text-red-500 ml-1" />
                        )}
                      </TableCell>
                      <TableCell>
                        {customer.phone}
                        {!customer.phone && (
                          <AlertCircle className="inline h-4 w-4 text-red-500 ml-1" />
                        )}
                      </TableCell>
                      <TableCell>{customer.email}</TableCell>
                      <TableCell>{customer.address}</TableCell>
                      <TableCell>{customer.district}</TableCell>
                      <TableCell>{customer.thana}</TableCell>
                      <TableCell>
                        {customer.isRemoved ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => undoRemove(customer.id)}
                            className="text-green-600 hover:text-green-700"
                          >
                            <RotateCcw className="h-4 w-4" />
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeRow(customer.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="text-sm text-gray-600 bg-blue-50 p-3 rounded-lg">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium text-blue-800">Instructions:</p>
                  <ul className="list-disc list-inside mt-1 space-y-1 text-blue-700">
                    <li>Fields marked with * are required</li>
                    <li>Phone numbers should be in format: +8801XXXXXXXXX</li>
                    <li>You can remove unwanted rows and undo the removal</li>
                    <li>Only active (non-removed) rows will be uploaded</li>
                  </ul>
                </div>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
