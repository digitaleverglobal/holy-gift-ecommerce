/**
 * Type Safety Test for SMS Variables
 * This file demonstrates the enhanced type safety and autocomplete for SMS variables
 */

import { sendSMS } from "./smsService";
import type { TemplateVariables } from "../types/smsTemplate.types";

async function testTypeSafety() {
  // Test 1: Basic usage with type safety
  const result1 = await sendSMS({
    templateKey: "user_login",
    phoneNumber: "01701741656",
    variables: {
      // Now you should get full autocomplete for these variables!
      customer_name: "John Doe",
      email: "john@example.com",
      login_time: new Date().toISOString(),
      device_info: "Web Browser",
      ip_address: "192.168.1.1",
      business_name: "My Company",
      support_number: "01700000000",
    },
  });

  // Test 2: Order-related variables
  const result2 = await sendSMS({
    templateKey: "order_confirmation",
    phoneNumber: ["01701741656", "01800000000"],
    variables: {
      customer_name: "Jane Doe",
      order_id: "ORD-12345",
      invoice_id: "INV-67890",
      total_amount: 1500,
      order_items: "Product 1 x2, Product 2 x1",
      courier_name: "Express Delivery",
      courier_tracking: "TRK123456789",
      estimated_delivery: "2025-10-08",
    },
  });

  // Test 3: Payment-related variables
  const result3 = await sendSMS({
    templateKey: "payment_received",
    phoneNumber: "01701741656",
    variables: {
      customer_name: "Bob Smith",
      invoice_id: "INV-111",
      invoice_paid: 2500.5,
      payment_method: "bKash",
      transaction_id: "TXN789123",
      payment_date: "2025-10-06",
    },
  });

  // Test 4: Custom message (no template)
  const result4 = await sendSMS({
    phoneNumber: "01701741656",
    customMessage: "Your verification code is: 123456",
  });

  console.log("All tests completed!");
  return { result1, result2, result3, result4 };
}

// Demonstrate the TemplateVariables type directly
const exampleVariables: TemplateVariables = {
  customer_name: "Test Customer",
  email: "test@example.com",
  phone: "01700000000",
  invoice_id: "INV-001",
  order_items: [
    { name: "Product A", quantity: 2, price: 500 },
    { name: "Product B", quantity: 1, price: 1000 },
  ],
  total_amount: 2000,
  courier_name: "Fast Delivery",
  business_name: "E-commerce Store",
  login_time: new Date().toISOString(),
  // Any custom fields are also allowed
  custom_field: "Custom value",
};

export { testTypeSafety, exampleVariables };
