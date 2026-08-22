/**
 * ═══════════════════════════════════════════════════════════════
 * BIRTHDAY FOLLOW-UP CRON JOB SERVICE
 * ═══════════════════════════════════════════════════════════════
 *
 * This service handles:
 * 1. Daily scheduled birthday follow-up checks
 * 2. Creating follow-ups for upcoming birthdays
 * 3. Sending notifications to assigned employees
 * 4. Sending daily birthday summary to admins
 * 5. Job execution tracking and logging
 *
 * Usage:
 * - Run as a cron job (recommended: daily at 9:00 AM)
 * - Can also be triggered manually via API endpoint
 * - Supports dry-run mode for testing
 */

import { checkAndCreateBirthdayFollowUps } from "./birthdayFollowupService";
import {
  sendBirthdayFollowUpNotification,
  sendDailyBirthdayAlert,
  getBirthdayNotificationRecipient,
} from "./birthdayNotificationService";
import { FollowUpModel } from "@/database/models";
import { CustomerModel } from "@/database/models";
import mongoose from "mongoose";

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

export interface BirthdayCronJobResult {
  success: boolean;
  timestamp: Date;
  execution_time_ms: number;
  mode: "scheduled" | "manual" | "dry-run";
  summary: {
    total_customers_checked: number;
    upcoming_birthdays_found: number;
    todays_birthdays_found: number;
    follow_ups_created: number;
    follow_ups_skipped: number; // already existed
    notifications_sent: number;
    notifications_failed: number;
    admin_alerts_sent: number;
  };
  details: {
    upcoming_birthdays: Array<{
      customer_id: string;
      customer_name: string;
      birthday_date: Date;
      days_until: number;
      follow_up_created: boolean;
      follow_up_id?: string;
      notification_sent: boolean;
    }>;
    todays_birthdays: Array<{
      customer_id: string;
      customer_name: string;
      birthday_date: Date;
      follow_up_exists: boolean;
    }>;
  };
  errors: string[];
}

export interface BirthdayCronJobOptions {
  daysAhead?: number; // Days to look ahead for birthdays (default: 3)
  createFollowUps?: boolean; // Actually create follow-ups (default: true)
  sendNotifications?: boolean; // Send notifications to employees (default: true)
  sendAdminAlert?: boolean; // Send daily summary to admins (default: true)
  dryRun?: boolean; // Test mode without creating follow-ups (default: false)
}

// ═══════════════════════════════════════════════════════════════
// CRON JOB FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Run the birthday follow-up cron job
 * This is the main entry point for scheduled execution
 */
export async function runBirthdayCronJob(
  options: BirthdayCronJobOptions = {}
): Promise<BirthdayCronJobResult> {
  const startTime = Date.now();
  const mode = options.dryRun ? "dry-run" : options.sendAdminAlert ? "scheduled" : "manual";

  const result: BirthdayCronJobResult = {
    success: false,
    timestamp: new Date(),
    execution_time_ms: 0,
    mode,
    summary: {
      total_customers_checked: 0,
      upcoming_birthdays_found: 0,
      todays_birthdays_found: 0,
      follow_ups_created: 0,
      follow_ups_skipped: 0,
      notifications_sent: 0,
      notifications_failed: 0,
      admin_alerts_sent: 0,
    },
    details: {
      upcoming_birthdays: [],
      todays_birthdays: [],
    },
    errors: [],
  };

  try {
    const daysAhead = options.daysAhead ?? 3;

    // Step 1: Get upcoming birthdays
    console.log(`[Birthday Cron Job] Checking for birthdays in the next ${daysAhead} days...`);

    const upcomingBirthdays = await getUpcomingBirthdaysData(daysAhead);
    result.summary.total_customers_checked = upcomingBirthdays.total_checked;
    result.summary.upcoming_birthdays_found = upcomingBirthdays.birthdays.length;

    console.log(`[Birthday Cron Job] Found ${upcomingBirthdays.birthdays.length} upcoming birthdays`);

    // Step 2: Get today's birthdays
    const todaysBirthdays = await getTodaysBirthdaysData();
    result.summary.todays_birthdays_found = todaysBirthdays.length;

    console.log(`[Birthday Cron Job] Found ${todaysBirthdays.length} birthdays today`);

    // Step 3: Create follow-ups if not in dry-run mode
    if (options.createFollowUps !== false && !options.dryRun) {
      console.log("[Birthday Cron Job] Creating follow-ups...");

      const followUpResult = await checkAndCreateBirthdayFollowUps({
        daysAhead,
        createFollowUps: true,
        assignToAllEmployees: false, // Use default assignment logic
        dryRun: false,
      });

      if (followUpResult.success) {
        result.summary.follow_ups_created = followUpResult.created_follow_ups || 0;
        result.summary.follow_ups_skipped = followUpResult.skipped_duplicates || 0;

        // Populate details with follow-up creation results
        result.details.upcoming_birthdays = await Promise.all(
          upcomingBirthdays.birthdays.map(async (birthday) => {
            const scheduleDate = getNextBirthdayDate(birthday.date_of_birth!);
            const existingFollowUp = await FollowUpModel.findOne({
              customer_id: birthday._id,
              is_birthday_followup: true,
              schedule_date: scheduleDate,
            }).lean();

            return {
              customer_id: birthday._id.toString(),
              customer_name: birthday.name,
              birthday_date: birthday.date_of_birth!,
              days_until: birthday.days_until,
              follow_up_created: !!existingFollowUp || followUpResult.created_follow_ups > 0,
              follow_up_id: existingFollowUp?._id?.toString(),
              notification_sent: false, // Will be updated in next step
            };
          })
        );
      } else {
        result.errors.push(followUpResult.error || "Failed to create follow-ups");
      }
    } else if (options.dryRun) {
      console.log("[Birthday Cron Job] DRY RUN MODE - No follow-ups will be created");

      // In dry-run mode, just report what would happen
      result.details.upcoming_birthdays = upcomingBirthdays.birthdays.map((birthday) => ({
        customer_id: birthday._id.toString(),
        customer_name: birthday.name,
        birthday_date: birthday.date_of_birth!,
        days_until: birthday.days_until,
        follow_up_created: false,
        notification_sent: false,
      }));
    } else {
      // Populate details without creating follow-ups
      result.details.upcoming_birthdays = await Promise.all(
        upcomingBirthdays.birthdays.map(async (birthday) => {
          const scheduleDate = getNextBirthdayDate(birthday.date_of_birth!);
          const existingFollowUp = await FollowUpModel.findOne({
            customer_id: birthday._id,
            is_birthday_followup: true,
            schedule_date: scheduleDate,
          }).lean();

          return {
            customer_id: birthday._id.toString(),
            customer_name: birthday.name,
            birthday_date: birthday.date_of_birth!,
            days_until: birthday.days_until,
            follow_up_created: !!existingFollowUp,
            follow_up_id: existingFollowUp?._id?.toString(),
            notification_sent: false,
          };
        })
      );
    }

    // Step 4: Populate today's birthdays details
    result.details.todays_birthdays = await Promise.all(
      todaysBirthdays.map(async (customer) => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const existingFollowUp = await FollowUpModel.findOne({
          customer_id: customer._id,
          is_birthday_followup: true,
          schedule_date: today,
        }).lean();

        return {
          customer_id: customer._id.toString(),
          customer_name: customer.name,
          birthday_date: customer.date_of_birth!,
          follow_up_exists: !!existingFollowUp,
        };
      })
    );

    // Step 5: Send notifications to employees
    if (options.sendNotifications !== false && !options.dryRun) {
      console.log("[Birthday Cron Job] Sending notifications to employees...");

      const notificationResults = await sendBirthdayFollowUpNotifications(
        result.details.upcoming_birthdays.filter((b) => b.follow_up_created)
      );

      result.summary.notifications_sent = notificationResults.successful;
      result.summary.notifications_failed = notificationResults.failed;

      // Update notification status in details
      notificationResults.details.forEach((detail) => {
        const birthdayDetail = result.details.upcoming_birthdays.find(
          (b) => b.customer_id === detail.customer_id
        );
        if (birthdayDetail) {
          birthdayDetail.notification_sent = detail.success;
        }
      });
    }

    // Step 6: Send daily alert to admins
    if (options.sendAdminAlert !== false && !options.dryRun) {
      console.log("[Birthday Cron Job] Sending daily alert to admins...");

      const alertResults = await sendDailyBirthdayAlert({
        total_birthdays: result.summary.upcoming_birthdays_found,
        upcoming_birthdays: result.details.upcoming_birthdays.map((b) => ({
          customer_id: b.customer_id,
          customer_name: b.customer_name,
          birthday_date: b.birthday_date,
          days_until: b.days_until,
        })),
        todays_birthdays: result.summary.todays_birthdays_found,
        follow_ups_created: result.summary.follow_ups_created,
        alert_date: new Date(),
      });

      result.summary.admin_alerts_sent = alertResults.filter((r) => r.success).length;
    }

    result.success = true;
    console.log(`[Birthday Cron Job] Completed successfully in ${Date.now() - startTime}ms`);
  } catch (error) {
    console.error("[Birthday Cron Job] Error:", error);
    result.errors.push(
      error instanceof Error ? error.message : "Unknown error in birthday cron job"
    );
  }

  result.execution_time_ms = Date.now() - startTime;
  return result;
}

/**
 * Get upcoming birthdays data
 */
async function getUpcomingBirthdaysData(daysAhead: number) {
  try {
    await mongoose.connection.db;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get all active customers with birthdays
    const allCustomers = await CustomerModel.find({
      status: "active",
      date_of_birth: { $exists: true, $ne: null },
    })
      .select("_id name phone date_of_birth")
      .lean() as any[];

    // Filter for upcoming birthdays
    const upcomingBirthdays = allCustomers
      .map((customer) => {
        const nextBirthday = getNextBirthdayDate(customer.date_of_birth);
        const daysUntil = Math.ceil(
          (nextBirthday.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
        );

        return {
          ...customer,
          nextBirthday,
          days_until: daysUntil,
        };
      })
      .filter((customer) => customer.days_until >= 0 && customer.days_until <= daysAhead)
      .sort((a, b) => a.days_until - b.days_until);

    return {
      total_checked: allCustomers.length,
      birthdays: upcomingBirthdays,
    };
  } catch (error) {
    console.error("Error getting upcoming birthdays data:", error);
    return { total_checked: 0, birthdays: [] };
  }
}

/**
 * Get today's birthdays
 */
async function getTodaysBirthdaysData() {
  try {
    const today = new Date();
    const currentMonth = today.getMonth() + 1;
    const currentDay = today.getDate();

    const todaysBirthdays = await CustomerModel.find({
      status: "active",
      date_of_birth: { $exists: true, $ne: null },
    })
      .select("_id name phone date_of_birth")
      .lean() as any[];

    // Filter for today's birthdays
    return todaysBirthdays.filter((customer) => {
      const dob = new Date(customer.date_of_birth);
      return dob.getMonth() + 1 === currentMonth && dob.getDate() === currentDay;
    });
  } catch (error) {
    console.error("Error getting today's birthdays:", error);
    return [];
  }
}

/**
 * Get next birthday date for a given date of birth
 */
function getNextBirthdayDate(dateOfBirth: Date): Date {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const birthDate = new Date(dateOfBirth);
  const currentYear = today.getFullYear();

  // Set birthday for this year
  let nextBirthday = new Date(currentYear, birthDate.getMonth(), birthDate.getDate());

  // If birthday has passed this year, use next year
  if (nextBirthday < today) {
    nextBirthday = new Date(currentYear + 1, birthDate.getMonth(), birthDate.getDate());
  }

  return nextBirthday;
}

/**
 * Send birthday follow-up notifications to employees
 */
async function sendBirthdayFollowUpNotifications(
  birthdays: Array<{
    customer_id: string;
    customer_name: string;
    birthday_date: Date;
    days_until: number;
    follow_up_id?: string;
  }>
): Promise<{
  successful: number;
  failed: number;
  details: Array<{
    customer_id: string;
    customer_name: string;
    success: boolean;
  }>;
}> {
  const results = {
    successful: 0,
    failed: 0,
    details: [] as Array<{
      customer_id: string;
      customer_name: string;
      success: boolean;
    }>,
  };

  for (const birthday of birthdays) {
    try {
      // Get the follow-up for this customer
      const scheduleDate = getNextBirthdayDate(birthday.birthday_date);
      const followUp = await FollowUpModel.findOne({
        customer_id: birthday.customer_id,
        is_birthday_followup: true,
        schedule_date: scheduleDate,
      })
        .populate("assigned_to")
        .populate("customer_id")
        .lean() as any;

      if (!followUp || !followUp.assigned_to) {
        results.failed++;
        results.details.push({
          customer_id: birthday.customer_id,
          customer_name: birthday.customer_name,
          success: false,
        });
        continue;
      }

      // Get notification recipient
      const recipient = await getBirthdayNotificationRecipient(
        followUp.assigned_to._id.toString()
      );

      if (!recipient) {
        results.failed++;
        results.details.push({
          customer_id: birthday.customer_id,
          customer_name: birthday.customer_name,
          success: false,
        });
        continue;
      }

      // Send notification
      const notificationResults = await sendBirthdayFollowUpNotification({
        follow_up_id: followUp._id.toString(),
        customer_id: followUp.customer_id._id.toString(),
        customer_name: followUp.customer_id.name || birthday.customer_name,
        customer_phone: followUp.customer_id.phone || followUp.phone || "",
        birthday_date: birthday.birthday_date,
        days_until_birthday: birthday.days_until,
        assigned_to: recipient,
        follow_up_date: new Date(followUp.schedule_date),
      });

      const success = notificationResults.some((r) => r.success);
      if (success) {
        results.successful++;
      } else {
        results.failed++;
      }

      results.details.push({
        customer_id: birthday.customer_id,
        customer_name: birthday.customer_name,
        success,
      });
    } catch (error) {
      results.failed++;
      results.details.push({
        customer_id: birthday.customer_id,
        customer_name: birthday.customer_name,
        success: false,
      });
    }
  }

  return results;
}

/**
 * Manual trigger endpoint handler
 * This allows the cron job to be triggered manually via API
 */
export async function manualBirthdayCronTrigger(
  options?: BirthdayCronJobOptions
): Promise<{
  success: boolean;
  result: BirthdayCronJobResult;
}> {
  try {
    const result = await runBirthdayCronJob(options);
    return {
      success: result.success,
      result,
    };
  } catch (error) {
    return {
      success: false,
      result: {
        success: false,
        timestamp: new Date(),
        execution_time_ms: 0,
        mode: options?.dryRun ? "dry-run" : "manual",
        summary: {
          total_customers_checked: 0,
          upcoming_birthdays_found: 0,
          todays_birthdays_found: 0,
          follow_ups_created: 0,
          follow_ups_skipped: 0,
          notifications_sent: 0,
          notifications_failed: 0,
          admin_alerts_sent: 0,
        },
        details: {
          upcoming_birthdays: [],
          todays_birthdays: [],
        },
        errors: [error instanceof Error ? error.message : "Unknown error"],
      },
    };
  }
}

/**
 * Get birthday cron job status summary (for dashboard)
 */
export async function getBirthdayCronJobSummary(): Promise<{
  timestamp: Date;
  last_run?: Date;
  upcoming_birthdays: number;
  todays_birthdays: number;
  needs_attention: number;
}> {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get upcoming birthdays in next 3 days
    const threeDaysFromNow = new Date(today);
    threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);

    const upcomingBirthdays = await CustomerModel.countDocuments({
      status: "active",
      date_of_birth: { $exists: true, $ne: null },
    });

    // Get today's birthdays
    const currentMonth = today.getMonth() + 1;
    const currentDay = today.getDate();
    const todaysBirthdays = await CustomerModel.countDocuments({
      status: "active",
      $expr: {
        $and: [
          { $eq: [{ $month: "$date_of_birth" }, currentMonth] },
          { $eq: [{ $dayOfMonth: "$date_of_birth" }, currentDay] },
        ],
      },
    });

    return {
      timestamp: new Date(),
      upcoming_birthdays: upcomingBirthdays,
      todays_birthdays: todaysBirthdays,
      needs_attention: todaysBirthdays,
    };
  } catch (error) {
    console.error("Error getting birthday cron job summary:", error);
    return {
      timestamp: new Date(),
      upcoming_birthdays: 0,
      todays_birthdays: 0,
      needs_attention: 0,
    };
  }
}
