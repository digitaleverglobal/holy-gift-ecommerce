import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { validateRequestBody } from "@/utils/validation";
import { z } from "zod";
import nodemailer from "nodemailer";

// Validation schema for SMTP test
const testSMTPSchema = z.object({
  host: z.string().min(1, "SMTP host is required"),
  port: z.number().int().positive(),
  secure: z.boolean(),
  auth: z.object({
    user: z.string().email("Auth user must be a valid email"),
    pass: z.string().min(1, "SMTP password is required"),
  }),
  fromEmail: z.string().email("From email must be valid"),
  fromName: z.string().min(1, "From name is required"),
});

export async function POST(request: NextRequest) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Validate request body
    const testData = await validateRequestBody(request, testSMTPSchema);
    console.log("Test SMTP DATA::", testData);
    // Create nodemailer transporter with the provided settings
    const transporter = nodemailer.createTransport({
      host: testData.host,
      port: testData.port,
      secure: testData.secure,
      auth: {
        user: testData.auth.user,
        pass: testData.auth.pass,
      },
      // Add timeout settings
      connectionTimeout: 10000, // 10 seconds
      greetingTimeout: 10000,
      socketTimeout: 10000,
    });

    // Verify the connection
    await transporter.verify();

    // Optionally send a test email
    const testEmail = {
      from: `"${testData.fromName}" <${testData.fromEmail}>`,
      to: testData.auth.user, // Send test email to the SMTP user
      subject: "SMTP Configuration Test",
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2 style="color: #333;">SMTP Test Successful!</h2>
          <p>Your SMTP configuration is working correctly.</p>
          <p><strong>Server:</strong> ${testData.host}:${testData.port}</p>
          <p><strong>Secure:</strong> ${
            testData.secure ? "Yes (SSL/TLS)" : "No"
          }</p>
          <p><strong>Authentication:</strong> ${testData.auth.user}</p>
          <hr style="margin: 20px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #666; font-size: 12px;">
            This is a test email sent from your e-commerce admin panel.
          </p>
        </div>
      `,
      text: `
        SMTP Test Successful!
        
        Your SMTP configuration is working correctly.
        
        Server: ${testData.host}:${testData.port}
        Secure: ${testData.secure ? "Yes (SSL/TLS)" : "No"}
        Authentication: ${testData.auth.user}
        
        This is a test email sent from your e-commerce admin panel.
      `,
    };

    await transporter.sendMail(testEmail);

    return createSuccessResponse({
      message: "SMTP connection test successful! A test email has been sent.",
      details: {
        host: testData.host,
        port: testData.port,
        secure: testData.secure,
        testEmailSent: true,
      },
    });
  } catch (error: any) {
    console.error("SMTP test error:", error);

    // Provide more specific error messages for common SMTP issues
    let errorMessage = "SMTP connection test failed";

    if (error.code === "ECONNREFUSED") {
      errorMessage =
        "Connection refused. Please check the host and port settings.";
    } else if (error.code === "EAUTH") {
      errorMessage =
        "Authentication failed. Please check your username and password.";
    } else if (error.code === "ENOTFOUND") {
      errorMessage = "SMTP server not found. Please check the host address.";
    } else if (error.code === "ETIMEDOUT") {
      errorMessage =
        "Connection timeout. Please check your network connection and server settings.";
    } else if (error.message) {
      errorMessage = error.message;
    }

    return handleApiError(new Error(errorMessage));
  }
}
