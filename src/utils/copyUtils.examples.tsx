// Example usage of copyUtils in different scenarios

import {
  copyToClipboard,
  copyWithToast,
  copyFormattedData,
  copyTableRowData,
  copyOrderSummary,
  copyCustomerInfo,
  copyWithFeedback,
  CopyUtils,
} from "@/utils/copyUtils";
import { useState } from "react";

// Example 1: Basic copy functionality
export const BasicCopyExample = () => {
  const handleBasicCopy = async () => {
    const success = await copyToClipboard("Hello World!");
    console.log("Copy successful:", success);
  };

  return <button onClick={handleBasicCopy}>Copy Text (No Toast)</button>;
};

// Example 2: Copy with toast notification
export const CopyWithToastExample = () => {
  const handleCopyWithToast = async () => {
    await copyWithToast(
      "Hello World!",
      "Custom success message!",
      "Custom error message!"
    );
  };

  return <button onClick={handleCopyWithToast}>Copy Text (With Toast)</button>;
};

// Example 3: Copy formatted object data
export const CopyObjectExample = () => {
  const userData = {
    name: "John Doe",
    email: "john@example.com",
    phone: "+1234567890",
    address: "123 Main St",
  };

  const handleCopyObject = async () => {
    // Copy as JSON
    await copyFormattedData(userData);
  };

  const handleCustomFormat = async () => {
    // Copy with custom formatter
    await copyFormattedData(
      userData,
      (data) =>
        `Name: ${data.name}\nEmail: ${data.email}\nPhone: ${data.phone}\nAddress: ${data.address}`
    );
  };

  return (
    <div>
      <button onClick={handleCopyObject}>Copy as JSON</button>
      <button onClick={handleCustomFormat}>Copy Custom Format</button>
    </div>
  );
};

// Example 4: Copy table row data
export const CopyTableRowExample = () => {
  const rowData = {
    id: "123",
    name: "John Doe",
    email: "john@example.com",
    phone: "+1234567890",
    status: "active",
    createdAt: "2024-01-01",
  };

  const handleCopySelectedFields = async () => {
    await copyTableRowData(
      rowData,
      ["name", "email", "phone"], // Only copy these fields
      " | " // Custom separator
    );
  };

  return (
    <button onClick={handleCopySelectedFields}>Copy Selected Fields</button>
  );
};

// Example 5: Copy order summary (e-commerce specific)
export const CopyOrderExample = () => {
  const orderData = {
    customer: {
      name: "John Doe",
      phone: "+8801234567890",
    },
    shippingAddress: "123 Main St, Dhaka, Bangladesh",
    products: [
      { name: "T-Shirt", variant: "Large", quantity: 2, unitPrice: 500 },
      { name: "Jeans", variant: "Medium", quantity: 1, unitPrice: 1200 },
    ],
    orderSummary: {
      shippingCharge: 100,
      grandTotal: 2300,
      paidAmount: 1000,
      dueAmount: 1300,
    },
    invoiceId: "INV-123456",
  };

  const handleCopyOrder = async () => {
    await copyOrderSummary(orderData);
  };

  return <button onClick={handleCopyOrder}>Copy Order Summary</button>;
};

// Example 6: Copy customer info
export const CopyCustomerExample = () => {
  const customer = {
    name: "John Doe",
    phone: "+8801234567890",
    email: "john@example.com",
    address: "123 Main St, Dhaka, Bangladesh",
  };

  const handleCopyCustomer = async () => {
    await copyCustomerInfo(customer);
  };

  return <button onClick={handleCopyCustomer}>Copy Customer Info</button>;
};

// Example 7: Copy with visual feedback (for buttons that show "copied" state)
export const CopyWithFeedbackExample = () => {
  const [copiedItems, setCopiedItems] = useState<Set<string>>(new Set());

  const handleCopyWithFeedback = async (text: string, itemId: string) => {
    await copyWithFeedback(text, itemId, setCopiedItems, 3000); // 3 second delay
  };

  const isCopied = copiedItems.has("item-1");

  return (
    <button
      onClick={() => handleCopyWithFeedback("Hello World!", "item-1")}
      className={isCopied ? "bg-green-500" : "bg-blue-500"}
    >
      {isCopied ? "Copied!" : "Copy Text"}
    </button>
  );
};

// Example 8: Using the CopyUtils object (all utilities in one import)
export const CopyUtilsObjectExample = () => {
  const handleMultipleCopyOperations = async () => {
    // Basic copy
    await CopyUtils.copyToClipboard("Basic text");

    // Copy with toast
    await CopyUtils.copyWithToast("Text with toast");

    // Copy formatted data
    await CopyUtils.copyFormattedData({ key: "value" });
  };

  return (
    <button onClick={handleMultipleCopyOperations}>
      Multiple Copy Operations
    </button>
  );
};

// Example 9: Copy button component (reusable)
interface CopyButtonProps {
  text: string;
  children: React.ReactNode;
  successMessage?: string;
  className?: string;
}

export const CopyButton: React.FC<CopyButtonProps> = ({
  text,
  children,
  successMessage = "Copied!",
  className = "",
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const success = await copyWithToast(text, successMessage);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <button
      onClick={handleCopy}
      className={`${className} ${copied ? "bg-green-500" : ""}`}
    >
      {copied ? "Copied!" : children}
    </button>
  );
};

// Example 10: Advanced copy with error handling
export const AdvancedCopyExample = () => {
  const handleAdvancedCopy = async () => {
    try {
      const textToCopy = "Some important data";
      const success = await copyToClipboard(textToCopy);

      if (success) {
        console.log("Successfully copied:", textToCopy);
        // Additional success logic here
      } else {
        console.error("Failed to copy text");
        // Handle failure scenario
      }
    } catch (error) {
      console.error("Error during copy operation:", error);
    }
  };

  return (
    <button onClick={handleAdvancedCopy}>
      Advanced Copy with Error Handling
    </button>
  );
};
