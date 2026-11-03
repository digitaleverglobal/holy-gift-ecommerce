/**
 * ═══════════════════════════════════════════════════════════════
 * EMAIL SERVICE
 * ═══════════════════════════════════════════════════════════════
 *
 * Handles email sending using nodemailer with SMTP configuration.
 * SMTP configuration is stored in the database via admin/settings/email
 *
 * Falls back to environment variables if no database config exists:
 * - SMTP_HOST: SMTP server hostname
 * - SMTP_PORT: SMTP server port (default: 587)
 * - SMTP_USER: SMTP username
 * - SMTP_PASSWORD: SMTP password
 * - SMTP_FROM: Default from email address
 * - SMTP_FROM_NAME: Default from name
 */

import nodemailer from "nodemailer";
import { connectToDatabase } from "@/database/db";
import SMTPConfigModel from "@/features/admin/smtp/schema/smtp.schema";
import { getSiteSettings } from "@/lib/site-settings/server";

/**
 * Sender name when neither the SMTP settings nor the env name one:
 * "<Site Name> Ecommerce" ("Holy Gift Ecommerce" on Holy Gift, as before).
 */
async function defaultFromName(): Promise<string> {
  return (
    process.env.NEXT_PUBLIC_APP_NAME ||
    `${(await getSiteSettings()).siteName} Ecommerce`
  );
}

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

export interface EmailOptions {
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
  from?: string;
  cc?: string | string[];
  bcc?: string | string[];
  attachments?: Array<{
    filename: string;
    content?: string | Buffer;
    path?: string;
  }>;
}

export interface EmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

// ═══════════════════════════════════════════════════════════════
// TRANSPORTER SETUP
// ═══════════════════════════════════════════════════════════════

let transporter: nodemailer.Transporter | null = null;
let cachedConfig: any = null;
let configCacheTime = 0;
const CONFIG_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

/**
 * Fetch SMTP configuration from database (with caching)
 */
async function getSMTPConfig(): Promise<{
  host?: string;
  port?: number;
  secure?: boolean;
  auth?: { user: string; pass: string };
  from_email?: string;
  from_name?: string;
} | null> {
  try {
    // Return cached config if still valid
    const now = Date.now();
    if (cachedConfig && (now - configCacheTime) < CONFIG_CACHE_TTL) {
      return cachedConfig;
    }

    await connectToDatabase();
    const config = await SMTPConfigModel.findOne({ is_active: true }).lean();

    if (!config) {
      return null;
    }

    // Cache the config
    cachedConfig = {
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: {
        user: config.auth?.user,
        pass: config.auth?.pass,
      },
      from_email: config.from_email,
      from_name: config.from_name,
    };
    configCacheTime = now;

    return cachedConfig;
  } catch (error) {
    console.error("[Email Service] Failed to fetch SMTP config from DB:", error);
    return null;
  }
}

/**
 * Get or create the nodemailer transporter
 */
async function getTransporter(): Promise<nodemailer.Transporter | null> {
  if (transporter) {
    return transporter;
  }

  // Check if email is enabled
  const emailEnabled = process.env.EMAIL_ENABLED !== "false";

  if (!emailEnabled) {
    console.log("[Email Service] Email sending is disabled via EMAIL_ENABLED=false");
    return null;
  }

  // Try to get config from database first
  const dbConfig = await getSMTPConfig();

  let smtpHost, smtpPort, smtpSecure, smtpUser, smtpPassword, fromEmail, fromName;

  if (dbConfig) {
    // Use database configuration
    smtpHost = dbConfig.host;
    smtpPort = dbConfig.port;
    smtpSecure = dbConfig.secure;
    smtpUser = dbConfig.auth?.user;
    smtpPassword = dbConfig.auth?.pass;
    fromEmail = dbConfig.from_email;
    fromName = dbConfig.from_name;
    console.log(`[Email Service] Using SMTP config from database`);
  } else {
    // Fall back to environment variables
    smtpHost = process.env.SMTP_HOST;
    smtpPort = parseInt(process.env.SMTP_PORT || "587");
    smtpSecure = smtpPort === 465;
    smtpUser = process.env.SMTP_USER;
    smtpPassword = process.env.SMTP_PASSWORD;
    fromEmail = process.env.SMTP_FROM || process.env.SMTP_USER;
    fromName = process.env.SMTP_FROM_NAME || (await defaultFromName());
    console.log(`[Email Service] No database config found, using environment variables`);
  }

  if (!smtpHost || !smtpUser || !smtpPassword) {
    console.warn(
      "[Email Service] SMTP configuration incomplete. " +
      "Please configure SMTP in admin/settings/email or set environment variables. " +
      "Falling back to console logging."
    );
    return null;
  }

  try {
    transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpSecure,
      auth: {
        user: smtpUser,
        pass: smtpPassword,
      },
      // Add TLS options for better security
      tls: {
        // Do not fail on invalid certs (for self-signed certificates)
        rejectUnauthorized: process.env.NODE_ENV === "production",
      },
    });

    console.log(`[Email Service] Transporter created for ${smtpHost}:${smtpPort}`);
    return transporter;
  } catch (error) {
    console.error("[Email Service] Failed to create transporter:", error);
    return null;
  }
}

/**
 * Get the default from email address
 */
function getFromEmail(defaultName: string): string {
  if (cachedConfig && cachedConfig.from_email) {
    const fromName = cachedConfig.from_name || defaultName;
    return `${fromName} <${cachedConfig.from_email}>`;
  }

  const customFrom = process.env.SMTP_FROM;
  const fromName = process.env.SMTP_FROM_NAME || defaultName;

  if (customFrom) {
    return `${fromName} <${customFrom}>`;
  }

  const smtpUser = process.env.SMTP_USER;
  return `${fromName} <${smtpUser}>`;
}

// ═══════════════════════════════════════════════════════════════
// PUBLIC API
// ═══════════════════════════════════════════════════════════════

/**
 * Send an email
 *
 * @param options Email options (to, subject, html, text, etc.)
 * @returns Promise with result (success, messageId, error)
 */
export async function sendEmail(options: EmailOptions): Promise<EmailResult> {
  try {
    const transporter = await getTransporter();

    // If no transporter (SMTP not configured or disabled), log and return success
    if (!transporter) {
      console.log(`
[Email Service - Console Mode]
─────────────────────────────
To: ${Array.isArray(options.to) ? options.to.join(", ") : options.to}
Subject: ${options.subject}
${options.cc ? `Cc: ${Array.isArray(options.cc) ? options.cc.join(", ") : options.cc}\n` : ""}
${options.bcc ? `Bcc: ${Array.isArray(options.bcc) ? options.bcc.join(", ") : options.bcc}\n` : ""}
${options.text ? `Text: ${options.text}\n` : ""}
${options.html ? `HTML Length: ${options.html.length} chars` : ""}
─────────────────────────────
      `);

      return {
        success: true,
        messageId: "console-mode",
      };
    }

    // Send actual email
    const info = await transporter.sendMail({
      from: options.from || getFromEmail(await defaultFromName()),
      to: options.to,
      cc: options.cc,
      bcc: options.bcc,
      subject: options.subject,
      text: options.text,
      html: options.html,
      attachments: options.attachments,
    });

    console.log(`[Email Service] Email sent: ${info.messageId}`);

    return {
      success: true,
      messageId: info.messageId,
    };
  } catch (error) {
    console.error("[Email Service] Failed to send email:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Send email to multiple recipients
 *
 * @param recipients Array of email addresses
 * @param subject Email subject
 * @param html HTML body
 * @param text Plain text body (optional)
 */
export async function sendBulkEmail(
  recipients: string[],
  subject: string,
  html: string,
  text?: string
): Promise<EmailResult[]> {
  const results: EmailResult[] = [];

  for (const recipient of recipients) {
    const result = await sendEmail({
      to: recipient,
      subject,
      html,
      text,
    });
    results.push(result);
  }

  return results;
}

/**
 * Verify SMTP configuration by sending a test email
 *
 * @param to Email address to send test to
 */
export async function verifyEmailConfig(to: string): Promise<EmailResult> {
  const transporter = await getTransporter();

  if (!transporter) {
    return {
      success: false,
      error: "SMTP not configured. Please configure SMTP in admin/settings/email or set environment variables.",
    };
  }

  try {
    await transporter.verify();
    console.log("[Email Service] SMTP connection verified successfully");

    // Send a test email
    const appName = await defaultFromName();
    const testHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #10b981;">Email Configuration Test</h2>
        <p>This is a test email to verify your SMTP configuration is working correctly.</p>
        <div style="background: #f3f4f6; padding: 16px; border-radius: 8px; margin: 16px 0;">
          <p><strong>Application:</strong> ${appName}</p>
          <p><strong>Environment:</strong> ${process.env.NODE_ENV || "development"}</p>
          <p><strong>Timestamp:</strong> ${new Date().toISOString()}</p>
        </div>
        <p style="color: #6b7280;">If you received this email, your SMTP configuration is working!</p>
      </div>
    `;

    return await sendEmail({
      to,
      subject: `Email Configuration Test - ${appName}`,
      html: testHtml,
      text: "This is a test email to verify your SMTP configuration is working correctly.",
    });
  } catch (error) {
    console.error("[Email Service] SMTP verification failed:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "SMTP verification failed",
    };
  }
}

/**
 * Check if email service is properly configured
 */
export async function isEmailConfigured(): Promise<boolean> {
  const transporter = await getTransporter();
  return transporter !== null;
}

/**
 * Get email configuration status
 */
export async function getEmailConfigStatus(): Promise<{
  configured: boolean;
  source: "database" | "env" | "none";
  host?: string;
  port?: number;
  user?: string;
  from?: string;
  enabled: boolean;
}> {
  const dbConfig = await getSMTPConfig();
  const emailEnabled = process.env.EMAIL_ENABLED !== "false";

  if (dbConfig) {
    return {
      configured: true,
      source: "database",
      host: dbConfig.host,
      port: dbConfig.port,
      user: dbConfig.auth?.user,
      from: dbConfig.from_email,
      enabled: emailEnabled,
    };
  }

  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = process.env.SMTP_PORT;
  const smtpUser = process.env.SMTP_USER;
  const fromEmail = process.env.SMTP_FROM;

  return {
    configured: !!(smtpHost && smtpUser && process.env.SMTP_PASSWORD),
    source: smtpHost ? "env" : "none",
    host: smtpHost,
    port: smtpPort ? parseInt(smtpPort) : undefined,
    user: smtpUser,
    from: fromEmail,
    enabled: emailEnabled,
  };
}
