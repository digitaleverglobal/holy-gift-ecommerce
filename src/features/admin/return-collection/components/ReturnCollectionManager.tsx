"use client";

import React, { useState } from "react";
import UploadDocument from "./UploadDocument";
import CollectionTable from "./CollectionTable";
import { ReturnCollectionItem } from "../types/returnCollection.types";

const ReturnCollectionManager = () => {
  const [collectionData, setCollectionData] = useState<ReturnCollectionItem[]>(
    []
  );

  const handleDataUploaded = (uploadedOrders: any[]) => {
    console.log("=== RAW UPLOADED ORDERS ===");
    console.log("Number of orders:", uploadedOrders.length);
    uploadedOrders.forEach((order, idx) => {
      console.log(`Order ${idx + 1} - Invoice:`, order.order_data?.invoice_id);
      console.log(
        `Order ${idx + 1} - Staff Notes Count:`,
        order.staff_notes?.length || 0
      );
      console.log(`Order ${idx + 1} - Staff Notes:`, order.staff_notes);
    });

    // Transform API data to ReturnCollectionItem format
    const transformedData: ReturnCollectionItem[] = uploadedOrders.map(
      (order: any, index: number) => {
        // Calculate total amount from order items
        const totalAmount = order.order_data.order_items.reduce(
          (sum: number, item: any) => sum + (item.grand_total || 0),
          0
        );

        const transformed = {
          id: order.order_data.invoice_id || `temp-${Date.now()}-${index}`,
          orderId: order.order_data.invoice_id || "N/A",
          invoiceId: order.order_data.invoice_id || "N/A",
          orderItems: order.order_data.order_items || [],
          dateData: {
            created_at: order.date_data.created_at || "",
            updated_at: order.date_data.updated_at || "",
            last_updated_by: order.date_data.last_updated_by || "Unknown",
          },
          orderInfo: {
            customerName: order.customer_info.customer_name || "Unknown",
            phone: order.customer_info.customer_number || "N/A",
            amount: totalAmount,
            status: order.order_data.order_status || "Pending",
          },
          staffNotes: order.staff_notes || [],
          courierInfo: order.courier || {},
          createdAt: order.date_data.created_at
            ? new Date(order.date_data.created_at)
            : new Date(),
          updatedAt: order.date_data.updated_at
            ? new Date(order.date_data.updated_at)
            : new Date(),
        };

        console.log(`\n=== TRANSFORMED ORDER ${index + 1} ===`);
        console.log("Invoice ID:", transformed.id);
        console.log("Staff Notes Count:", transformed.staffNotes.length);
        console.log("Staff Notes:", transformed.staffNotes);

        return transformed;
      }
    );

    // Update collection data state
    setCollectionData((prevData) => {
      // Avoid duplicates by checking IDs
      const existingIds = new Set(prevData.map((item) => item.id));
      const newOrders = transformedData.filter(
        (order) => !existingIds.has(order.id)
      );
      // Add new orders at the top
      const finalData = [...newOrders, ...prevData];

      console.log("\n=== FINAL COLLECTION DATA ===");
      console.log("Total orders in state:", finalData.length);
      finalData.forEach((item, idx) => {
        console.log(
          `State Order ${idx + 1} - Invoice: ${item.id}, Staff Notes: ${
            item.staffNotes.length
          }`
        );
      });

      return finalData;
    });
  };
  console.log("\n=== CURRENT COLLECTION DATA STATE ===");
  console.log(JSON.stringify(collectionData, null, 2));
  return (
    <div className="space-y-6">
      {/* Upload Document Section */}
      <UploadDocument onDataUploaded={handleDataUploaded} />

      {/* Collection Table Section */}
      <CollectionTable data={collectionData} />
    </div>
  );
};

export default ReturnCollectionManager;
