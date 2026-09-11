import assert from "node:assert/strict";
import { test } from "node:test";
import { formatCustomerAnalytics } from "./formatCustomerAnalytics";

const order = {
  createdAt: new Date("2026-08-29T08:56:00Z"),
  order_status: "completed",
  shipping_address: "Order delivery address",
  district: "Dhaka",
  items: [{ product_variant_id: null, quantity: 2, unit_price: 1599 }],
  products: [],
  variants: [],
};

test("completed external items remain visible without catalog mappings", () => {
  const result = formatCustomerAnalytics({
    _id: "customer",
    orders: [order],
    total_orders: 1,
    delivered_orders: 1,
    total_order_amount: 3198,
  });
  assert.equal(result.ordered_products.length, 1);
  assert.equal(result.ordered_products[0].product_name, "External store item");
  assert.equal(result.ordered_products[0].order_status, "completed");
  assert.equal(result.ordered_products[0].quantity, 2);
  assert.equal(result.ordered_products[0].unit_price, 1599);
  assert.equal(result.customer_info.address, order.shipping_address);
  assert.equal(result.customer_info.district, order.district);
  assert.equal(result.orders.completed, 1);
  assert.equal(result.total_order_amount, 3198);
});

test("uses catalog details per item and snapshots when mappings are missing", () => {
  const result = formatCustomerAnalytics({
    orders: [
      {
        ...order,
        items: [
          { product_variant_id: "variant", quantity: 3, unit_price: 100 },
          { product_variant_id: "variant", quantity: 1, unit_price: 90 },
          {
            product_variant_id: "deleted",
            product_title_snapshot: "Saved title",
            sku_snapshot: "saved-sku",
            quantity: 2,
            unit_price: 50,
          },
        ],
        variants: [
          { _id: "variant", product_id: "product", SKU: "catalog-sku" },
        ],
        products: [{ _id: "product", title: "Catalog title" }],
      },
    ],
  });
  assert.deepEqual(
    result.ordered_products.map((p) => [
      p.product_name,
      p.sku,
      p.quantity,
      p.unit_price,
    ]),
    [
      ["Catalog title", "catalog-sku", 3, 100],
      ["Catalog title", "catalog-sku", 1, 90],
      ["Saved title", "saved-sku", 2, 50],
    ],
  );
});

test("prefers saved profile address and otherwise chooses latest available order address", () => {
  const customer = {
    address: "Profile address",
    district: "Profile district",
    orders: [
      order,
      {
        ...order,
        createdAt: new Date("2026-09-01"),
        shipping_address: "New address",
        district: "New district",
      },
      {
        ...order,
        createdAt: new Date("2026-08-01"),
        shipping_address: "Old address",
      },
      {
        ...order,
        createdAt: new Date("2026-09-02"),
        shipping_address: "",
        district: "",
      },
    ],
  };
  assert.equal(
    formatCustomerAnalytics(customer).customer_info.address,
    "Profile address",
  );
  assert.equal(
    formatCustomerAnalytics(customer).customer_info.district,
    "Profile district",
  );
  const result = formatCustomerAnalytics({
    ...customer,
    address: "",
    district: null,
  });
  assert.equal(result.customer_info.address, "New address");
  assert.equal(result.customer_info.district, "New district");
  assert.equal(customer.address, "Profile address");
});

test("customers without orders or addresses retain empty fields", () => {
  const result = formatCustomerAnalytics({});
  assert.deepEqual(result.ordered_products, []);
  assert.equal(result.customer_info.address, undefined);
  assert.equal(result.customer_info.district, undefined);
});
