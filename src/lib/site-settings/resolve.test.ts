import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveSiteSettings } from "./resolve";

test("configured site settings are used as entered", () => {
  assert.deepEqual(
    resolveSiteSettings(
      {
        site_name: " Kafela Mart ",
        support_email: "help@kafelamart.com",
        customer_support_number: "+880 1700 000000",
      },
      "https://kafelamart.com",
    ),
    {
      siteName: "Kafela Mart",
      supportEmail: "help@kafelamart.com",
      supportPhone: "+880 1700 000000",
    },
  );
});

test("empty settings keep Holy Gift's previous values on Holy Gift", () => {
  assert.deepEqual(resolveSiteSettings(null, "https://holygift.com.bd"), {
    siteName: "Holy Gift",
    supportEmail: "support@holygift.com.bd",
    supportPhone: "+880 17 195 50005",
  });
});

test("a site without a support email gets one on its own domain, never another site's", () => {
  assert.equal(
    resolveSiteSettings({ support_email: "" }, "https://www.kafelamart.com")
      .supportEmail,
    "support@kafelamart.com",
  );
});
