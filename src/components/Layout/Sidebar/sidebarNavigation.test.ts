import assert from "node:assert/strict";
import { test } from "node:test";
import type { MenuItem } from "@/types/sidebar";
import {
  collectItemIds,
  filterMenuItemsByQuery,
  findActiveBranch,
  getBranchPath,
  matchesPath,
} from "./sidebarNavigation";

const menu: MenuItem[] = [
  { id: "dashboard", label: "Dashboard", href: "/admin/dashboard" },
  {
    id: "order-management",
    label: "Order Management",
    children: [
      { id: "all-orders", label: "All Orders", href: "/admin/order-management" },
      {
        id: "incomplete-orders",
        label: "Incomplete Orders",
        href: "/admin/order-management/orders/incomplete-orders",
      },
    ],
  },
  {
    id: "settings",
    label: "Settings",
    children: [
      { id: "sms-settings", label: "SMS ", href: "/admin/settings/sms" },
      {
        id: "order-settings",
        label: "Order Settings",
        href: "/admin/settings/order",
      },
    ],
  },
];

test("active branch prefers the deepest matching link", () => {
  // /admin/order-management is a prefix of the incomplete-orders route, so the
  // shorter link must not win and open the wrong row
  assert.deepEqual(
    findActiveBranch(menu, "/admin/order-management/orders/incomplete-orders"),
    ["order-management", "incomplete-orders"],
  );

  assert.deepEqual(findActiveBranch(menu, "/admin/order-management"), [
    "order-management",
    "all-orders",
  ]);
});

test("a nested detail page still opens its group", () => {
  assert.deepEqual(findActiveBranch(menu, "/admin/settings/sms/templates"), [
    "settings",
    "sms-settings",
  ]);
});

test("an unknown route opens nothing", () => {
  assert.deepEqual(findActiveBranch(menu, "/admin/unknown-page"), []);
  assert.deepEqual(findActiveBranch(menu, ""), []);
});

test("query-string links only match exactly", () => {
  const withQuery: MenuItem[] = [
    { id: "confirmed", label: "Confirmed", href: "/admin/orders?ref=confirmed" },
  ];

  assert.equal(matchesPath("/admin/orders?ref=confirmed", "/admin/orders"), true);
  assert.equal(
    matchesPath("/admin/orders?ref=confirmed", "/admin/orders/123"),
    false,
  );
  assert.deepEqual(findActiveBranch(withQuery, "/admin/orders"), ["confirmed"]);
});

test("branch path walks from the root to the requested id", () => {
  assert.deepEqual(getBranchPath(menu, "sms-settings"), [
    "settings",
    "sms-settings",
  ]);
  assert.deepEqual(getBranchPath(menu, "dashboard"), ["dashboard"]);
  assert.deepEqual(getBranchPath(menu, "nope"), []);
});

test("search keeps matching items and the parents leading to them", () => {
  const byChild = filterMenuItemsByQuery(menu, "incomplete");
  assert.deepEqual(
    byChild.map((item) => item.id),
    ["order-management"],
  );
  assert.deepEqual(
    byChild[0].children?.map((child) => child.id),
    ["incomplete-orders"],
  );

  // A matched group keeps its whole subtree so it can still be explored
  const byParent = filterMenuItemsByQuery(menu, "settings");
  assert.deepEqual(
    byParent.map((item) => item.id),
    ["settings"],
  );
  assert.equal(byParent[0].children?.length, 2);
});

test("search is case-insensitive and returns everything when empty", () => {
  assert.equal(filterMenuItemsByQuery(menu, "DASHBOARD").length, 1);
  assert.equal(filterMenuItemsByQuery(menu, "   ").length, menu.length);
  assert.equal(filterMenuItemsByQuery(menu, "zzz").length, 0);
});

test("collectItemIds gathers every id so results render expanded", () => {
  assert.deepEqual(collectItemIds(filterMenuItemsByQuery(menu, "incomplete")), [
    "order-management",
    "incomplete-orders",
  ]);
});
