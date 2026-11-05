import { ValidationError } from "@/lib/errors/custom-errors";
import { MAX_DETAIL_IDS } from "../utils/chunkedOrders";

export function parseDetailIds(value: string | null): string[] | null {
  if (value === null) return null;
  const ids = value.split(",");
  if (
    !ids.length ||
    ids.length > MAX_DETAIL_IDS ||
    ids.some((id) => !/^[a-f\d]{24}$/i.test(id))
  ) {
    throw new ValidationError(
      `Provide between 1 and ${MAX_DETAIL_IDS} valid order IDs`,
    );
  }
  return [...new Set(ids)];
}

/**
 * Splits a `[...filter, { $facet: { metadata, data } }]` pipeline into a count
 * pipeline and a page pipeline that run as two queries.
 *
 * Stages inside `$facet` cannot use indexes, so executing the facet made
 * MongoDB fetch and sort EVERY matching order just to return one page — on the
 * "All" tab, the whole collection on every load. Run separately, the page's
 * `$sort/$skip/$limit` sit directly after the `$match` and walk the
 * `{ createdAt: -1, _id: -1 }` index, reading only the rows it returns.
 */
export function splitFacetPipeline(pipeline: any[]) {
  const index = pipeline.findIndex((stage) => stage.$facet);
  if (index === -1) throw new Error("Pipeline has no $facet stage");
  const prefix = pipeline.slice(0, index);
  const { metadata, data } = pipeline[index].$facet;
  return {
    countPipeline: [...prefix, ...metadata],
    dataPipeline: [...prefix, ...data],
  };
}

/** Removes display-only joins after pagination. Filter joins stay untouched. */
export function summarizeOrderFacet(stage: any) {
  const deferred = new Set([
    "items",
    "staff_note",
    "staff_notes",
    "created_by",
    "assign_by",
    "payment_gateway",
  ]);
  // List cells and ID-based actions use these fields. Print/export explicitly
  // obtain the complete response before consuming any other fields.
  const fields = [
    "_id",
    "invoice_id",
    "order_status",
    "customer",
    "assigned_to",
    "order_source",
    "order_tag",
    "customer_tag",
    "createdAt",
    "updatedAt",
    "shipping_address",
    "shipping_charge",
    "subtotal",
    "grand_total",
    "paid_amount",
    "due_amount",
    "discount_amount",
    "coupon_discount_amount",
    "return_amount",
    "is_duplicate",
    "is_printed",
    "printed_at",
    "printed_by",
    "last_updated_by",
    "courier",
    "steadfast_status",
    "steadfast_tracking_code",
    "steadfast_tracking_link",
    "steadfast_sent_at",
    "courier_status",
    "courier_inv_id",
    "pathao_consignment_id",
    "pathao_status",
    "pathao_sent_at",
    "pathao_delivery_fee",
    "facebook_tracking",
    "has_additional_products",
    "sale_type",
    "additional_products_amount",
    "is_bump_order",
    "parent_order_id",
    "parent_order",
  ];
  return {
    ...stage,
    $facet: {
      ...stage.$facet,
      data: [
        ...stage.$facet.data.filter(
          (part: any) =>
            !deferred.has(part.$lookup?.as) &&
            !deferred.has(part.$unwind?.path?.slice(1)) &&
            !part.$addFields?.staff_note,
        ),
        { $project: Object.fromEntries(fields.map((field) => [field, 1])) },
        { $set: { items: [], details_pending: true } },
      ],
    },
  };
}
