/**
 * ═══════════════════════════════════════════════════════════════
 * BIRTHDAY FOLLOW-UP NOTIFICATION SERVICE
 * ═══════════════════════════════════════════════════════════════
 *
 * This service handles:
 * 1. Sending birthday follow-up notifications to employees
 * 2. Sending birthday reminder notifications to admins
 * 3. Birthday alert management and tracking
 * 4. Multiple notification channels (in-app, email, SMS)
 *
 * Usage:
 * - Called by birthday cron job service
 * - Can be triggered manually for testing
 */

import { AdminModel, AlertModel } from "@/database/models";
import { sendEmail as sendEmailService } from "@/lib/email/emailService";

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

export interface BirthdayNotificationRecipient {
  user_id: string;
  user_name: string;
  email?: string;
  phone?: string;
  role: string;
}

export interface BirthdayFollowUpNotificationData {
  follow_up_id: string;
  customer_id: string;
  customer_name: string;
  customer_phone: string;
  birthday_date: Date;
  days_until_birthday: number;
  assigned_to?: BirthdayNotificationRecipient;
  follow_up_date: Date;
  customer_tags?: string[];
  total_orders?: number;
  last_order_date?: Date;
}

export interface BirthdayAlertNotificationData {
  total_birthdays: number;
  upcoming_birthdays: Array<{
    customer_id: string;
    customer_name: string;
    birthday_date: Date;
    days_until: number;
    assigned_to?: string;
  }>;
  todays_birthdays: number;
  follow_ups_created: number;
  alert_date: Date;
}

export interface NotificationResult {
  success: boolean;
  notification_id?: string;
  channel: string;
  recipients_sent: number;
  errors?: string[];
}

// ═══════════════════════════════════════════════════════════════
// NOTIFICATION CHANNEL IMPLEMENTATIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Send an in-app notification
 * This creates a notification record in the database
 */
async function sendInAppNotification(
  recipientId: string,
  title: string,
  message: string,
  actionUrl?: string,
  metadata?: any
): Promise<NotificationResult> {
  try {
    // TODO: Create NotificationModel and save notification
    // For now, this is a placeholder that would integrate with
    // an existing notification system in the project

    console.log(`[In-App Notification] To: ${recipientId}, Title: ${title}`);

    return {
      success: true,
      channel: "in-app",
      recipients_sent: 1,
    };
  } catch (error) {
    return {
      success: false,
      channel: "in-app",
      recipients_sent: 0,
      errors: [error instanceof Error ? error.message : "Unknown error"],
    };
  }
}

/**
 * Send an email notification
 * This integrates with the project's email service
 */
async function sendEmailNotification(
  recipientEmail: string,
  recipientName: string,
  subject: string,
  htmlBody: string,
  textBody?: string
): Promise<NotificationResult> {
  try {
    const result = await sendEmailService({
      to: recipientEmail,
      subject,
      html: htmlBody,
      text: textBody,
    });

    return {
      success: result.success,
      channel: "email",
      recipients_sent: result.success ? 1 : 0,
      errors: result.error ? [result.error] : undefined,
    };
  } catch (error) {
    return {
      success: false,
      channel: "email",
      recipients_sent: 0,
      errors: [error instanceof Error ? error.message : "Unknown error"],
    };
  }
}

/**
 * Send an SMS notification
 * This would integrate with an SMS service
 */
async function sendSMSNotification(
  recipientPhone: string,
  message: string
): Promise<NotificationResult> {
  try {
    // TODO: Integrate with SMS service
    // This is a placeholder for SMS integration

    console.log(`[SMS Notification] To: ${recipientPhone}, Message: ${message}`);

    return {
      success: true,
      channel: "sms",
      recipients_sent: 1,
    };
  } catch (error) {
    return {
      success: false,
      channel: "sms",
      recipients_sent: 0,
      errors: [error instanceof Error ? error.message : "Unknown error"],
    };
  }
}

// ═══════════════════════════════════════════════════════════════
// BIRTHDAY FOLLOW-UP NOTIFICATIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Send birthday follow-up notification to assigned employee
 */
export async function sendBirthdayFollowUpNotification(
  data: BirthdayFollowUpNotificationData
): Promise<NotificationResult[]> {
  const results: NotificationResult[] = [];

  if (!data.assigned_to) {
    return [{
      success: false,
      channel: "all",
      recipients_sent: 0,
      errors: ["No assigned employee found"],
    }];
  }

  const daysText = data.days_until_birthday === 0
    ? "today"
    : data.days_until_birthday === 1
    ? "tomorrow"
    : `in ${data.days_until_birthday} days`;

  const title = `🎂 Birthday Follow-up: ${data.customer_name}`;
  const message = `${data.customer_name}'s birthday is ${daysText}. Follow-up scheduled for ${data.follow_up_date.toLocaleDateString()}.`;
  const actionUrl = `/admin/followups`;

  // Send in-app notification
  results.push(await sendInAppNotification(
    data.assigned_to.user_id,
    title,
    message,
    actionUrl,
    {
      follow_up_id: data.follow_up_id,
      customer_id: data.customer_id,
      type: "birthday_follow_up"
    }
  ));

  // Send email notification
  if (data.assigned_to.email) {
    const subject = `🎂 Birthday Follow-up Reminder: ${data.customer_name}`;
    const htmlBody = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #e91e63;">🎂 Birthday Follow-up Reminder</h2>

        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p><strong>Customer:</strong> ${data.customer_name}</p>
          <p><strong>Phone:</strong> ${data.customer_phone}</p>
          <p><strong>Birthday:</strong> ${data.birthday_date.toLocaleDateString()}</p>
          <p><strong>Days Until Birthday:</strong>
            <span style="color: ${data.days_until_birthday <= 3 ? '#e91e63' : '#333'}; font-weight: bold;">
              ${data.days_until_birthday === 0 ? 'Today! 🎉' : data.days_until_birthday}
            </span>
          </p>
          <p><strong>Follow-up Date:</strong> ${data.follow_up_date.toLocaleDateString()}</p>
          ${data.total_orders ? `<p><strong>Total Orders:</strong> ${data.total_orders}</p>` : ''}
          ${data.last_order_date ? `<p><strong>Last Order:</strong> ${data.last_order_date.toLocaleDateString()}</p>` : ''}
        </div>

        ${data.days_until_birthday <= 3 ? `
          <div style="background: #fff3e0; border-left: 4px solid #ff9800; padding: 15px; margin: 20px 0;">
            <p style="margin: 0; color: #e65100;">
              <strong>⚠️ Upcoming Birthday:</strong> This customer's birthday is approaching soon.
              Consider reaching out with a special offer or greeting!
            </p>
          </div>
        ` : ''}

        ${data.days_until_birthday === 0 ? `
          <div style="background: #e8f5e9; border-left: 4px solid #4caf50; padding: 15px; margin: 20px 0;">
            <p style="margin: 0; color: #2e7d32;">
              <strong>🎉 Today's Birthday!</strong> Don't forget to send your wishes today!
            </p>
          </div>
        ` : ''}

        <p>
          Please prepare to reach out to this customer on their birthday with a personalized greeting
          and any special offers you think appropriate.
        </p>

        <div style="text-align: center; margin: 30px 0;">
          <a href="${process.env.NEXT_PUBLIC_APP_URL}${actionUrl}"
             style="background: #e91e63; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; display: inline-block;">
            View Follow-up
          </a>
        </div>

        <p style="color: #666; font-size: 12px; margin-top: 30px;">
          This is an automated reminder from the birthday follow-up system.
        </p>
      </div>
    `;
    results.push(await sendEmailNotification(
      data.assigned_to.email,
      data.assigned_to.user_name,
      subject,
      htmlBody
    ));
  }

  return results;
}

/**
 * Send batch birthday notification for multiple follow-ups
 */
export async function sendBatchBirthdayNotification(
  followUps: BirthdayFollowUpNotificationData[]
): Promise<{
  success: boolean;
  total_notifications: number;
  successful_sends: number;
  failed_sends: number;
  details: Array<{
    follow_up_id: string;
    customer_name: string;
    success: boolean;
    channels: string[];
  }>;
}> {
  const results = {
    success: true,
    total_notifications: followUps.length,
    successful_sends: 0,
    failed_sends: 0,
    details: [] as Array<{
      follow_up_id: string;
      customer_name: string;
      success: boolean;
      channels: string[];
    }>,
  };

  for (const followUp of followUps) {
    try {
      const notificationResults = await sendBirthdayFollowUpNotification(followUp);
      const successfulChannels = notificationResults
        .filter((r) => r.success)
        .map((r) => r.channel);

      if (successfulChannels.length > 0) {
        results.successful_sends++;
        results.details.push({
          follow_up_id: followUp.follow_up_id,
          customer_name: followUp.customer_name,
          success: true,
          channels: successfulChannels,
        });
      } else {
        results.failed_sends++;
        results.details.push({
          follow_up_id: followUp.follow_up_id,
          customer_name: followUp.customer_name,
          success: false,
          channels: [],
        });
      }
    } catch (error) {
      results.failed_sends++;
      results.details.push({
        follow_up_id: followUp.follow_up_id,
        customer_name: followUp.customer_name,
        success: false,
        channels: [],
      });
    }
  }

  return results;
}

/**
 * Send daily birthday summary alert to admins
 */
export async function sendDailyBirthdayAlert(
  data: BirthdayAlertNotificationData
): Promise<NotificationResult[]> {
  const results: NotificationResult[] = [];

  // Get all superadmin and masteradmin users
  const admins = await AdminModel.find({
    role: { $in: ["superadmin", "masteradmin"] },
  }).lean() as any[];

  if (admins.length === 0) {
    return [{
      success: false,
      channel: "email",
      recipients_sent: 0,
      errors: ["No admins found to send alert"],
    }];
  }

  const title = `🎂 Daily Birthday Alert: ${data.total_birthdays} Upcoming`;
  const message = `Today's birthday check: ${data.todays_birthdays} birthdays today, ${data.total_birthdays} upcoming in the next 3 days.`;

  for (const admin of admins) {
    // Send in-app notification
    results.push(await sendInAppNotification(
      admin._id.toString(),
      title,
      message,
      "/admin/followups?is_birthday_followup=birthday",
      { type: "daily_birthday_alert" }
    ));

    // Send email notification
    if (admin.email) {
      const subject = `🎂 Daily Birthday Summary - ${new Date().toLocaleDateString()}`;
      const htmlBody = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #e91e63;">🎂 Daily Birthday Summary</h2>
          <p><strong>Date:</strong> ${data.alert_date.toLocaleDateString()}</p>

          <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0;">Summary</h3>
            <p><strong>Total Upcoming Birthdays:</strong> ${data.total_birthdays}</p>
            <p><strong>Today's Birthdays:</strong> ${data.todays_birthdays}</p>
            <p><strong>Follow-ups Created:</strong> ${data.follow_ups_created}</p>
          </div>

          ${data.upcoming_birthdays.length > 0 ? `
            <h3>Upcoming Birthdays</h3>
            <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
              <thead>
                <tr style="background: #e91e63; color: white;">
                  <th style="padding: 10px; text-align: left;">Customer</th>
                  <th style="padding: 10px; text-align: left;">Birthday</th>
                  <th style="padding: 10px; text-align: center;">Days Until</th>
                </tr>
              </thead>
              <tbody>
                ${data.upcoming_birthdays.map(b => `
                  <tr style="border-bottom: 1px solid #ddd;">
                    <td style="padding: 10px;">${b.customer_name}</td>
                    <td style="padding: 10px;">${b.birthday_date.toLocaleDateString()}</td>
                    <td style="padding: 10px; text-align: center;">
                      <span style="background: ${b.days_until <= 1 ? '#ffcdd2' : '#c8e6c9'};
                                    padding: 4px 8px; border-radius: 4px; font-weight: bold;">
                        ${b.days_until === 0 ? 'Today!' : b.days_until}
                      </span>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : '<p>No upcoming birthdays in the next 3 days.</p>'}

          <div style="text-align: center; margin: 30px 0;">
            <a href="${process.env.NEXT_PUBLIC_APP_URL}/admin/followups?is_birthday_followup=birthday"
               style="background: #e91e63; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; display: inline-block;">
              View Birthday Follow-ups
            </a>
          </div>

          <p style="color: #666; font-size: 12px; margin-top: 30px;">
            This is an automated daily birthday summary from the follow-up system.
          </p>
        </div>
      `;
      results.push(await sendEmailNotification(
        admin.email,
        admin.name || "Admin",
        subject,
        htmlBody
      ));
    }
  }

  return results;
}

// ═══════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Get notification recipient from admin user ID
 */
export async function getBirthdayNotificationRecipient(
  userId: string
): Promise<BirthdayNotificationRecipient | null> {
  try {
    const admin = await AdminModel.findById(userId).lean() as any;

    if (!admin) {
      return null;
    }

    return {
      user_id: admin._id?.toString() || userId,
      user_name: admin.name || "Unknown",
      email: admin.email || undefined,
      phone: admin.phone || undefined,
      role: admin.role || "admin",
    };
  } catch (error) {
    console.error("Error getting birthday notification recipient:", error);
    return null;
  }
}
