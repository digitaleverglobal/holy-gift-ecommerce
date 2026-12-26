import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { OrderModel, ProductVariantModel } from "@/database/models";
import SteadfastService from "@/lib/delivery/steadfast";
import { warnIfTrackingLinkMissing } from "@/lib/delivery/steadfastTracking";
import { getCodIntegrityError } from "@/lib/orders/codIntegrity";
import { sendResponse } from "@/utils/sendResponse";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { headers } from "next/headers";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { getServerAuthSession } from "@/lib/authOptions";
import { OrderItemModel } from "@/features/admin/orders/schema/orderSchema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { ProductComboModel } from "@/features/admin/products/schema/productCombo.schema";
import {
  createServerErrorTracker,
  STEADFAST_BATCH_PAUSED_MESSAGE,
} from "@/lib/delivery/steadfastRules";

interface BulkOrderRequest {
  orderIds: string[];
  account_id?: string;
  autoRetry?: boolean; // Enable auto-retry for failed orders
  maxRetries?: number; // Max retry attempts (default: 1)
}

interface ProcessingResult {
  success: Array<{
    orderId: string;
    invoiceId: string;
    consignmentId: number;
    trackingCode: string;
  }>;
  failed: Array<{
    orderId: string;
    invoiceId: string;
    error: string;
    retryAttempt?: number;
  }>;
  skipped: Array<{
    orderId: string;
    invoiceId: string;
    reason: string;
  }>;
}

/**
 * Helper function to update product variant stock for Steadfast orders
 */
async function updateOrderItemsStock(
  req: any,
  session: any,
  orderId: string,
  operation: "restore" | "reduce",
  reason: string,
) {
  const orderItems = await OrderItemModel.find({ order_id: orderId });
  const stockUpdateResults: any[] = [];

  for (const item of orderItems) {
    try {
      const productVariant = await ProductVariantModel.findById(
        item.product_variant_id,
      );

      if (!productVariant) {
        console.warn(
          `Product variant ${item.product_variant_id} not found for order item ${item._id}`,
        );
        continue;
      }

      const product = await ProductModel.findById(productVariant.product_id);

      if (!product) {
        console.warn(`Product not found for variant ${productVariant.product_id}`);
        continue;
      }

      // Check if this is a combo product
      if (product.type === "combo") {
        const comboItems = await ProductComboModel.find({
          combo_product_id: product._id,
        });

        for (const comboItem of comboItems) {
          try {
            let targetVariant = null;

            if (comboItem.variant_id) {
              targetVariant = await ProductVariantModel.findById(
                comboItem.variant_id,
              );
            } else {
              targetVariant = await ProductVariantModel.findOne({
                product_id: comboItem.product_id,
                variant_type: "base",
              });
            }

            if (!targetVariant) {
              continue;
            }

            const oldStock = targetVariant.stock;

            if (operation === "restore") {
              targetVariant.stock += item.quantity;
            } else if (operation === "reduce") {
              targetVariant.stock -= item.quantity;
            }

            await targetVariant.save();

            await logUserActivity(req, {
              userId: session.user._id,
              role: session.user.role,
              actionType: "update",
              entityType: "ProductVariant",
              entityId: orderId,
              description: `${
                operation === "restore" ? "Restored" : "Reduced"
              } stock for combo item ${targetVariant.SKU} (${
                item.quantity
              } units) - ${reason}`,
              metadata: {
                productVariantId: targetVariant._id.toString(),
                sku: targetVariant.SKU,
                operation,
                quantity: item.quantity,
                oldStock,
                newStock: targetVariant.stock,
                reason,
                orderId,
                isComboItem: true,
              },
            });
          } catch (comboError) {
            console.error(`Error updating stock for combo item:`, comboError);
          }
        }
      } else {
        // Regular product - update stock normally
        const oldStock = productVariant.stock;

        if (operation === "restore") {
          productVariant.stock += item.quantity;
        } else if (operation === "reduce") {
          productVariant.stock -= item.quantity;
        }

        await productVariant.save();

        await logUserActivity(req, {
          userId: session.user._id,
          role: session.user.role,
          actionType: "update",
          entityType: "ProductVariant",
          entityId: orderId,
          description: `${
            operation === "restore" ? "Restored" : "Reduced"
          } stock for ${productVariant.SKU} (${
            item.quantity
          } units) - ${reason}`,
          metadata: {
            productVariantId: productVariant._id.toString(),
            sku: productVariant.SKU,
            operation,
            quantity: item.quantity,
            oldStock,
            newStock: productVariant.stock,
            reason,
            orderId,
            isComboItem: false,
          },
        });
      }
    } catch (error) {
      console.error(
        `Error updating stock for product variant ${item.product_variant_id}:`,
        error,
      );
    }
  }

  return stockUpdateResults;
}

/**
 * Process Steadfast bulk API results and update orders
 */
async function processBulkResults(
  results: Array<{
    invoice: string;
    consignment_id: number | null;
    tracking_code: string | null;
    tracking_link?: string | null;
    status: "success" | "error";
  }>,
  orders: any[],
  req: any,
  session: any,
  account_id: string | undefined,
  retryAttempt: number = 0,
): Promise<ProcessingResult> {
  const processedResults: ProcessingResult = {
    success: [],
    failed: [],
    skipped: [],
  };

  const orderMap = new Map(
    orders.map((order) => [order.invoice_id, order._id.toString()])
  );

  for (const result of results) {
    const orderId = orderMap.get(result.invoice);

    if (!orderId) {
      console.warn(`Order not found for invoice: ${result.invoice}`);
      continue;
    }

    if (result.status === "success" && result.consignment_id && result.tracking_code) {
      warnIfTrackingLinkMissing("bulk send", {
        orderId,
        consignmentId: result.consignment_id,
        trackingCode: result.tracking_code,
        trackingLink: result.tracking_link,
      });

      // Update successful order
      await OrderModel.findByIdAndUpdate(orderId, {
        steadfast_consignment_id: result.consignment_id,
        steadfast_invoice_id: result.invoice,  // Store the invoice ID we sent to Steadfast
        steadfast_tracking_code: result.tracking_code,
        steadfast_tracking_link: result.tracking_link || undefined,
        steadfast_status: result.status || "in_review",
        steadfast_sent_at: new Date(),
        steadfast_account_id: await SteadfastService.resolveAccountId(account_id),
        courier: "steadfast",
        courier_inv_id: result.tracking_code,
        courier_status: result.status || "in_review",
        order_status: "in_courier",
        courier_submitted_at: new Date(),
      });

      // Reduce stock
      await updateOrderItemsStock(
        req,
        session,
        orderId,
        "reduce",
        `Bulk Steadfast order${retryAttempt > 0 ? ` (retry ${retryAttempt})` : ""} - reducing stock`,
      );

      // Log activity
      await logUserActivity(req, {
        userId: session.user._id,
        role: session.user.role,
        actionType: "update",
        entityType: "Order",
        entityId: orderId,
        description: `Sent order to Steadfast via bulk upload${account_id ? ` using account ${account_id}` : ""}${retryAttempt > 0 ? ` (retry ${retryAttempt})` : ""}`,
        metadata: {
          orderId,
          invoice: result.invoice,
          consignment_id: result.consignment_id,
          tracking_code: result.tracking_code,
          account_id: account_id || null,
          bulkOperation: true,
          retryAttempt,
        },
      });

      processedResults.success.push({
        orderId,
        invoiceId: result.invoice,
        consignmentId: result.consignment_id,
        trackingCode: result.tracking_code,
      });
    } else {
      processedResults.failed.push({
        orderId,
        invoiceId: result.invoice,
        error: result.status === "error" ? "Steadfast processing error" : "Missing consignment data",
        retryAttempt,
      });
    }
  }

  return processedResults;
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(sendResponse(false, "Unauthorized"), { status: 401 });
    }

    await connectToDatabase();

    const body: BulkOrderRequest = await request.json();
    const { orderIds, account_id, autoRetry = false, maxRetries = 1 } = body;

    if (!orderIds || !Array.isArray(orderIds) || orderIds.length === 0) {
      return NextResponse.json(
        sendResponse(false, "Order IDs are required"),
        { status: 400 }
      );
    }

    if (orderIds.length > 500) {
      return NextResponse.json(
        sendResponse(false, "Maximum 500 orders allowed per bulk request"),
        { status: 400 }
      );
    }

    // Fetch all confirmed orders that haven't been sent yet
    const fetchedOrders = await OrderModel.find({
      _id: { $in: orderIds },
      order_status: "confirmed",
      steadfast_consignment_id: { $exists: false },
    })
      .populate({ path: "customer", model: CustomerModel })
      .lean();

    // COD = due_amount; orders whose paid + due != grand_total are skipped
    // so they can't go out with a wrong (e.g. zero) COD.
    const codBlocked = fetchedOrders
      .map((o) => ({ order: o, reason: getCodIntegrityError(o) }))
      .filter((x): x is { order: (typeof fetchedOrders)[number]; reason: string } =>
        Boolean(x.reason),
      );
    const codBlockedIds = new Set(codBlocked.map((x) => x.order._id.toString()));
    const orders = fetchedOrders.filter(
      (o) => !codBlockedIds.has(o._id.toString()),
    );


    if (orders.length === 0) {
      return NextResponse.json(
        sendResponse(
          false,
          codBlocked.length > 0
            ? `No orders sent. ${codBlocked.map((x) => x.reason).join(" | ")}`
            : "No valid confirmed orders found to send",
        ),
        { status: 400 }
      );
    }

    // Check for orders that were already sent or not confirmed
    const alreadySentOrInvalid: string[] = [];
    if (fetchedOrders.length < orderIds.length) {
      const foundIds = fetchedOrders.map((o) => o._id.toString());
      alreadySentOrInvalid.push(...orderIds.filter((id) => !foundIds.includes(id)));
    }

    // Prepare bulk order data for Steadfast
    const bulkOrdersData: any[] = [];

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
        steadfastInvoiceId: (order as any).steadfast_invoice_id,  // Use stored invoice ID for retries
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
        },
        products,
      });

      bulkOrdersData.push(steadfastOrderData);
    }

    console.log(`🚀 Sending ${bulkOrdersData.length} orders to Steadfast (individual mode)`);

    const headerList = await headers();
    const req = { headers: headerList };

    // Track all results
    const allResults: ProcessingResult = {
      success: [],
      failed: [],
      skipped: [],
    };

    // Orders held back by the COD-integrity check
    for (const { order, reason } of codBlocked) {
      allResults.skipped.push({
        orderId: order._id.toString(),
        invoiceId: order.invoice_id || "N/A",
        reason,
      });
    }

    // Add skipped orders
    if (alreadySentOrInvalid.length > 0) {
      const skippedOrders = await OrderModel.find({ _id: { $in: alreadySentOrInvalid } });
      for (const order of skippedOrders) {
        if (order.steadfast_consignment_id) {
          allResults.skipped.push({
            orderId: order._id.toString(),
            invoiceId: order.invoice_id || "N/A",
            reason: "Already sent to Steadfast",
          });
        } else if (order.order_status !== "confirmed") {
          allResults.skipped.push({
            orderId: order._id.toString(),
            invoiceId: order.invoice_id || "N/A",
            reason: `Order status is ${order.order_status}, not confirmed`,
          });
        }
      }
    }

    // Create Steadfast service instance
    const steadfastService = await SteadfastService.getInstance(account_id);

    // Process orders individually with progress tracking
    console.log(`🔄 Processing ${bulkOrdersData.length} orders individually...`);

    const serverErrors = createServerErrorTracker();
    for (const [index, orderData] of bulkOrdersData.entries()) {
      const order = orders[index];

      // Steadfast is failing repeatedly: stop and report the rest as failed for retry
      if (serverErrors.tripped()) {
        for (let rest = index; rest < bulkOrdersData.length; rest++) {
          const pending = orders[rest];
          if (!pending) continue;
          allResults.failed.push({
            orderId: pending._id.toString(),
            invoiceId: bulkOrdersData[rest].invoice,
            error: STEADFAST_BATCH_PAUSED_MESSAGE,
          });
        }
        console.log(`⏸️ Bulk batch paused at ${index + 1}/${bulkOrdersData.length}: repeated Steadfast server errors`);
        break;
      }

      if (!order) continue;

      const progress = Math.round(((index + 1) / bulkOrdersData.length) * 100);
      console.log(`📤 [${progress}%] Sending order ${index + 1}/${bulkOrdersData.length} (invoice: ${orderData.invoice})...`);

      try {
        // Add delay between orders to avoid rate limiting (500ms = 2 orders/second)
        if (index > 0) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }

        const singleResponse = await steadfastService.createOrder(orderData);
        serverErrors.record(singleResponse.status);

        if (singleResponse.status === 200 && singleResponse.consignment) {
          warnIfTrackingLinkMissing("bulk single fallback", {
            orderId: String(order._id),
            consignmentId: singleResponse.consignment.consignment_id,
            trackingCode: singleResponse.consignment.tracking_code,
            trackingLink: singleResponse.consignment.tracking_link,
          });

          // Update ONLY successful orders - failed orders keep their current status
          await OrderModel.findByIdAndUpdate(order._id, {
            steadfast_consignment_id: singleResponse.consignment.consignment_id,
            steadfast_invoice_id: orderData.invoice,  // Store the invoice ID we sent
            steadfast_tracking_code: singleResponse.consignment.tracking_code,
            steadfast_tracking_link:
              singleResponse.consignment.tracking_link || undefined,
            steadfast_status: singleResponse.consignment.status,
            steadfast_sent_at: new Date(),
            steadfast_account_id: await SteadfastService.resolveAccountId(account_id),
            courier: "steadfast",
            courier_inv_id: singleResponse.consignment.tracking_code,
            courier_status: singleResponse.consignment.status,
            order_status: "in_courier",  // Only change status on success
            courier_submitted_at: new Date(),
          });

          // Reduce stock ONLY for successful orders
          await updateOrderItemsStock(
            req,
            session,
            order._id.toString(),
            "reduce",
            "Individual Steadfast order - reducing stock",
          );

          // Log activity for successful order
          await logUserActivity(req, {
            userId: session.user._id,
            role: session.user.role,
            actionType: "update",
            entityType: "Order",
            entityId: order._id.toString(),
            description: `Sent order to Steadfast individually${account_id ? ` using account ${account_id}` : ""}`,
            metadata: {
              orderId: order._id.toString(),
              invoice: orderData.invoice,
              consignment_id: singleResponse.consignment.consignment_id,
              tracking_code: singleResponse.consignment.tracking_code,
              account_id: account_id || null,
              bulkOperation: true,
              progress: `${index + 1}/${bulkOrdersData.length}`,
            },
          });

          allResults.success.push({
            orderId: order._id.toString(),
            invoiceId: orderData.invoice,
            consignmentId: singleResponse.consignment.consignment_id,
            trackingCode: singleResponse.consignment.tracking_code,
          });

          console.log(`✅ [${progress}%] Order ${index + 1}/${bulkOrdersData.length} succeeded: ${singleResponse.consignment.tracking_code}`);
        } else {
          // FAILED order - do NOT change order status
          allResults.failed.push({
            orderId: order._id.toString(),
            invoiceId: orderData.invoice,
            error:
              [
                singleResponse.message,
                singleResponse.errors ? JSON.stringify(singleResponse.errors) : null,
              ]
                .filter(Boolean)
                .join(" | ") || "Individual order creation failed",
          });
          console.log(`❌ [${progress}%] Order ${index + 1}/${bulkOrdersData.length} failed: ${singleResponse.message}`);
        }
      } catch (error: any) {
        // ERROR order - do NOT change order status
        allResults.failed.push({
          orderId: order._id.toString(),
          invoiceId: orderData.invoice,
          error: error.message || "Individual order creation error",
        });
        console.log(`❌ [${progress}%] Order ${index + 1}/${bulkOrdersData.length} error: ${error.message}`);
      }
    }

    console.log(`📊 Processing completed: ${allResults.success.length} succeeded, ${allResults.failed.length} failed, ${allResults.skipped.length} skipped`);

    // Prepare final summary
    const summary = {
      total: orderIds.length,
      success: allResults.success.length,
      failed: allResults.failed.length,
      skipped: allResults.skipped.length,
    };

    console.log("✅ Final summary:", summary);

    // Return success even if some failed - UI should show both lists
    return NextResponse.json(
      sendResponse(
        true,
        `Processing completed: ${allResults.success.length} succeeded, ${allResults.failed.length} failed, ${allResults.skipped.length} skipped`,
        {
          summary,
          success: allResults.success,
          failed: allResults.failed,
          skipped: allResults.skipped,
        }
      ),
      { status: 200 }
    );
  } catch (error: any) {
    console.error("❌ Bulk Steadfast error:", error);
    return NextResponse.json(
      sendResponse(false, error.message || "Internal server error"),
      { status: error.code === "ECONNABORTED" ? 504 : 500 }
    );
  }
}
