/**
 * MongoDB Index Creation Script for Order Management API
 *
 * This script creates all necessary indexes for optimal performance
 * of the order management API with large datasets (5k-50k+ orders)
 *
 * USAGE:
 * 1. Connect to your MongoDB instance
 * 2. Switch to your database: use your_database_name
 * 3. Copy and paste this entire script
 * 4. Execute it
 *
 * IMPORTANT: Creating indexes on large collections may take time
 * Run this during low-traffic periods if possible
 */

print("🚀 Starting index creation for Order Management API optimization...\n");

// ==========================================
// PRIORITY 1 - CRITICAL (Apply These First)
// ==========================================
print("📊 Creating PRIORITY 1 indexes (Critical - Most Impact)...\n");

db.orders.createIndex(
  { order_status: 1, createdAt: -1 },
  { background: true, name: "idx_order_status_created" }
);
print("✅ Created: idx_order_status_created");

db.orders.createIndex(
  { assigned_to: 1, createdAt: -1 },
  { background: true, name: "idx_assigned_to_created" }
);
print("✅ Created: idx_assigned_to_created");

db.orders.createIndex(
  { order_source: 1, createdAt: -1 },
  { background: true, name: "idx_order_source_created" }
);
print("✅ Created: idx_order_source_created");

db.orders.createIndex(
  { payment_status: 1 },
  { background: true, name: "idx_payment_status" }
);
print("✅ Created: idx_payment_status");

db.orders.createIndex(
  { createdAt: -1 },
  { background: true, name: "idx_created_desc" }
);
print("✅ Created: idx_created_desc\n");

// ==========================================
// PRIORITY 2 - HIGH IMPACT
// ==========================================
print("📊 Creating PRIORITY 2 indexes (High Impact)...\n");

db.orders.createIndex(
  { courier: 1, createdAt: -1 },
  { background: true, name: "idx_courier_created" }
);
print("✅ Created: idx_courier_created");

db.orders.createIndex(
  { courier_status: 1 },
  { background: true, name: "idx_courier_status" }
);
print("✅ Created: idx_courier_status");

db.orders.createIndex(
  { district: 1 },
  { background: true, name: "idx_district" }
);
print("✅ Created: idx_district");

db.orders.createIndex(
  { follow_up_date: 1 },
  { background: true, name: "idx_follow_up_date" }
);
print("✅ Created: idx_follow_up_date");

db.orders.createIndex(
  { order_tag: 1 },
  { background: true, name: "idx_order_tag" }
);
print("✅ Created: idx_order_tag\n");

// ==========================================
// PRIORITY 3 - USEFUL FOR SPECIFIC FILTERS
// ==========================================
print("📊 Creating PRIORITY 3 indexes (Specific Filters)...\n");

db.orders.createIndex(
  { customer: 1 },
  { background: true, name: "idx_customer" }
);
print("✅ Created: idx_customer");

db.orders.createIndex(
  { is_printed: 1 },
  { background: true, name: "idx_is_printed" }
);
print("✅ Created: idx_is_printed");

db.orders.createIndex(
  { is_duplicate: 1 },
  { background: true, name: "idx_is_duplicate" }
);
print("✅ Created: idx_is_duplicate");

db.orders.createIndex(
  { grand_total: 1 },
  { background: true, name: "idx_grand_total" }
);
print("✅ Created: idx_grand_total");

db.orders.createIndex(
  { order_status_added_at: 1 },
  { background: true, name: "idx_order_status_added_at" }
);
print("✅ Created: idx_order_status_added_at");

db.orders.createIndex(
  { courier_submitted_at: 1 },
  { background: true, name: "idx_courier_submitted_at" }
);
print("✅ Created: idx_courier_submitted_at");

db.orders.createIndex({ thana: 1 }, { background: true, name: "idx_thana" });
print("✅ Created: idx_thana\n");

// "Previously unlinked from courier" reporting — queried together with the
// default createdAt range on the orders page.
db.orders.createIndex(
  { courier_unlinked: 1, createdAt: -1 },
  { background: true, name: "idx_courier_unlinked_created" }
);
print("✅ Created: idx_courier_unlinked_created\n");

// ==========================================
// COMPOUND INDEXES (For Common Combinations)
// ==========================================
print("📊 Creating COMPOUND indexes (Common Filter Combinations)...\n");

db.orders.createIndex(
  { order_status: 1, assigned_to: 1, createdAt: -1 },
  { background: true, name: "idx_status_assigned_created" }
);
print("✅ Created: idx_status_assigned_created");

db.orders.createIndex(
  { order_status: 1, order_source: 1, createdAt: -1 },
  { background: true, name: "idx_status_source_created" }
);
print("✅ Created: idx_status_source_created\n");

// The order table sorts by { createdAt: -1, _id: -1 } (the _id tie-break keeps
// chunked pages stable). Without _id in the index MongoDB cannot walk the
// index for that sort and fetches every matching order to sort it in memory.
// Not declared in orderSchema.ts on purpose: Mongoose autoIndex would build
// them on app start, under traffic. Run this script at a quiet hour instead.
db.orders.createIndex(
  { createdAt: -1, _id: -1 },
  { name: "idx_created_id_desc" }
);
print("✅ Created: idx_created_id_desc");

db.orders.createIndex(
  { order_status: 1, createdAt: -1, _id: -1 },
  { name: "idx_status_created_id" }
);
print("✅ Created: idx_status_created_id");

db.orders.createIndex(
  { assigned_to: 1, createdAt: -1, _id: -1 },
  { name: "idx_assigned_created_id" }
);
print("✅ Created: idx_assigned_created_id\n");

// Every Steadfast webhook and courier sync looks orders up by consignment ID;
// without this each one scans the whole orders collection.
db.orders.createIndex(
  { steadfast_consignment_id: 1 },
  { name: "idx_steadfast_consignment", sparse: true }
);
print("✅ Created: idx_steadfast_consignment\n");

// ==========================================
// RELATED COLLECTIONS
// ==========================================
print("📊 Creating indexes for RELATED COLLECTIONS...\n");

// Customers collection
db.customers.createIndex({ phone: 1 }, { background: true, name: "idx_phone" });
print("✅ Created: customers.idx_phone");

db.customers.createIndex(
  { alternative_phone: 1 },
  { background: true, name: "idx_alternative_phone" }
);
print("✅ Created: customers.idx_alternative_phone");

db.customers.createIndex(
  { total_completed_order: 1 },
  { background: true, name: "idx_total_completed_order" }
);
print("✅ Created: customers.idx_total_completed_order");

// Order Items collection
db.orderitems.createIndex(
  { order_id: 1 },
  { background: true, name: "idx_order_id" }
);
print("✅ Created: orderitems.idx_order_id");

db.orderitems.createIndex(
  { product_variant_id: 1 },
  { background: true, name: "idx_product_variant_id" }
);
print("✅ Created: orderitems.idx_product_variant_id");

// Order Notes collection
db.ordernotes.createIndex(
  { order_id: 1, note_type: 1, status: 1, createdAt: -1 },
  { background: true, name: "idx_order_note_type_status_created" }
);
print("✅ Created: ordernotes.idx_order_note_type_status_created");

// Product Variants collection
db.productvariants.createIndex(
  { product_id: 1 },
  { background: true, name: "idx_product_id" }
);
print("✅ Created: productvariants.idx_product_id\n");

// ==========================================
// VERIFICATION
// ==========================================
print("🔍 Verifying indexes...\n");

print("Orders collection indexes:");
var orderIndexes = db.orders.getIndexes();
orderIndexes.forEach(function (idx) {
  print("  - " + idx.name);
});

print("\nCustomers collection indexes:");
var customerIndexes = db.customers.getIndexes();
customerIndexes.forEach(function (idx) {
  print("  - " + idx.name);
});

print("\nOrderItems collection indexes:");
var itemIndexes = db.orderitems.getIndexes();
itemIndexes.forEach(function (idx) {
  print("  - " + idx.name);
});

print("\nOrderNotes collection indexes:");
var noteIndexes = db.ordernotes.getIndexes();
noteIndexes.forEach(function (idx) {
  print("  - " + idx.name);
});

print("\n✨ Index creation complete!\n");
print("📈 Your Order Management API should now be significantly faster.");
print("⚠️  Note: Index creation on large collections may take time.");
print("🔍 Monitor your application logs for performance improvements.\n");

// ==========================================
// OPTIONAL: Check Index Sizes
// ==========================================
print("📊 Index sizes:\n");
print("Orders collection stats:");
var ordersStats = db.orders.stats();
print("  Total documents: " + ordersStats.count);
print("  Total size: " + (ordersStats.size / 1024 / 1024).toFixed(2) + " MB");
print(
  "  Index size: " +
    (ordersStats.totalIndexSize / 1024 / 1024).toFixed(2) +
    " MB"
);

print("\n✅ All optimizations applied successfully!");
