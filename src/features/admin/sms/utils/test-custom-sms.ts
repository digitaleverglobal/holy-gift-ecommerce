/**
 * Test script for Custom SMS Provider
 * This helps debug custom SMS provider issues
 */

import { CustomAPIProvider } from "./smsProviders";
import { SMSProvider } from "../types/smsConfig.types";

async function testCustomSMSProvider() {
  console.log("🧪 Testing Custom SMS Provider...\n");

  // Test config 1: Basic custom API without API key
  const basicConfig = {
    enabled: true,
    provider: SMSProvider.CUSTOM as const,
    receive_sms_number: "01700000000", // Required field for all SMS configs
    apiUrl: "https://example.com/sms/send",
    httpMethod: "GET" as const,
    parameters: "message={sms_text}&to={mobile_number}&from=TestSender",
  };

  // Test config 2: Custom API with API key and sender ID
  const advancedConfig = {
    enabled: true,
    provider: SMSProvider.CUSTOM as const,
    receive_sms_number: "01700000000", // Required field for all SMS configs
    apiUrl: "https://api.smsinbd.com/sms-api/sendsms",
    httpMethod: "POST" as const,
    parameters:
      "api_key={api_key}&type=text&contacts={mobile_number}&senderid={sender_id}&msg={sms_text}",
    apiKey: "test-api-key-123",
    senderId: "TestSender",
  };

  console.log("📋 Test Config 1 (Basic):");
  console.log(JSON.stringify(basicConfig, null, 2));

  console.log("\n📋 Test Config 2 (Advanced with API Key):");
  console.log(JSON.stringify(advancedConfig, null, 2));

  // Test provider creation
  try {
    console.log("\n🔧 Creating providers...");

    const basicProvider = new CustomAPIProvider(basicConfig);
    const advancedProvider = new CustomAPIProvider(advancedConfig);

    console.log("✅ Providers created successfully");

    // Test basic provider (will fail but we can see the logs)
    console.log("\n🚀 Testing basic provider...");
    try {
      const basicResult = await basicProvider.sendSMS(
        ["01700000000"],
        "Test message"
      );
      console.log("Basic provider result:", basicResult);
    } catch (error) {
      console.log(
        "Basic provider error (expected):",
        error instanceof Error ? error.message : String(error)
      );
    }

    // Test advanced provider balance check
    console.log("\n💰 Testing advanced provider balance check...");
    try {
      const balanceResult = await advancedProvider.checkBalance();
      console.log("Balance check result:", balanceResult);
    } catch (error) {
      console.log(
        "Balance check error:",
        error instanceof Error ? error.message : String(error)
      );
    }

    console.log("\n✅ Test completed! Check the logs above for any issues.");
  } catch (error) {
    console.error("❌ Provider creation failed:", error);
  }
}

// Export for use in other files
export { testCustomSMSProvider };

// Run test if this file is executed directly
if (require.main === module) {
  testCustomSMSProvider().catch(console.error);
}
