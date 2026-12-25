import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { OrderModel, ProductVariantModel } from "@/database/models";
import SteadfastService from "@/lib/delivery/steadfast";
import { warnIfTrackingLinkMissing } from "@/lib/delivery/steadfastTracking";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { headers } from "next/headers";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { getServerAuthSession } from "@/lib/authOptions";
import { OrderItemModel } from "@/features/admin/orders/schema/orderSchema";
import { OrderNoteModel } from "@/features/admin/orders/schema/noteSchema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { ProductComboModel } from "@/features/admin/products/schema/productCombo.schema";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { getCodIntegrityError } from "@/lib/orders/codIntegrity";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import {
  hasAnyPermission,
  permissionDeniedMessage,
} from "@/lib/permissions/server";

/**
 * Build a human-readable reason for a failed Steadfast create_order call,
 * including the HTTP status and any field-level errors Steadfast returned.
 */
function describeSteadfastFailure(resp: {
  status?: number;
  message?: string;
  errors?: unknown;
}): string {
  const parts: string[] = [];
  if (resp.message) parts.push(resp.message);

  if (resp.errors) {
    if (typeof resp.errors === "string") {
      parts.push(resp.errors);
    } else {
      try {
        const flat = Object.entries(resp.errors as Record<string, unknown>)
          .map(([field, msgs]) =>
            `${field}: ${Array.isArray(msgs) ? msgs.join(", ") : String(msgs)}`,
          );
        parts.push(flat.length > 0 ? flat.join("; ") : JSON.stringify(resp.errors));
      } catch {
        parts.push(JSON.stringify(resp.errors));
      }
    }
  }

  const reason = parts.join(" — ") || "No reason returned by Steadfast";
  return resp.status ? `[HTTP ${resp.status}] ${reason}` : reason;
}

/**
 * Keep the last send failure on the order so it survives a restart and can be
 * audited. Never throws: a logging failure must not stop the batch.
 */
async function recordSendFailure(orderId: any, reason: string) {
  try {
    await OrderModel.findByIdAndUpdate(orderId, {
      steadfast_send_error: reason.slice(0, 500),
      steadfast_send_error_at: new Date(),
    });
  } catch (error) {
    console.error(`Could not record Steadfast send failure for ${orderId}:`, error);
  }
}

// In-memory job storage (in production, use Redis or similar)
const jobs = new Map<string, {
  status: "pending" | "processing" | "completed" | "failed";
  progress: number;
  total: number;
  currentInvoice?: string;
  summary?: {
    total: number;
    success: number;
    failed: number;
    skipped: number;
  };
  results?: {
    success: any[];
    failed: any[];
    skipped: any[];
  };
  error?: string;
}>();

// Helper function to update job progress
function updateJobProgress(
  jobId: string,
  updates: Partial<{
    status: "pending" | "processing" | "completed" | "failed";
    progress: number;
    total: number;
    currentInvoice: string;
    summary: any;
    results: any;
    error: string;
  }>
) {
  const job = jobs.get(jobId);
  if (job) {
    jobs.set(jobId, { ...job, ...updates });
  }
}

/**
 * POST - Initiate bulk Steadfast operation
 * Returns a job ID for SSE tracking
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }
    if (!(await hasAnyPermission([PERMISSIONS.ORDER.BULK_COURIER_SUBMISSION]))) {
      return NextResponse.json(
        { success: false, message: permissionDeniedMessage([PERMISSIONS.ORDER.BULK_COURIER_SUBMISSION]) },
        { status: 403 },
      );
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return NextResponse.json({
        success: true,
        jobId: `safe_mode_${Date.now()}`,
      });
    }

    const body = await request.json();
    const { orderIds, account_id } = body;

    if (!orderIds || !Array.isArray(orderIds) || orderIds.length === 0) {
      return NextResponse.json(
        { success: false, message: "Order IDs are required" },
        { status: 400 }
      );
    }

    if (orderIds.length > 500) {
      return NextResponse.json(
        { success: false, message: "Maximum 500 orders allowed per bulk request" },
        { status: 400 }
      );
    }

    // Generate job ID
    const jobId = `steadfast_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

    // Initialize job
    jobs.set(jobId, {
      status: "pending",
      progress: 0,
      total: orderIds.length,
    });

    // Start processing in background
    processBulkSteadfastOrders(jobId, orderIds, account_id, session, request);

    return NextResponse.json({
      success: true,
      jobId,
    });
  } catch (error: any) {
    console.error("Failed to initiate Steadfast bulk operation:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * GET - SSE stream for job progress
 */
export async function GET(request: NextRequest) {
  // Safe mode check - return empty data if active
  if (await isSafeModeActive()) {
    return NextResponse.json({ success: false, message: "Safe mode is active" }, { status: 403 });
  }

  const jobId = request.nextUrl.searchParams.get("jobId");

  if (!jobId) {
    return NextResponse.json({ success: false, message: "Job ID required" }, { status: 400 });
  }

  const job = jobs.get(jobId);
  if (!job) {
    return NextResponse.json({ success: false, message: "Job not found" }, { status: 404 });
  }

  // Create SSE stream
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (event: string, data: any) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };

      // Send initial state
      sendEvent("progress", {
        type: "progress",
        current: job.progress,
        total: job.total,
        currentInvoice: job.currentInvoice,
      });

      // Poll for updates
      const interval = setInterval(() => {
        const updatedJob = jobs.get(jobId);
        if (!updatedJob) {
          clearInterval(interval);
          controller.close();
          return;
        }

        if (updatedJob.status === "completed") {
          sendEvent("progress", {
            type: "complete",
            summary: updatedJob.summary,
            results: updatedJob.results,
          });
          clearInterval(interval);

          // Clean up job after delay
          setTimeout(() => jobs.delete(jobId), 30000);
          controller.close();
        } else if (updatedJob.status === "failed") {
          sendEvent("progress", {
            type: "error",
            data: { message: updatedJob.error },
          });
          clearInterval(interval);

          // Clean up job after delay
          setTimeout(() => jobs.delete(jobId), 30000);
          controller.close();
        } else {
          // Send current progress
          sendEvent("progress", {
            type: "progress",
            current: updatedJob.progress,
            total: updatedJob.total,
            currentInvoice: updatedJob.currentInvoice,
          });
        }
      }, 500); // Update every 500ms

      request.signal.addEventListener("abort", () => {
        clearInterval(interval);
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}

/**
 * Background function to process bulk Steadfast orders
 * Updates job progress as it processes each order
 */
async function processBulkSteadfastOrders(
  jobId: string,
  orderIds: string[],
  account_id: string | undefined,
  session: any,
  request: any
) {
  try {
    updateJobProgress(jobId, {
      status: "processing",
      progress: 0,
    });

    await connectToDatabase();

    // Fetch orders
    const fetchedOrders = await OrderModel.find({
      _id: { $in: orderIds },
      order_status: "confirmed",
      steadfast_consignment_id: { $exists: false },
    })
      .populate({ path: "customer", model: CustomerModel })
      .lean();

    // COD = due_amount; orders whose paid + due != grand_total are skipped
    // so they can't go out with a wrong (e.g. zero) COD.
    const codSkipped = fetchedOrders.flatMap((o) => {
      const reason = getCodIntegrityError(o);
      return reason
        ? [{ orderId: o._id.toString(), invoiceId: o.invoice_id || "N/A", reason }]
        : [];
    });
    const codSkippedIds = new Set(codSkipped.map((s) => s.orderId));
    const orders = fetchedOrders.filter(
      (o) => !codSkippedIds.has(o._id.toString()),
    );

    // Fetch latest active courier note for each order so it is sent to Steadfast
    const courierNotes = await OrderNoteModel.find({
      order_id: { $in: orders.map((o) => o._id) },
      note_type: "courier_note",
      status: "active",
    })
      .sort({ createdAt: -1 })
      .lean();
    const courierNoteMap = new Map<string, string>();
    for (const note of courierNotes) {
      const orderId = note.order_id?.toString?.() || String(note.order_id);
      if (!courierNoteMap.has(orderId)) {
        courierNoteMap.set(orderId, (note.content || "").trim());
      }
    }

    // Every order is COD-blocked: report them as skipped and stop
    if (orders.length === 0 && codSkipped.length > 0) {
      updateJobProgress(jobId, {
        status: "completed",
        progress: 0,
        total: orderIds.length,
        summary: {
          total: orderIds.length,
          success: 0,
          failed: 0,
          skipped: codSkipped.length,
        },
        results: { success: [], failed: [], skipped: codSkipped },
      });
      return;
    }

    // Handle case where no orders are found
    if (!orders || orders.length === 0) {
      console.log(`⚠️ No valid orders found for job ${jobId}. Orders may already be sent or not in confirmed status.`);

      // Check if any orders were already sent
      const alreadySentOrders = await OrderModel.find({
        _id: { $in: orderIds },
        steadfast_consignment_id: { $exists: true },
      }).lean();

      const skippedOrders = alreadySentOrders.map(o => ({
        orderId: o._id.toString(),
        invoiceId: o.invoice_id || "N/A",
        reason: "Already sent to Steadfast",
      }));

      updateJobProgress(jobId, {
        status: "completed",
        progress: 0,
        total: orderIds.length,
        summary: {
          total: orderIds.length,
          success: 0,
          failed: 0,
          skipped: orderIds.length,
        },
        results: {
          success: [],
          failed: [],
          skipped: skippedOrders,
        },
      });
      return;
    }

    const headerList = await headers();
    const req = { headers: headerList };

    // Prepare bulk order data
    const bulkOrdersData: any[] = [];
    // Includes COD-blocked orders so they aren't re-labelled "not confirmed"
    const validOrderIds = fetchedOrders.map(o => o._id.toString());

    for (const order of orders) {
      const orderItems = await OrderItemModel.find({
        order_id: order._id,
      }).populate({
        path: "product_variant_id",
        model: ProductVariantModel,
        populate: { path: "product_id", model: ProductModel },
      });

      const products = orderItems.map((item: any) => ({
        name:
          item.product_variant_id?.product_id?.name ||
          item.product_title_snapshot ||
          "Product",
        quantity: item.quantity,
      }));

      const steadfastOrderData = SteadfastService.buildOrderRequest({
        id: order._id.toString(),
        invoiceId: order.invoice_id,
        steadfastInvoiceId: (order as any).steadfast_invoice_id,
        shippingAddress: {
          name:
            (order.customer as any)?.name ||
            order.customer_snapshot?.name ||
            "Customer Name",
          mobile:
            (order.customer as any)?.phone || order.customer_snapshot?.phone || "",
          alternativeNumber: (order.customer as any)?.alternative_phone || undefined,
          email:
            (order.customer as any)?.email ||
            order.customer_snapshot?.email ||
            undefined,
          address: order.shipping_address,
          district: order.district,
        },
        customer: {
          name: (order.customer as any)?.name || order.customer_snapshot?.name,
          phone: (order.customer as any)?.phone || order.customer_snapshot?.phone,
          email: (order.customer as any)?.email || order.customer_snapshot?.email,
        },
        orderSummary: {
          grandTotal: order.grand_total,
          dueAmount: order.due_amount,
          orderNote: courierNoteMap.get(order._id.toString()),
        },
        products,
      });

      bulkOrdersData.push(steadfastOrderData);
    }

    console.log(`🔄 Processing ${bulkOrdersData.length} orders for job ${jobId}`);

    const steadfastService = await SteadfastService.getInstance(account_id);

    const allResults = {
      success: [] as any[],
      failed: [] as any[],
      skipped: [...codSkipped] as any[],
    };

    // Track orders that were already sent or invalid
    const alreadySentOrInvalid = orderIds.filter(id => !validOrderIds.includes(id));

    for (const orderId of alreadySentOrInvalid) {
      const order = await OrderModel.findById(orderId);
      if (order) {
        if (order.steadfast_consignment_id) {
          allResults.skipped.push({
            orderId: order._id.toString(),
            invoiceId: order.invoice_id || "N/A",
            reason: "Already sent to Steadfast",
          });
        } else {
          allResults.skipped.push({
            orderId: order._id.toString(),
            invoiceId: order.invoice_id || "N/A",
            reason: `Order status is ${order.order_status}, not confirmed`,
          });
        }
      }
    }

    // Circuit breaker: when Steadfast keeps answering with server errors, stop
    // sending the rest of the batch instead of hammering it. Those orders stay
    // Confirmed (nothing is recorded for them) and can be sent again later.
    const MAX_CONSECUTIVE_SERVER_ERRORS = 3;
    let consecutiveServerErrors = 0;
    let stoppedEarly = false;

    // Process each order
    for (let index = 0; index < bulkOrdersData.length; index++) {
      const orderData = bulkOrdersData[index];
      const order = orders[index];

      if (!order) continue;

      if (stoppedEarly) {
        allResults.skipped.push({
          orderId: order._id.toString(),
          invoiceId: orderData.invoice,
          reason: "Not sent: Steadfast kept returning server errors, batch stopped early",
        });
        continue;
      }

      // Update job progress
      updateJobProgress(jobId, {
        progress: index + 1,
        currentInvoice: orderData.invoice,
      });

      console.log(`📤 [${Math.round(((index + 1) / bulkOrdersData.length) * 100)}%] Sending order ${index + 1}/${bulkOrdersData.length} (invoice: ${orderData.invoice})...`);

      try {
        // Add delay to avoid rate limiting
        if (index > 0) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }

        const singleResponse = await steadfastService.createOrder(orderData);

        if (singleResponse.status === 200 && singleResponse.consignment) {
          warnIfTrackingLinkMissing("stream send", {
            orderId: String(order._id),
            consignmentId: singleResponse.consignment.consignment_id,
            trackingCode: singleResponse.consignment.tracking_code,
            trackingLink: singleResponse.consignment.tracking_link,
          });

          await OrderModel.findByIdAndUpdate(order._id, {
            steadfast_consignment_id: singleResponse.consignment.consignment_id,
            steadfast_invoice_id: orderData.invoice,
            steadfast_tracking_code: singleResponse.consignment.tracking_code,
            steadfast_tracking_link:
              singleResponse.consignment.tracking_link || undefined,
            steadfast_status: singleResponse.consignment.status,
            steadfast_sent_at: new Date(),
            steadfast_account_id: await SteadfastService.resolveAccountId(account_id),
            courier: "steadfast",
            courier_inv_id: singleResponse.consignment.tracking_code,
            courier_status: singleResponse.consignment.status,
            order_status: "in_courier",
            courier_submitted_at: new Date(),
            steadfast_send_error: null,
            steadfast_send_error_at: null,
          });

          consecutiveServerErrors = 0;

          // Update stock
          await updateOrderItemsStock(
            req,
            session,
            order._id.toString(),
            "reduce",
            "Steadfast bulk stream - reducing stock",
          );

          // Log activity
          await logUserActivity(req, {
            userId: session.user._id,
            role: session.user.role,
            actionType: "update",
            entityType: "Order",
            entityId: order._id.toString(),
            description: `Sent order to Steadfast via bulk stream${account_id ? ` using account ${account_id}` : ""}`,
            metadata: {
              orderId: order._id.toString(),
              invoice: orderData.invoice,
              consignment_id: singleResponse.consignment.consignment_id,
              tracking_code: singleResponse.consignment.tracking_code,
              account_id: account_id || null,
            },
          });

          allResults.success.push({
            orderId: order._id.toString(),
            invoiceId: orderData.invoice,
            consignmentId: singleResponse.consignment.consignment_id,
            trackingCode: singleResponse.consignment.tracking_code,
          });

          console.log(`✅ Order ${index + 1}/${bulkOrdersData.length} succeeded: ${singleResponse.consignment.tracking_code}`);
        } else {
          const reason = describeSteadfastFailure(singleResponse);
          allResults.failed.push({
            orderId: order._id.toString(),
            invoiceId: orderData.invoice,
            error: reason,
          });
          console.log(`❌ Order ${index + 1}/${bulkOrdersData.length} failed: ${reason}`);
          await recordSendFailure(order._id, reason);

          if (singleResponse.status >= 500 || singleResponse.status === 408) {
            consecutiveServerErrors++;
          } else {
            consecutiveServerErrors = 0;
          }
        }
      } catch (error: any) {
        const reason = error.message || "Error";
        allResults.failed.push({
          orderId: order._id.toString(),
          invoiceId: orderData.invoice,
          error: reason,
        });
        console.log(`❌ Order ${index + 1}/${bulkOrdersData.length} error: ${reason}`);
        await recordSendFailure(order._id, reason);
      }

      if (consecutiveServerErrors >= MAX_CONSECUTIVE_SERVER_ERRORS && !stoppedEarly) {
        stoppedEarly = true;
        console.log(`⛔ Stopping batch ${jobId}: ${consecutiveServerErrors} server errors in a row`);
      }
    }

    // Final summary
    const summary = {
      total: orderIds.length,
      success: allResults.success.length,
      failed: allResults.failed.length,
      skipped: allResults.skipped.length,
    };

    console.log(`📊 Job ${jobId} completed:`, summary);

    updateJobProgress(jobId, {
      status: "completed",
      progress: orderIds.length,
      summary,
      results: allResults,
    });
  } catch (error: any) {
    console.error(`❌ Job ${jobId} failed:`, error);
    updateJobProgress(jobId, {
      status: "failed",
      error: error.message || "Processing failed",
    });
  }
}

/**
 * Helper function to update product variant stock
 */
async function updateOrderItemsStock(
  req: any,
  session: any,
  orderId: string,
  operation: "restore" | "reduce",
  reason: string
) {
  const orderItems = await OrderItemModel.find({ order_id: orderId });

  for (const item of orderItems) {
    try {
      const productVariant = await ProductVariantModel.findById(item.product_variant_id);
      if (!productVariant) continue;

      const product = await ProductModel.findById(productVariant.product_id);
      if (!product) continue;

      // Check if this is a combo product
      if (product.type === "combo") {
        const comboItems = await ProductComboModel.find({
          combo_product_id: product._id,
        });

        for (const comboItem of comboItems) {
          try {
            let targetVariant = null;

            if (comboItem.variant_id) {
              targetVariant = await ProductVariantModel.findById(comboItem.variant_id);
            } else {
              targetVariant = await ProductVariantModel.findOne({
                product_id: comboItem.product_id,
                variant_type: "base",
              });
            }

            if (!targetVariant) continue;

            if (operation === "restore") {
              targetVariant.stock += item.quantity;
            } else if (operation === "reduce") {
              targetVariant.stock -= item.quantity;
            }

            await targetVariant.save();
          } catch (comboError) {
            console.error("Error updating stock for combo item:", comboError);
          }
        }
      } else {
        // Regular product
        if (operation === "restore") {
          productVariant.stock += item.quantity;
        } else if (operation === "reduce") {
          productVariant.stock -= item.quantity;
        }

        await productVariant.save();
      }
    } catch (error) {
      console.error(`Error updating stock for product variant ${item.product_variant_id}:`, error);
    }
  }
}
