import type { PipelineStage } from "mongoose";

// Shared by the legacy and batched paths: keep snapshot and projection semantics identical.
export const orderItemLookup = {
  $lookup: {
    from: "orderitems",
    localField: "_id",
    foreignField: "order_id",
    as: "items",
    pipeline: [
      {
        $lookup: {
          from: "productvariants",
          localField: "product_variant_id",
          foreignField: "_id",
          as: "product_variant_id",
          pipeline: [
            {
              $lookup: {
                from: "products",
                localField: "product_id",
                foreignField: "_id",
                as: "product_id",
                pipeline: [
                  {
                    $project: {
                      title: 1,
                      slug: 1,
                      images: { $slice: ["$images", 1] },
                      regular_price: 1,
                      special_price: 1,
                    },
                  },
                ],
              },
            },
            {
              $unwind: {
                path: "$product_id",
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $project: {
                SKU: 1,
                special_price: 1,
                regular_price: 1,
                stock: 1,
                image_url: 1,
                product_id: 1,
              },
            },
          ],
        },
      },
      {
        $unwind: {
          path: "$product_variant_id",
          preserveNullAndEmptyArrays: true,
        },
      },
      // Lookup variant attributes
      {
        $lookup: {
          from: "variantattributes",
          let: { variantId: "$product_variant_id._id" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$variant_id", "$$variantId"] },
              },
            },
            {
              $lookup: {
                from: "attributes",
                localField: "attribute_id",
                foreignField: "_id",
                as: "attribute_id",
                pipeline: [
                  {
                    $project: {
                      attribute_name: 1,
                    },
                  },
                ],
              },
            },
            {
              $unwind: {
                path: "$attribute_id",
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $lookup: {
                from: "attributeitems",
                localField: "attribute_item_id",
                foreignField: "_id",
                as: "attribute_item_id",
                pipeline: [
                  {
                    $project: {
                      item_name: 1,
                    },
                  },
                ],
              },
            },
            {
              $unwind: {
                path: "$attribute_item_id",
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $project: {
                _id: 1,
                attribute_name: "$attribute_id.attribute_name",
                item_name: "$attribute_item_id.item_name",
              },
            },
          ],
          as: "attributes",
        },
      },
      // Woo/custom order items retain immutable snapshots even when
      // no internal ProductVariant mapping exists. Adapt those
      // snapshots to the table's existing populated-variant shape.
      {
        $set: {
          product_variant_id: {
            $ifNull: [
              "$product_variant_id",
              {
                SKU: { $ifNull: ["$sku_snapshot", ""] },
                special_price: "$unit_price",
                regular_price: "$unit_price",
                stock: null,
                image_url: {
                  $cond: [
                    { $ifNull: ["$image_snapshot", false] },
                    ["$image_snapshot"],
                    [],
                  ],
                },
                product_id: {
                  title: {
                    $ifNull: ["$product_title_snapshot", "External store item"],
                  },
                  images: {
                    $cond: [
                      { $ifNull: ["$image_snapshot", false] },
                      ["$image_snapshot"],
                      [],
                    ],
                  },
                },
              },
            ],
          },
        },
      },
      {
        $project: {
          quantity: 1,
          unit_price: 1,
          subtotal: 1,
          grand_total: 1,
          product_variant_id: 1,
          attributes: 1,
          product_title_snapshot: 1,
          sku_snapshot: 1,
          image_snapshot: 1,
          selected_attributes_snapshot: 1,
          mapping_status: 1,
        },
      },
      { $limit: 5 }, // Limit items per order
    ],
  },
} satisfies PipelineStage.Lookup;
