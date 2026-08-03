import type { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import SMSConfigModel from "@/features/admin/sms/schema/smsConfigSchema";
import { createBackwardCompatibleConfig } from "@/features/admin/sms/utils/configHelper";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET() {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    await connectToDatabase();

    // Get SMS configuration
    const smsConfig = await SMSConfigModel.findOne();
    if (!smsConfig) {
      return handleApiError(new Error("SMS configuration not found"));
    }

    if (!smsConfig.enabled) {
      return handleApiError(new Error("SMS service is disabled"));
    }

    // Create backward compatible config to access credentials easily
    const config = createBackwardCompatibleConfig(smsConfig);

    // Check if the provider supports balance checking
    if (smsConfig.provider === "SMS_IN_BD") {
      // For SMS in BD, we need the API token
      if (!config.apiKey) {
        return handleApiError(new Error("API token not configured"));
      }

      try {
        // Construct the balance check URL for SMS in BD
        const balanceUrl = `https://api.smsinbd.com/sms-api/balance?api_token=${config.apiKey}`;

        // Make request to SMS in BD API
        const response = await fetch(balanceUrl, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const balanceData = await response.json();

        // Return the balance data as received from the API
        return createSuccessResponse(balanceData);
      } catch (apiError) {
        console.error("SMS Balance API Error:", apiError);
        return handleApiError(
          new Error(
            `Failed to fetch SMS balance: ${
              apiError instanceof Error ? apiError.message : "Unknown error"
            }`
          )
        );
      }
    } else if (
      smsConfig.provider === "CUSTOM" &&
      config.apiUrl?.includes("smsinbd.com")
    ) {
      // Handle CUSTOM provider that uses SMS in BD API
      try {
        // Extract API token from parameters for CUSTOM SMS in BD setup
        const apiTokenMatch = config.parameters?.match(/api_token=([^&]+)/);
        if (!apiTokenMatch) {
          return handleApiError(
            new Error("API token not found in CUSTOM provider parameters")
          );
        }

        const apiToken = apiTokenMatch[1];
        const balanceUrl = `https://api.smsinbd.com/sms-api/balance?api_token=${apiToken}`;

        // Make request to SMS in BD API
        const response = await fetch(balanceUrl, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const balanceData = await response.json();

        // Return the balance data as received from the API
        return createSuccessResponse(balanceData);
      } catch (apiError) {
        console.error("SMS Balance API Error:", apiError);
        return handleApiError(
          new Error(
            `Failed to fetch SMS balance: ${
              apiError instanceof Error ? apiError.message : "Unknown error"
            }`
          )
        );
      }
    } else if (
      smsConfig.provider === "CUSTOM" &&
      config.apiUrl?.includes("smsq.global")
    ) {
      // Handle CUSTOM provider that uses SMSQ API
      try {
        // Extract ApiKey and ClientId from parameters
        const apiKeyMatch = config.parameters?.match(/ApiKey=\{([^}]+)\}/);
        const clientIdMatch = config.parameters?.match(/ClientId=\{([^}]+)\}/);

        if (!apiKeyMatch || !clientIdMatch) {
          return handleApiError(
            new Error(
              "SMSQ ApiKey or ClientId not found in CUSTOM provider parameters"
            )
          );
        }

        const apiKey = apiKeyMatch[1];
        const clientId = clientIdMatch[1];

        // Construct the balance check URL for SMSQ
        const params = new URLSearchParams({
          ApiKey: apiKey,
          ClientId: clientId,
        });

        const balanceUrl = `${config.apiUrl}/Balance?${params.toString()}`;

        // Make request to SMSQ API
        const response = await fetch(balanceUrl, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();

        // Check for SMSQ API response format
        if (result.ErrorCode === 0 && result.Data) {
          const smsBalance = result.Data.find(
            (item: any) => item.PluginType === "SMS"
          );

          // Convert SMSQ response to match SMS in BD format for frontend compatibility
          const balanceData = {
            status: "success",
            mask: 0, // SMSQ doesn't have mask/nonmask distinction
            nonmask: 0,
            voice: 0,
            credits: smsBalance?.Credits || "€0.00",
            provider: "SMSQ",
            message: result.ErrorDescription,
          };

          return createSuccessResponse(balanceData);
        } else {
          throw new Error(
            result.ErrorDescription || "Failed to fetch SMSQ balance"
          );
        }
      } catch (apiError) {
        console.error("SMSQ Balance API Error:", apiError);
        return handleApiError(
          new Error(
            `Failed to fetch SMSQ balance: ${
              apiError instanceof Error ? apiError.message : "Unknown error"
            }`
          )
        );
      }
    } else if (smsConfig.provider === "SMSQ") {
      // For SMSQ, we need apiKey and clientId
      if (!config.apiKey || !config.clientId) {
        return handleApiError(
          new Error("SMSQ API key or Client ID not configured")
        );
      }

      try {
        // Construct the balance check URL for SMSQ
        const params = new URLSearchParams({
          ApiKey: config.apiKey,
          ClientId: config.clientId,
        });

        const balanceUrl = `https://api.smsq.global/api/v2/Balance?${params.toString()}`;

        // Make request to SMSQ API
        const response = await fetch(balanceUrl, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();

        // Check for SMSQ API response format
        if (result.ErrorCode === 0 && result.Data) {
          const smsBalance = result.Data.find(
            (item: any) => item.PluginType === "SMS"
          );

          // Convert SMSQ response to match format for frontend compatibility
          const balanceData = {
            status: "success",
            mask: 0,
            nonmask: 0,
            voice: 0,
            credits: smsBalance?.Credits || "€0.00",
            provider: "SMSQ",
            message:
              result.ErrorDescription || "Balance retrieved successfully",
          };

          return createSuccessResponse(balanceData);
        } else {
          throw new Error(
            result.ErrorDescription || "Failed to fetch SMSQ balance"
          );
        }
      } catch (apiError) {
        console.error("SMSQ Balance API Error:", apiError);
        return handleApiError(
          new Error(
            `Failed to fetch SMSQ balance: ${
              apiError instanceof Error ? apiError.message : "Unknown error"
            }`
          )
        );
      }
    } else if (smsConfig.provider === "REVE_SMS") {
      // For REVE SMS, we need the client ID (can be in clientId or apiKey field)
      const clientId = config.clientId || config.apiKey;
      if (!clientId) {
        return handleApiError(new Error("Client ID not configured"));
      }

      try {
        // Construct the balance check URL for REVE SMS
        const balanceUrl = `https://smpp.revesms.com/sms/smsConfiguration/smsClientBalance.jsp?client=${clientId}`;

        console.log(`REVE SMS Balance URL: ${balanceUrl}`);

        // Make request to REVE SMS API
        const response = await fetch(balanceUrl, {
          method: "GET",
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const responseText = await response.text();
        console.log(`REVE SMS Balance Response: ${responseText}`);

        // Try to parse as JSON first (new format: {"Balance": 4577.30, "CreditLimit": 3.00})
        let balanceData;
        try {
          const jsonData = JSON.parse(responseText);
          if (jsonData.Balance !== undefined) {
            // New JSON format
            balanceData = {
              status: "success",
              mask: 0,
              nonmask: 0,
              voice: 0,
              balance: jsonData.Balance.toFixed(2),
              creditLimit: jsonData.CreditLimit?.toFixed(2) || "0.00",
              credits: jsonData.Balance.toFixed(2),
              provider: "REVE_SMS",
              message: "Balance retrieved successfully",
            };
          } else {
            throw new Error("Invalid JSON format");
          }
        } catch (parseError) {
          // Fallback to plain text format (old format: "1500.50")
          balanceData = {
            status: "success",
            mask: 0,
            nonmask: 0,
            voice: 0,
            balance: responseText.trim(),
            credits: responseText.trim(),
            provider: "REVE_SMS",
            message: "Balance retrieved successfully",
          };
        }

        return createSuccessResponse(balanceData);
      } catch (apiError) {
        console.error("REVE SMS Balance API Error:", apiError);
        return handleApiError(
          new Error(
            `Failed to fetch REVE SMS balance: ${
              apiError instanceof Error ? apiError.message : "Unknown error"
            }`
          )
        );
      }
    } else {
      // Provider doesn't support balance checking
      return handleApiError(
        new Error(
          `Balance checking is not supported for ${smsConfig.provider} provider`
        )
      );
    }
  } catch (error) {
    console.error("GET /sms-balance error:", error);
    return handleApiError(error);
  }
}
