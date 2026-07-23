import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { OrderModel, ProductVariantModel } from "@/database/models";
import SteadfastService from "@/lib/delivery/steadfast";
import { sendResponse } from "@/utils/sendResponse";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { headers } from "next/headers";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { getServerAuthSession } from "@/lib/authOptions";
import { OrderItemModel } from "@/features/admin/orders/schema/orderSchema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { ProductComboModel } from "@/features/admin/products/schema/productCombo.schema";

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
    status: "success" | "error";
  }>,
  orders: any[],
  req: any,
  session: any,
  accountId: string | undefined,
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
      // Update successful order
      await OrderModel.findByIdAndUpdate(orderId, {
        steadfast_consignment_id: result.consignment_id,
        steadfast_tracking_code: result.tracking_code,
        steadfast_status: result.status || "in_review",
        steadfast_sent_at: new Date(),
        steadfast_account_id: accountId || null,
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
        description: `Sent order to Steadfast via bulk upload${accountId ? ` using account ${accountId}` : ""}${retryAttempt > 0 ? ` (retry ${retryAttempt})` : ""}`,
        metadata: {
          orderId,
          invoice: result.invoice,
          consignment_id: result.consignment_id,
          tracking_code: result.tracking_code,
          account_id: accountId || null,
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
    const orders = await OrderModel.find({
      _id: { $in: orderIds },
      order_status: "confirmed",
      steadfast_consignment_id: { $exists: false },
    })
      .populate({ path: "customer", model: CustomerModel })
      .lean();

    if (orders.length === 0) {
      return NextResponse.json(
        sendResponse(false, "No valid confirmed orders found to send"),
        { status: 400 }
      );
    }

    // Check for orders that were already sent or not confirmed
    const alreadySentOrInvalid: string[] = [];
    if (orders.length < orderIds.length) {
      const foundIds = orders.map((o) => o._id.toString());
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
        name: item.product_variant_id?.product_id?.name || "Product",
        quantity: item.quantity,
      }));

      const steadfastOrderData = SteadfastService.buildOrderRequest({
        id: order._id.toString(),
        invoiceId: order.invoice_id,
        shippingAddress: {
          name: (order.customer as any)?.name || "Customer Name",
          mobile: (order.customer as any)?.phone || "",
          alternativeNumber: (order.customer as any)?.alternative_phone || undefined,
          email: (order.customer as any)?.email || undefined,
          address: order.shipping_address,
          district: order.district,
        },
        customer: {
          name: (order.customer as any)?.name,
          phone: (order.customer as any)?.phone,
          email: (order.customer as any)?.email,
        },
        orderSummary: {
          grandTotal: order.grand_total,
          dueAmount: order.due_amount,
        },
        products,
      });

      bulkOrdersData.push(steadfastOrderData);
    }

    console.log(`🚀 Sending ${bulkOrdersData.length} orders to Steadfast Bulk API`);

    const headerList = await headers();
    const req = { headers: headerList };

    // Track all results across attempts
    const allResults: ProcessingResult = {
      success: [],
      failed: [],
      skipped: [],
    };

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

    // Main attempt - Create Steadfast service instance and make real API call
    const steadfastService = await SteadfastService.getInstance(account_id);
    const response = await steadfastService.createBulkOrders(bulkOrdersData);

    console.log("📦 Steadfast bulk API response received:", {
      status: response.status,
      message: response.message,
      totalResults: response.results?.length || 0,
      successful: response.results?.filter((r: any) => r.status === "success" && r.consignment_id && r.tracking_code).length || 0,
      failed: response.results?.filter((r: any) => r.status === "error" || !r.consignment_id || !r.tracking_code).length || 0,
      sampleResults: response.results?.slice(0, 3).map((r: any) => ({
        invoice: r.invoice || "N/A",
        status: r.status || "unknown",
        consignment_id: r.consignment_id || null,
        tracking_code: r.tracking_code || null,
      })) || [],
    });

    if (response.status === 200 && response.results) {
      const attemptResults = await processBulkResults(
        response.results,
        orders,
        req,
        session,
        account_id,
        0,
      );

      console.log("📊 Processed results:", {
        success: attemptResults.success.length,
        failed: attemptResults.failed.length,
        skipped: attemptResults.skipped.length,
      });

      allResults.success.push(...attemptResults.success);
      allResults.failed.push(...attemptResults.failed);

      // Auto-retry failed orders if enabled
      if (autoRetry && attemptResults.failed.length > 0) {
        console.log(`🔄 Auto-retrying ${attemptResults.failed.length} failed orders...`);

        for (let retryAttempt = 1; retryAttempt <= maxRetries; retryAttempt++) {
          // Prepare retry data - only failed orders
          const retryOrdersData = bulkOrdersData.filter((data) =>
            attemptResults.failed.some((f) => f.invoiceId === data.invoice)
          );

          if (retryOrdersData.length === 0) break;

          console.log(`🔄 Retry attempt ${retryAttempt} for ${retryOrdersData.length} orders`);

          // Add delay before retry
          await new Promise((resolve) => setTimeout(resolve, 2000));

          const retryResponse = await steadfastService.createBulkOrders(retryOrdersData);

          if (retryResponse.status === 200 && retryResponse.results) {
            // Get the orders that are being retried
            const retryOrders = orders.filter((order) =>
              attemptResults.failed.some((f) => f.orderId === order._id.toString())
            );

            const retryResults = await processBulkResults(
              retryResponse.results,
              retryOrders,
              req,
              session,
              account_id,
              retryAttempt,
            );

            // Update failed list - remove succeeded orders
            const newlySucceeded = retryResults.success.map((s) => s.invoiceId);
            attemptResults.failed = attemptResults.failed.filter(
              (f) => !newlySucceeded.includes(f.invoiceId)
            );

            allResults.success.push(...retryResults.success);
            allResults.failed.push(...retryResults.failed);

            console.log(
              `🔄 Retry ${retryAttempt} completed: ${retryResults.success.length} succeeded, ${retryResults.failed.length} still failed`
            );

            // Stop if all succeeded
            if (retryResults.failed.length === 0) break;
          }
        }
      }
    } else {
      return NextResponse.json(
        sendResponse(false, response.message || "Failed to create bulk orders"),
        { status: response.status || 500 }
      );
    }

    // Prepare final summary
    const summary = {
      total: orderIds.length,
      success: allResults.success.length,
      failed: allResults.failed.length,
      skipped: allResults.skipped.length,
      retries: autoRetry ? maxRetries : 0,
    };

    console.log("✅ Final summary:", summary);

    return NextResponse.json(
      sendResponse(true, "Bulk order processing completed", {
        summary,
        success: allResults.success,
        failed: allResults.failed,
        skipped: allResults.skipped,
      }),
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
