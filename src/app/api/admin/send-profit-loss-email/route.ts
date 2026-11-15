import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import "@/database/models"; // Ensure all models are registered
import SMTPConfigModel from "@/features/admin/smtp/schema/smtp.schema";
import { getSiteSettings } from "@/lib/site-settings/server";

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Email signature: "<site name> Team"
    const { siteName } = await getSiteSettings();

    const formData = await request.formData();
    const email = formData.get("email") as string;
    const summary = formData.get("summary") as string;
    const pdfFile = formData.get("pdf") as File;

    if (!email || !pdfFile) {
      return NextResponse.json(
        { success: false, error: "Missing email or PDF" },
        { status: 400 }
      );
    }

    // Connect to database and get active SMTP configuration
    await connectToDatabase();
    const smtpConfig = await SMTPConfigModel.findOne({ is_active: true });

    if (!smtpConfig) {
      return NextResponse.json(
        {
          success: false,
          error:
            "No active SMTP configuration found. Please configure SMTP settings first.",
        },
        { status: 400 }
      );
    }

    // Read PDF file as buffer
    const pdfBuffer = Buffer.from(await pdfFile.arrayBuffer());

    // Parse summary if it's a string
    let parsedSummary = null;
    try {
      parsedSummary =
        typeof summary === "string" ? JSON.parse(summary) : summary;
    } catch (e) {
      console.log("Could not parse summary, using raw text");
    }

    // Create HTML email body with professional template
    const createEmailHTML = (summaryData: any) => {
      if (!summaryData) {
        return `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">Daily Profit/Loss Report</h2>
            <p>Dear User,</p>
            <p>Please find attached your Daily Profit/Loss Report.</p>
            <p>Best regards,<br>${siteName} Team</p>
          </div>
        `;
      }

      const date = new Date(summaryData.date).toLocaleDateString();
      const isProfit = summaryData.totalProfit >= 0;
      const profitColor = isProfit ? "#16a34a" : "#dc2626";
      const profitText = isProfit ? "Profit" : "Loss";

      return `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Daily Profit/Loss Report</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          
          <!-- Header -->
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
            <h1 style="margin: 0; font-size: 28px;">📊 Daily Profit/Loss Report</h1>
            <p style="margin: 10px 0 0 0; font-size: 18px; opacity: 0.9;">Date: ${date}</p>
          </div>

          <!-- Main Content -->
          <div style="background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e9ecef;">
            
            <p style="font-size: 16px; margin-bottom: 25px;">Dear User,</p>
            
            <p style="font-size: 16px; margin-bottom: 30px;">
              Please find attached your comprehensive Daily Profit/Loss Report with detailed analysis.
            </p>

            <!-- Summary Cards - Table Layout for Better Email Client Support -->
            <table style="width: 100%; margin-bottom: 30px;" cellpadding="0" cellspacing="0">
              <tr>
                <!-- Total Products -->
                <td style="width: 48%; padding-right: 2%;">
                  <div style="background: white; padding: 20px; border-radius: 8px; border-left: 4px solid #3b82f6; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                    <h3 style="margin: 0 0 10px 0; color: #3b82f6; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Total Products</h3>
                    <p style="margin: 0; font-size: 24px; font-weight: bold; color: #1f2937;">${
                      summaryData.totalProducts
                    }</p>
                  </div>
                </td>
                <!-- Total Revenue -->
                <td style="width: 48%; padding-left: 2%;">
                  <div style="background: white; padding: 20px; border-radius: 8px; border-left: 4px solid #10b981; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                    <h3 style="margin: 0 0 10px 0; color: #10b981; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Total Revenue</h3>
                    <p style="margin: 0; font-size: 24px; font-weight: bold; color: #1f2937;">৳${summaryData.totalRevenue.toLocaleString()}</p>
                  </div>
                </td>
              </tr>
            </table>

            <table style="width: 100%; margin-bottom: 30px;" cellpadding="0" cellspacing="0">
              <tr>
                <!-- Total Cost -->
                <td style="width: 48%; padding-right: 2%;">
                  <div style="background: white; padding: 20px; border-radius: 8px; border-left: 4px solid #f59e0b; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                    <h3 style="margin: 0 0 10px 0; color: #f59e0b; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Total Cost</h3>
                    <p style="margin: 0; font-size: 24px; font-weight: bold; color: #1f2937;">৳${summaryData.totalCost.toLocaleString()}</p>
                  </div>
                </td>
                <!-- Net Profit/Loss -->
                <td style="width: 48%; padding-left: 2%;">
                  <div style="background: white; padding: 20px; border-radius: 8px; border-left: 4px solid ${profitColor}; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                    <h3 style="margin: 0 0 10px 0; color: ${profitColor}; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Net ${profitText}</h3>
                    <p style="margin: 0; font-size: 24px; font-weight: bold; color: ${profitColor};">৳${Math.abs(
        summaryData.totalProfit
      ).toLocaleString()}</p>
                  </div>
                </td>
              </tr>
            </table>

            <!-- Profit Margin -->
            <div style="background: white; padding: 20px; border-radius: 8px; border-left: 4px solid #8b5cf6; margin-bottom: 30px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
              <h3 style="margin: 0 0 10px 0; color: #8b5cf6; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Profit Margin</h3>
              <p style="margin: 0; font-size: 24px; font-weight: bold; color: #1f2937;">${summaryData.profitMargin.toFixed(
                2
              )}%</p>
            </div>

            <!-- Additional Expenses -->
            ${
              summaryData.marketingSpends > 0 || summaryData.otherExpenses > 0
                ? `
            <div style="background: white; padding: 20px; border-radius: 8px; margin-bottom: 30px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
              <h3 style="margin: 0 0 15px 0; color: #6b7280; font-size: 16px;">Additional Expenses</h3>
              ${
                summaryData.marketingSpends > 0
                  ? `<p style="margin: 5px 0; color: #374151;">Marketing Spends: ৳${summaryData.marketingSpends.toLocaleString()}</p>`
                  : ""
              }
              ${
                summaryData.otherExpenses > 0
                  ? `<p style="margin: 5px 0; color: #374151;">Other Expenses: ৳${summaryData.otherExpenses.toLocaleString()}</p>`
                  : ""
              }
            </div>
            `
                : ""
            }

            <!-- Product Summary -->
            ${
              summaryData.products && summaryData.products.length > 0
                ? `
            <div style="background: white; padding: 20px; border-radius: 8px; margin-bottom: 30px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
              <h3 style="margin: 0 0 15px 0; color: #374151; font-size: 16px;">Top Performing Products</h3>
              <table style="width: 100%;" cellpadding="0" cellspacing="0">
                ${summaryData.products
                  .slice(0, 5)
                  .map(
                    (product: any) => `
                  <tr style="border-bottom: 1px solid #e5e7eb;">
                    <td style="padding: 10px 0; width: 60%;">
                      <p style="margin: 0; font-weight: bold; color: #1f2937; font-size: 14px;">${
                        product.title
                      }</p>
                      <p style="margin: 2px 0 0 0; font-size: 12px; color: #6b7280;">Units Sold: ${
                        product.unitsSold
                      } | SKU: ${product.SKU}</p>
                    </td>
                    <td style="padding: 10px 0; text-align: right; width: 40%;">
                      <p style="margin: 0; font-weight: bold; color: ${
                        product.profit >= 0 ? "#16a34a" : "#dc2626"
                      }; font-size: 14px;">৳${product.profit.toLocaleString()}</p>
                      <p style="margin: 2px 0 0 0; font-size: 12px; color: #6b7280;">Revenue: ৳${product.totalRevenue.toLocaleString()}</p>
                    </td>
                  </tr>
                `
                  )
                  .join("")}
              </table>
            </div>
            `
                : ""
            }

            <!-- Footer Message -->
            <div style="text-align: center; padding: 30px 0 10px 0;">
              <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">
                📎 <strong>Detailed PDF report is attached</strong> for your complete analysis and records.
              </p>
              
              <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 8px;">
                <p style="margin: 0; font-size: 16px;">
                  Best regards,<br>
                  <strong>${siteName} Team</strong>
                </p>
                <p style="margin: 10px 0 0 0; font-size: 14px; opacity: 0.9;">
                  Generated on ${new Date().toLocaleString()}
                </p>
              </div>
            </div>

          </div>
        </body>
        </html>
      `;
    };

    const emailHTML = createEmailHTML(parsedSummary);
    const emailText = parsedSummary
      ? `Daily Profit/Loss Report - ${new Date(
          parsedSummary.date
        ).toLocaleDateString()}

Total Products: ${parsedSummary.totalProducts}
Total Revenue: ৳${parsedSummary.totalRevenue?.toLocaleString() || 0}
Total Cost: ৳${parsedSummary.totalCost?.toLocaleString() || 0}
Net ${parsedSummary.totalProfit >= 0 ? "Profit" : "Loss"}: ৳${Math.abs(
          parsedSummary.totalProfit || 0
        ).toLocaleString()}
Profit Margin: ${parsedSummary.profitMargin?.toFixed(2) || 0}%

Please find the detailed PDF report attached.

Best regards,
${siteName} Team`
      : `Please find attached your Daily Profit/Loss Report.\n\nBest regards,\n${siteName} Team`;

    // Prepare mail options with HTML template
    const reportDate = parsedSummary
      ? new Date(parsedSummary.date).toLocaleDateString()
      : new Date().toLocaleDateString();
    const mailOptions = {
      from: `"${smtpConfig.from_name}" <${smtpConfig.from_email}>`,
      to: email,
      subject: `📊 Daily Profit/Loss Report - ${reportDate}`,
      text: emailText,
      html: emailHTML,
      replyTo: smtpConfig.reply_to || smtpConfig.from_email,
      attachments: [
        {
          filename:
            pdfFile.name ||
            `profit-loss-report-${reportDate.replace(/\//g, "-")}.pdf`,
          content: pdfBuffer,
          contentType: "application/pdf",
        },
      ],
    };

    // Configure nodemailer transport using database SMTP config
    const transporter = nodemailer.createTransport({
      host: smtpConfig.host,
      port: smtpConfig.port,
      secure: smtpConfig.secure,
      auth: {
        user: smtpConfig.auth.user,
        pass: smtpConfig.auth.pass,
      },
      // Add connection timeout settings for production
      connectionTimeout: 10000, // 10 seconds
      greetingTimeout: 10000,
      socketTimeout: 30000, // 30 seconds
    });

    // Send email in background (fire and forget) to avoid timeout
    const sendEmailAsync = async () => {
      try {
        await transporter.sendMail(mailOptions);
        console.log(`✅ Email sent successfully to: ${email}`);
      } catch (error: any) {
        console.error("❌ Background email send failed:", error);
        console.error("Email:", email);
        console.error("Error details:", {
          code: error.code,
          message: error.message,
        });
      }
    };

    // Start sending email in background without awaiting
    sendEmailAsync();

    // Return success immediately without waiting for email to send
    return NextResponse.json({
      success: true,
      message: "Email is being sent. You will receive it shortly!",
    });
  } catch (error: any) {
    console.error("Failed to process email request:", error);

    // More detailed error handling
    let errorMessage = "Failed to process email request";

    if (error.message) {
      errorMessage = error.message;
    }

    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}
