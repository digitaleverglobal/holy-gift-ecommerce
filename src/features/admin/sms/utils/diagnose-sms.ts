/**
 * SMS Configuration Diagnostic Tool
 * Helps debug issues with SMS configuration and custom providers
 */

import { smsService } from "./smsService";

async function diagnoseSMSConfiguration() {
  console.log("🔍 SMS Configuration Diagnostic Tool\n");

  try {
    // Get the current configuration
    console.log("📋 Checking SMS Configuration...");
    const config = await (smsService as any).getConfig();

    if (!config) {
      console.log("❌ No SMS configuration found or SMS is disabled");
      console.log(
        "💡 Make sure you have an enabled SMS configuration in the database"
      );
      return;
    }

    console.log("✅ SMS Configuration found:");
    console.log(`   Provider: ${config.provider}`);
    console.log(`   Enabled: ${config.enabled}`);

    if (config.provider === "CUSTOM") {
      console.log("\n🔧 Custom Provider Configuration:");
      console.log(`   API URL: ${config.apiUrl || "NOT SET"}`);
      console.log(`   HTTP Method: ${config.httpMethod || "NOT SET"}`);
      console.log(`   Parameters: ${config.parameters || "NOT SET"}`);
      console.log(`   Has API Key: ${!!config.apiKey}`);
      console.log(`   Has Sender ID: ${!!config.senderId}`);
      console.log(`   Has Headers: ${!!config.headers}`);

      // Validate required fields for custom provider
      const issues = [];
      if (!config.apiUrl) issues.push("❌ API URL is required");
      if (!config.httpMethod) issues.push("❌ HTTP Method is required");
      if (!config.parameters) issues.push("❌ Parameters are required");

      if (issues.length > 0) {
        console.log("\n⚠️  Configuration Issues:");
        issues.forEach((issue) => console.log(`   ${issue}`));
      } else {
        console.log("\n✅ Custom provider configuration looks complete");

        // Test parameter parsing
        console.log("\n🧪 Testing parameter placeholder replacement...");
        const testMessage = "Hello Test";
        const testPhone = "01700000000";

        let testParams = config.parameters;
        console.log(`   Original: ${testParams}`);

        // Simulate the replacement that happens in CustomAPIProvider
        testParams = testParams
          .replace(/\{sms_text\}/g, encodeURIComponent(testMessage))
          .replace(/\{message\}/g, encodeURIComponent(testMessage))
          .replace(/\{message_content\}/g, encodeURIComponent(testMessage))
          .replace(/\{mobile_number\}/g, `88${testPhone}`)
          .replace(/\{contact_number\}/g, `88${testPhone}`)
          .replace(/\{numbers\}/g, `88${testPhone}`)
          .replace(/\{phone\}/g, `88${testPhone}`)
          .replace(/\{api_key\}/g, config.apiKey || "")
          .replace(/\{api_token\}/g, config.apiKey || "")
          .replace(/\{sender_id\}/g, config.senderId || "")
          .replace(/\{senderid\}/g, config.senderId || "");

        console.log(`   After replacement: ${testParams}`);

        // Show final URL for GET requests
        if (config.httpMethod?.toUpperCase() === "GET") {
          const finalUrl =
            config.apiUrl +
            (config.apiUrl.includes("?") ? "&" : "?") +
            testParams;
          console.log(`   Final GET URL: ${finalUrl}`);
        }
      }
    }

    // Test SMS sending capability
    console.log("\n🚀 Testing SMS sending capability...");
    try {
      const testResult = await smsService.sendSMS({
        phoneNumber: ["01700000000"],
        customMessage: "Test message from diagnostic tool",
      });

      console.log("📤 Test SMS Result:");
      console.log(`   Success: ${testResult.success}`);
      console.log(`   Message: ${testResult.message}`);
      if (testResult.error) {
        console.log(`   Error: ${testResult.error}`);
      }
      if (testResult.data) {
        console.log(`   Data: ${JSON.stringify(testResult.data, null, 2)}`);
      }
    } catch (error) {
      console.log("❌ Error testing SMS sending:");
      console.log(
        `   ${error instanceof Error ? error.message : String(error)}`
      );
    }
  } catch (error) {
    console.log("❌ Error during diagnosis:");
    console.log(`   ${error instanceof Error ? error.message : String(error)}`);
  }
}

// Export for use in other files
export { diagnoseSMSConfiguration };

// Run diagnosis if this file is executed directly
if (require.main === module) {
  diagnoseSMSConfiguration().catch(console.error);
}
