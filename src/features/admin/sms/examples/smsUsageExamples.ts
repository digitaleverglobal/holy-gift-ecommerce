import {
  sendSMS,
  sendFollowupSMS,
  testSMS,
  checkSMSBalance,
  checkSMSDeliveryStatus,
} from "../utils/smsService";

/**
 * SMS Usage Examples with Handlebars Templates
 *
 * This file demonstrates how to use the SMS service with powerful Handlebars templating
 * for dynamic content generation and better template management.
 */

// Example 1: Order Confirmation with Handlebars helpers
export async function sendOrderConfirmation() {
  const result = await sendSMS({
    templateKey: "order_confirmation",
    phoneNumber: "01712345678",
    variables: {
      customer_name: "আহমেদ হাসান",
      order_id: "ORD-12345",
      order_total: "2450.50",
      order_date: new Date().toISOString(),
      delivery_address: "ঢাকা, বাংলাদেশ",
      delivery_date: new Date(
        Date.now() + 3 * 24 * 60 * 60 * 1000
      ).toISOString(), // 3 days from now
    },
  });

  console.log("Order confirmation SMS:", result);
  return result;
}

// Example Handlebars template for order confirmation:
/*
Template Key: order_confirmation
Template Content:
```
Dear {{capitalize customer_name}},

Your order {{upper order_id}} has been confirmed!

Order Details:
- Total: {{currency order_total}}
- Date: {{formatDate order_date 'medium'}}
- Delivery Address: {{delivery_address}}
- Expected Delivery: {{formatDate delivery_date 'short'}}

{{#ifEquals order_total "0"}}
This is a free order!
{{else}}
Payment confirmed. Thank you for your purchase!
{{/ifEquals}}

Track your order: https://example.com/track/{{order_id}}

- Your Store Team
```
*/

// Example 2: Advanced Order Status Update with conditional content
export async function sendOrderStatusUpdate() {
  const result = await sendSMS({
    templateKey: "order_status_update",
    phoneNumber: ["01712345678", "01812345678"], // Multiple recipients
    variables: {
      customer_name: "সারাহ খান",
      order_id: "ORD-67890",
      order_status: "shipped",
      tracking_number: "TRK123456789",
      courier_name: "Express Delivery",
      estimated_delivery: new Date(
        Date.now() + 1 * 24 * 60 * 60 * 1000
      ).toISOString(),
    },
  });

  console.log("Order status update SMS:", result);
  return result;
}

// Example 3: User Login Notification with Handlebars
export async function sendUserLoginNotification(
  email: string,
  adminPhone: string
) {
  try {
    const result = await sendSMS({
      templateKey: "user_login",
      phoneNumber: adminPhone,
      variables: {
        email: email,
        login_time: new Date().toISOString(),
        device_info: "Web Browser",
        ip_address: "192.168.1.1",
      },
    });

    if (result.success) {
      console.log("Login notification sent successfully");
    } else {
      console.error("Failed to send login notification:", result.message);
    }

    return result;
  } catch (error) {
    console.error("Error sending login notification:", error);
    return { success: false, message: "Error sending notification" };
  }
}

// Example 4: Order Confirmation with Full Details
export async function sendOrderConfirmationSMS(orderData: {
  customerPhone: string;
  customerName: string;
  orderId: string;
  amount: number;
}) {
  try {
    const result = await sendSMS({
      templateKey: "order_created",
      phoneNumber: orderData.customerPhone,
      variables: {
        customer_name: orderData.customerName,
        invoice_id: orderData.orderId,
        amount: orderData.amount.toString(),
        order_date: new Date().toISOString(),
      },
    });

    return result;
  } catch (error) {
    console.error("Error sending order confirmation:", error);
    return { success: false, message: "Error sending confirmation" };
  }
}

// Example 5: Custom message without template
export async function sendCustomSMS(phoneNumber: string, message: string) {
  try {
    const result = await sendSMS({
      templateKey: "",
      phoneNumber: phoneNumber,
      customMessage: message,
    });

    return result;
  } catch (error) {
    console.error("Error sending custom SMS:", error);
    return { success: false, message: "Error sending SMS" };
  }
}

// Example 6: Bulk SMS to multiple numbers
export async function sendBulkSMS(
  phoneNumbers: string[],
  templateKey: string,
  variables: Record<string, string>
) {
  try {
    const result = await sendSMS({
      templateKey: templateKey,
      phoneNumber: phoneNumbers,
      variables: variables,
    });

    return result;
  } catch (error) {
    console.error("Error sending bulk SMS:", error);
    return { success: false, message: "Error sending bulk SMS" };
  }
}

// Example 7: Test SMS functionality
export async function performSMSTest(testPhoneNumber: string) {
  try {
    const result = await testSMS(
      testPhoneNumber,
      "This is a test SMS from your application. If you receive this, SMS service is working correctly!"
    );
    return result;
  } catch (error) {
    console.error("Error testing SMS:", error);
    return { success: false, message: "Error testing SMS" };
  }
}

// Example 8: Send follow-up SMS (if enabled in config)
export async function sendOrderFollowupSMS(
  customerPhone: string,
  orderId: string
) {
  try {
    const result = await sendFollowupSMS({
      templateKey: "order_followup",
      phoneNumber: customerPhone,
      variables: {
        invoice_id: orderId,
        tracking_url: `https://yoursite.com/track/${orderId}`,
      },
    });

    return result;
  } catch (error) {
    console.error("Error sending follow-up SMS:", error);
    return { success: false, message: "Error sending follow-up" };
  }
}

// Example 9: Check SMS Balance (SMS in BD specific)
export async function checkBalance() {
  const result = await checkSMSBalance();
  console.log("SMS Balance:", result);

  if (result.success && result.data) {
    console.log(`Mask SMS Balance: ${result.data.mask}`);
    console.log(`Non-mask SMS Balance: ${result.data.nonmask}`);
    console.log(`Voice SMS Balance: ${result.data.voice}`);
    console.log(`Total Balance: ${result.data.totalBalance}`);
  }

  return result;
}

// Example 10: Check SMS Delivery Status (SMS in BD specific)
export async function checkDeliveryStatus(smsId: string) {
  const result = await checkSMSDeliveryStatus(smsId);
  console.log("SMS Delivery Status:", result);

  if (result.success && result.data) {
    console.log(`SMS ID: ${result.data.smsId}`);
    console.log(`Status: ${result.data.status}`);
    console.log(`Description: ${result.data.statusDescription}`);
  }

  return result;
}

/*
Available Handlebars Helpers:
- {{currency amount}} - Format as Bangladeshi currency (৳1,234.56)
- {{formatDate date 'short'|'medium'|'long'|'time'}} - Format dates
- {{capitalize text}} - Capitalize first letter
- {{upper text}} - Convert to uppercase
- {{lower text}} - Convert to lowercase
- {{formatPhone phone}} - Format phone number with country code
- {{orderStatus status}} - Convert order status to readable text
- {{truncate text length}} - Truncate text to specified length
- {{#ifEquals value1 value2}} ... {{else}} ... {{/ifEquals}} - Conditional content

Built-in variables:
- {{date_and_time}} - Current date and time
- {{current_date}} - Current date only
- {{current_time}} - Current time only
- {{year}} - Current year
- {{month}} - Current month name
- {{day}} - Current day

Example Template Usage:
```
Dear {{capitalize customer_name}},

Your order {{upper order_id}} for {{currency order_total}} has been {{orderStatus order_status}}.

{{#ifEquals order_status 'confirmed'}}
Thank you for your purchase! We'll process your order soon.
{{else}}
{{#ifEquals order_status 'shipped'}}
Your order is on the way! Track: {{tracking_number}}
{{else}}
Order status updated. Contact us for more details.
{{/ifEquals}}
{{/ifEquals}}

Order Date: {{formatDate order_date 'medium'}}
Contact: {{formatPhone support_phone}}

Best regards,
{{store_name}}
```
*/

// Example usage in API routes
export async function handleUserLogin(email: string, adminPhones: string[]) {
  // Send notification to multiple admins
  for (const phone of adminPhones) {
    await sendUserLoginNotification(email, phone);
  }
}

// Example usage in order processing
export async function processOrderNotifications(orderData: any) {
  // Send confirmation to customer
  await sendOrderConfirmationSMS({
    customerPhone: orderData.customer.phone,
    customerName: orderData.customer.name,
    orderId: orderData.invoice_id,
    amount: orderData.grand_total,
  });

  // Schedule follow-up SMS (you might want to use a job queue for this)
  setTimeout(async () => {
    await sendOrderFollowupSMS(orderData.customer.phone, orderData.invoice_id);
  }, 24 * 60 * 60 * 1000); // 24 hours later
}
