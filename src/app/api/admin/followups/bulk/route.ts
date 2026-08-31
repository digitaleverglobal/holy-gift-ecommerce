/**
 * ═══════════════════════════════════════════════════════════════
 * BULK FOLLOW-UP OPERATIONS API
 * ═══════════════════════════════════════════════════════════════
 *
 * POST /api/admin/followups/bulk
 * - Bulk operations on follow-ups
 * - Supports: create, transfer, export, update-status, add-tags
 * - Admin-only access
 *
 * Operations:
 * - create: Bulk create follow-ups for product variant
 * - transfer: Transfer multiple follow-ups to an employee
 * - export: Export follow-ups to CSV/Excel
 * - update-status: Update status for multiple follow-ups
 * - add-tags: Add tags to multiple follow-ups
 * - remove: Bulk delete follow-ups
 */

import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import {
  createBulkFollowups,
} from "@/features/admin/followups/server/createBulkFollowups";
import {
  transferFollowups,
} from "@/features/admin/followups/server/transferFollowups";
import {
  exportFollowups,
} from "@/features/admin/followups/server/exportFollowups";
import { connectToDatabase } from "@/database/db";
import { FollowUpModel } from "@/features/admin/followups/schema/followUpSchema";
import mongoose from "mongoose";

// ═══════════════════════════════════════════════════════════════
// AUTHENTICATION MIDDLEWARE
// ═══════════════════════════════════════════════════════════════

/**
 * Verify admin authentication for bulk operations
 */
async function authenticateRequest(
  request: NextRequest
): Promise<{ success: boolean; user?: any; error?: string }> {
  try {
    const session = await getServerAuthSession();
    if (session && session.user) {
      const currentUser = session.user as any;
      // Only allow admins and superadmins for bulk operations
      if (["admin", "superadmin", "masteradmin"].includes(currentUser.role)) {
        return { success: true, user: currentUser };
      }
    }
    return { success: false, error: "Unauthorized: Admin access required" };
  } catch (error) {
    return { success: false, error: "Authentication failed" };
  }
}

// ═══════════════════════════════════════════════════════════════
// POST - Bulk Operations
// ═══════════════════════════════════════════════════════════════

export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const auth = await authenticateRequest(request);
    if (!auth.success) {
      return NextResponse.json(
        { success: false, message: auth.error },
        { status: 401 }
      );
    }

    const currentUser = auth.user;

    // Parse request body
    const body = await request.json();
    const { operation, ...params } = body;

    if (!operation) {
      return NextResponse.json(
        { success: false, message: "Operation type is required" },
        { status: 400 }
      );
    }

    let result;

    switch (operation) {
      // ═══════════════════════════════════════════════════════════════
      // BULK CREATE FOLLOW-UPS
      // ═══════════════════════════════════════════════════════════════
      case "create": {
        const { product_variant_id, schedule_date, notes } = params;

        if (!product_variant_id || !schedule_date) {
          return NextResponse.json(
            {
              success: false,
              message: "Product variant ID and schedule date are required",
            },
            { status: 400 }
          );
        }

        result = await createBulkFollowups({
          product_variant_id,
          schedule_date,
          notes,
        });

        if (result.success) {
          return NextResponse.json({
            success: true,
            message: `Successfully created ${result.data?.created_count} follow-ups`,
            data: result.data,
          });
        } else {
          return NextResponse.json(
            { success: false, message: result.error },
            { status: 400 }
          );
        }
      }

      // ═══════════════════════════════════════════════════════════════
      // BULK TRANSFER FOLLOW-UPS
      // ═══════════════════════════════════════════════════════════════
      case "transfer": {
        const { followupIds, employeeId } = params;

        if (!followupIds || followupIds.length === 0) {
          return NextResponse.json(
            { success: false, message: "Follow-up IDs are required" },
            { status: 400 }
          );
        }

        if (!employeeId) {
          return NextResponse.json(
            { success: false, message: "Employee ID is required" },
            { status: 400 }
          );
        }

        result = await transferFollowups({
          followupIds,
          employeeId,
        });

        if (result.success) {
          return NextResponse.json({
            success: true,
            message: `Successfully transferred ${result.data?.transferredCount} follow-ups`,
            data: result.data,
          });
        } else {
          return NextResponse.json(
            { success: false, message: result.error },
            { status: 400 }
          );
        }
      }

      // ═══════════════════════════════════════════════════════════════
      // BULK UPDATE STATUS
      // ═══════════════════════════════════════════════════════════════
      case "update-status": {
        const { followupIds, status } = params;

        if (!followupIds || followupIds.length === 0) {
          return NextResponse.json(
            { success: false, message: "Follow-up IDs are required" },
            { status: 400 }
          );
        }

        if (!status) {
          return NextResponse.json(
            { success: false, message: "Status is required" },
            { status: 400 }
          );
        }

        await connectToDatabase();

        const validStatuses = ["listed", "contacted", "converted", "cancelled", "skipped"];
        if (!validStatuses.includes(status)) {
          return NextResponse.json(
            { success: false, message: `Invalid status. Must be one of: ${validStatuses.join(", ")}` },
            { status: 400 }
          );
        }

        const objectIds = followupIds
          .filter((id: string) => mongoose.Types.ObjectId.isValid(id))
          .map((id: string) => new mongoose.Types.ObjectId(id));

        if (objectIds.length === 0) {
          return NextResponse.json(
            { success: false, message: "No valid follow-up IDs provided" },
            { status: 400 }
          );
        }

        const updateResult = await FollowUpModel.updateMany(
          { _id: { $in: objectIds } },
          {
            $set: {
              status,
              updated_at: new Date(),
            },
          }
        );

        return NextResponse.json({
          success: true,
          message: `Successfully updated status for ${updateResult.modifiedCount} follow-ups`,
          data: {
            updatedCount: updateResult.modifiedCount,
            followupIds: followupIds,
            newStatus: status,
          },
        });
      }

      // ═══════════════════════════════════════════════════════════════
      // BULK ADD TAGS
      // ═══════════════════════════════════════════════════════════════
      case "add-tags": {
        const { followupIds, tagId } = params;

        if (!followupIds || followupIds.length === 0) {
          return NextResponse.json(
            { success: false, message: "Follow-up IDs are required" },
            { status: 400 }
          );
        }

        if (!tagId) {
          return NextResponse.json(
            { success: false, message: "Tag ID is required" },
            { status: 400 }
          );
        }

        await connectToDatabase();

        if (!mongoose.Types.ObjectId.isValid(tagId)) {
          return NextResponse.json(
            { success: false, message: "Invalid tag ID format" },
            { status: 400 }
          );
        }

        const objectIds = followupIds
          .filter((id: string) => mongoose.Types.ObjectId.isValid(id))
          .map((id: string) => new mongoose.Types.ObjectId(id));

        if (objectIds.length === 0) {
          return NextResponse.json(
            { success: false, message: "No valid follow-up IDs provided" },
            { status: 400 }
          );
        }

        const updateResult = await FollowUpModel.updateMany(
          { _id: { $in: objectIds } },
          {
            $set: {
              tag: new mongoose.Types.ObjectId(tagId),
              updated_at: new Date(),
            },
          }
        );

        return NextResponse.json({
          success: true,
          message: `Successfully added tag to ${updateResult.modifiedCount} follow-ups`,
          data: {
            updatedCount: updateResult.modifiedCount,
            followupIds: followupIds,
            tagId: tagId,
          },
        });
      }

      // ═══════════════════════════════════════════════════════════════
      // BULK REMOVE FOLLOW-UPS (SOFT DELETE)
      // ═══════════════════════════════════════════════════════════════
      case "remove": {
        const { followupIds, reason } = params;

        if (!followupIds || followupIds.length === 0) {
          return NextResponse.json(
            { success: false, message: "Follow-up IDs are required" },
            { status: 400 }
          );
        }

        await connectToDatabase();

        const objectIds = followupIds
          .filter((id: string) => mongoose.Types.ObjectId.isValid(id))
          .map((id: string) => new mongoose.Types.ObjectId(id));

        if (objectIds.length === 0) {
          return NextResponse.json(
            { success: false, message: "No valid follow-up IDs provided" },
            { status: 400 }
          );
        }

        // Soft delete by setting status to cancelled with reason
        const updateResult = await FollowUpModel.updateMany(
          { _id: { $in: objectIds } },
          {
            $set: {
              status: "cancelled",
              updated_at: new Date(),
            },
            $push: {
              notes: {
                text: reason || "Bulk removed by admin",
                added_by: new mongoose.Types.ObjectId(currentUser._id),
                added_at: new Date(),
              },
            },
          }
        );

        return NextResponse.json({
          success: true,
          message: `Successfully cancelled ${updateResult.modifiedCount} follow-ups`,
          data: {
            cancelledCount: updateResult.modifiedCount,
            followupIds: followupIds,
            reason: reason,
          },
        });
      }

      // ═══════════════════════════════════════════════════════════════
      // EXPORT FOLLOW-UPS
      // ═══════════════════════════════════════════════════════════════
      case "export": {
        const { filters, format } = params;

        result = await exportFollowups({
          filters: filters || {},
          format: format || "csv",
        });

        if (result.success) {
          return NextResponse.json({
            success: true,
            message: "Follow-ups exported successfully",
            data: result.data,
          });
        } else {
          return NextResponse.json(
            { success: false, message: result.error },
            { status: 400 }
          );
        }
      }

      default:
        return NextResponse.json(
          {
            success: false,
            message: `Unknown operation: ${operation}. Valid operations: create, transfer, update-status, add-tags, remove, export`,
          },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error("Error in bulk operations API:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Bulk operation failed",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// ═══════════════════════════════════════════════════════════════
// GET - Get Bulk Operations Info
// ═══════════════════════════════════════════════════════════════

export async function GET(request: NextRequest) {
  try {
    // Verify authentication
    const auth = await authenticateRequest(request);
    if (!auth.success) {
      return NextResponse.json(
        { success: false, message: auth.error },
        { status: 401 }
      );
    }

    // Return information about available bulk operations
    const operations = [
      {
        name: "create",
        description: "Bulk create follow-ups for all orders with a specific product variant",
        required_fields: ["product_variant_id", "schedule_date"],
        optional_fields: ["notes"],
      },
      {
        name: "transfer",
        description: "Transfer multiple follow-ups to an employee",
        required_fields: ["followupIds", "employeeId"],
        optional_fields: [],
      },
      {
        name: "update-status",
        description: "Update status for multiple follow-ups",
        required_fields: ["followupIds", "status"],
        optional_fields: [],
      },
      {
        name: "add-tags",
        description: "Add a tag to multiple follow-ups",
        required_fields: ["followupIds", "tagId"],
        optional_fields: [],
      },
      {
        name: "remove",
        description: "Cancel multiple follow-ups (soft delete)",
        required_fields: ["followupIds"],
        optional_fields: ["reason"],
      },
      {
        name: "export",
        description: "Export follow-ups to CSV or Excel",
        required_fields: [],
        optional_fields: ["filters", "format"],
      },
    ];

    return NextResponse.json({
      success: true,
      data: {
        endpoint: "/api/admin/followups/bulk",
        method: "POST",
        available_operations: operations,
        authentication: "Admin-only (admin, superadmin, masteradmin)",
      },
    });
  } catch (error) {
    console.error("Error getting bulk operations info:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to get bulk operations info",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// ═══════════════════════════════════════════════════════════════
// OPTIONS - CORS Preflight
// ═══════════════════════════════════════════════════════════════

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Max-Age": "86400",
    },
  });
}
