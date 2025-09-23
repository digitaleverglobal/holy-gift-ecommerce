import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";

export async function POST(request: NextRequest) {
  try {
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

    // Read PDF file as buffer
    const pdfBuffer = Buffer.from(await pdfFile.arrayBuffer());

    // Configure nodemailer transport (use your SMTP credentials)
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    // Prepare mail options
    const mailOptions = {
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: email,
      subject: "Daily Profit/Loss Report",
      // text: `Please find attached the daily profit/loss summary.\n\nSummary:\n${summary}`,
      attachments: [
        {
          filename: pdfFile.name,
          content: pdfBuffer,
          contentType: "application/pdf",
        },
      ],
    };

    // Send email
    await transporter.sendMail(mailOptions);

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Failed to send email" },
      { status: 500 }
    );
  }
}
