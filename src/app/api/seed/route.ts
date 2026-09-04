import { NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { PermissionModel } from "@/features/admin/permission/schema/permission.schema";
import SmsTemplateModel from "@/features/admin/sms/schema/SmsTemplateSchema";
import { TemplateSelectionModel } from "@/features/admin/theme/schema/templateSelectionSchema";
import SMTPConfigModel from "@/features/admin/smtp/schema/smtp.schema";
import SMSConfigModel from "@/features/admin/sms/schema/smsConfigSchema";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { DeliveryPartnerModel } from "@/features/admin/deliveryPartners/schema/deliveryPartners.schema";
import { DeliveryChargeModel } from "@/features/admin/deliveryPartners/schema/deliveryChargeSchema";
import { OrderSourceModel } from "@/features/admin/generalSettings/orderSource/schema/orderSourceModel";

import permissionsSeedData from "@/data/permissions-seed.json";
import smsTemplatesSeedData from "@/data/sms-templates-seed.json";
import templateSelectionSeedData from "@/data/template-selection-seed.json";
import smtpConfigSeedData from "@/data/smtp-config-seed.json";
import smsConfigSeedData from "@/data/sms-config-seed.json";
import deliveryPartnersSeedData from "@/data/delivery-partners-seed.json";
import deliveryChargesSeedData from "@/data/delivery-charges-seed.json";

export async function POST() {
  try {
    await connectToDatabase();

    const results = {
      permissions: { inserted: 0, skipped: false },
      smsTemplates: { inserted: 0, skipped: false },
      templateSelection: { inserted: 0, skipped: false },
      smtpConfig: { inserted: 0, skipped: false },
      smsConfig: { inserted: 0, skipped: false },
      superAdmin: { inserted: 0, skipped: false },
      masterAdmin: { inserted: 0, skipped: false },
      deliveryPartners: { inserted: 0, skipped: false },
      deliveryCharges: { inserted: 0, skipped: false },
      orderSource: { inserted: 0, skipped: false },
    };

    // Seed Permissions
    const permissionResult = await PermissionModel.bulkWrite(
      permissionsSeedData.map((permission) => ({
        updateOne: {
          filter: { permission_code: permission.permission_code },
          update: { $set: permission },
          upsert: true,
        },
      })),
    );
    results.permissions.inserted = permissionResult.upsertedCount;
    results.permissions.skipped = permissionResult.upsertedCount === 0;

    // Seed SMS Templates
    const existingSmsTemplates = await SmsTemplateModel.countDocuments();
    if (existingSmsTemplates === 0) {
      const smsTemplates =
        await SmsTemplateModel.insertMany(smsTemplatesSeedData);
      results.smsTemplates.inserted = smsTemplates.length;
    } else {
      results.smsTemplates.skipped = true;
    }

    // Seed Template Selection (always create if none exists)
    const existingTemplateSelection =
      await TemplateSelectionModel.countDocuments();
    if (existingTemplateSelection === 0) {
      await TemplateSelectionModel.create(templateSelectionSeedData);
      results.templateSelection.inserted = 1;
    } else {
      results.templateSelection.skipped = true;
    }

    // Seed SMTP Config
    const existingSMTPConfig = await SMTPConfigModel.countDocuments();
    if (existingSMTPConfig === 0) {
      await SMTPConfigModel.create(smtpConfigSeedData);
      results.smtpConfig.inserted = 1;
    } else {
      results.smtpConfig.skipped = true;
    }

    // Seed SMS Config
    const existingSMSConfig = await SMSConfigModel.countDocuments();
    if (existingSMSConfig === 0) {
      await SMSConfigModel.create(smsConfigSeedData);
      results.smsConfig.inserted = 1;
    } else {
      results.smsConfig.skipped = true;
    }

    // Seed Super Admin
    const superAdminEmail = process.env.SUPERADMIN_MAIL;
    const superAdminPassword = process.env.SUPERADMIN_PASSWORD;

    if (superAdminEmail && superAdminPassword) {
      const existingSuperAdmin = await AdminModel.findOne({
        email: superAdminEmail,
      });

      if (!existingSuperAdmin) {
        await AdminModel.create({
          email: superAdminEmail,
          password: superAdminPassword,
          role: "superadmin",
          isActive: true,
          name: "Super Admin",
        });
        results.superAdmin.inserted = 1;
      } else {
        results.superAdmin.skipped = true;
      }
    } else {
      results.superAdmin.skipped = true;
    }

    // Seed Master Admin
    const masterAdminEmail = process.env.MASTERADMIN_MAIL;
    const masterAdminPassword = process.env.MASTERADMIN_PASSWORD;

    if (masterAdminEmail && masterAdminPassword) {
      const existingMasterAdmin = await AdminModel.findOne({
        email: masterAdminEmail,
      });

      if (!existingMasterAdmin) {
        await AdminModel.create({
          email: masterAdminEmail,
          password: masterAdminPassword,
          role: "masteradmin",
          isActive: true,
          name: "Master Admin",
        });
        results.masterAdmin.inserted = 1;
      } else {
        results.masterAdmin.skipped = true;
      }
    } else {
      results.masterAdmin.skipped = true;
    }

    // Seed Delivery Partners
    const existingDeliveryPartners =
      await DeliveryPartnerModel.countDocuments();
    if (existingDeliveryPartners === 0) {
      const deliveryPartners = await DeliveryPartnerModel.insertMany(
        deliveryPartnersSeedData,
      );
      results.deliveryPartners.inserted = deliveryPartners.length;
    } else {
      results.deliveryPartners.skipped = true;
    }

    // Seed Delivery Charges
    const existingDeliveryCharges = await DeliveryChargeModel.countDocuments();
    if (existingDeliveryCharges === 0) {
      const deliveryCharges = await DeliveryChargeModel.insertMany(
        deliveryChargesSeedData,
      );
      results.deliveryCharges.inserted = deliveryCharges.length;
    } else {
      results.deliveryCharges.skipped = true;
    }

    // Seed Order Source
    const existingOrderSource = await OrderSourceModel.countDocuments();
    if (existingOrderSource === 0) {
      await OrderSourceModel.create({
        name: "landing page",
        is_active: true,
        is_default: true,
      });
      results.orderSource.inserted = 1;
    } else {
      results.orderSource.skipped = true;
    }

    const totalInserted =
      results.permissions.inserted +
      results.smsTemplates.inserted +
      results.templateSelection.inserted +
      results.smtpConfig.inserted +
      results.smsConfig.inserted +
      results.superAdmin.inserted +
      results.masterAdmin.inserted +
      results.deliveryPartners.inserted +
      results.deliveryCharges.inserted +
      results.orderSource.inserted;

    return NextResponse.json({
      success: true,
      message:
        totalInserted > 0
          ? "Database seeded successfully"
          : "Database already seeded",
      results,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        message: "Failed to seed database",
        error: error.message,
      },
      { status: 500 },
    );
  }
}
