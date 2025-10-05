import { sendSMS, sendFollowupSMS, testSMS } from "../utils/smsService";

/**
 * Example usage of SMS Service
 */

// Example 1: Send user login notification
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
        date_and_time: new Date().toLocaleString(),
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

// Example 2: Send order confirmation SMS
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
        date_and_time: new Date().toLocaleString(),
      },
    });

    return result;
  } catch (error) {
    console.error("Error sending order confirmation:", error);
    return { success: false, message: "Error sending confirmation" };
  }
}

// Example 3: Send custom SMS without template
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

// Example 4: Send bulk SMS to multiple numbers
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

// Example 5: Test SMS functionality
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

// Example 6: Send follow-up SMS (if enabled in config)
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
