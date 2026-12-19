import { test } from "node:test";
import assert from "node:assert/strict";
import { steadfastTrackingUrl } from "./steadfastTracking";

test("the link Steadfast sent wins", () => {
  assert.equal(
    steadfastTrackingUrl({
      steadfast_tracking_link: "https://steadfast.com.bd/tl/a1b2c3d4",
      steadfast_tracking_code: "15BAEB8A",
    }),
    "https://steadfast.com.bd/tl/a1b2c3d4",
  );
});

test("older orders fall back to the tracking code link", () => {
  assert.equal(
    steadfastTrackingUrl({ steadfast_tracking_code: "15BAEB8A" }),
    "https://steadfast.com.bd/t/15BAEB8A",
  );
  assert.equal(
    steadfastTrackingUrl({ steadfast_tracking_link: "", steadfast_tracking_code: "15BAEB8A" }),
    "https://steadfast.com.bd/t/15BAEB8A",
  );
});

test("a link that is not https is not used", () => {
  assert.equal(
    steadfastTrackingUrl({
      steadfast_tracking_link: "javascript:alert(1)",
      steadfast_tracking_code: "15BAEB8A",
    }),
    "https://steadfast.com.bd/t/15BAEB8A",
  );
});

test("no link and no code gives null", () => {
  assert.equal(steadfastTrackingUrl({}), null);
  assert.equal(steadfastTrackingUrl({ steadfast_tracking_code: "  " }), null);
});

test("new SFR codes get no broken /t/ link when no link was saved", () => {
  assert.equal(
    steadfastTrackingUrl({ steadfast_tracking_code: "SFR261214ST70E6D5FBD" }),
    null,
  );
  assert.equal(
    steadfastTrackingUrl({ steadfast_tracking_link: "", steadfast_tracking_code: "sfr261214st70e6d5fbd" }),
    null,
  );
});

test("a saved link still wins for SFR codes", () => {
  assert.equal(
    steadfastTrackingUrl({
      steadfast_tracking_link: "https://steadfast.com.bd/tl/a1b2c3d4",
      steadfast_tracking_code: "SFR261214ST70E6D5FBD",
    }),
    "https://steadfast.com.bd/tl/a1b2c3d4",
  );
});
