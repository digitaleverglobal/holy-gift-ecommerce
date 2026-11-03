/* global db, print, printjson */
// Backfill: re-detect district for WooCommerce/Shopify orders.
//
// Imported orders used to store the store's state code (e.g. "BD-13") as the
// district. This recomputes it from the address saved in customer_snapshot,
// using the same rules as the importers (src/lib/location/detectDistrict.ts):
//   1. A district named in the address text (English or Bangla); if several
//      are named, the last one wins; Dhaka only when no other is named
//   2. The state code, except the BD-13 checkout default
//   3. Otherwise blank, for staff to fill in
//
// Only orders whose district is not already a valid district name are
// touched, so districts staff corrected by hand are kept.
//
// How to run: open the database in MongoDB Compass, open the mongosh tab
// (">_MONGOSH" at the bottom), make sure it is on the right database
// (`use <database name>`), paste this whole file and press Enter.
// Run it once with DRY_RUN = true and check the summary, then set it to false.

const DRY_RUN = true;

// Keep in sync with bangladeshCities / bangladeshCitiesBn in
// src/features/client/product/lib/bangladesh-locations.ts.
const VALID_DISTRICTS = {
  "Bagerhat": "বাগেরহাট",
  "Bandarban": "বান্দরবান",
  "Barguna": "বরগুনা",
  "Barishal": "বরিশাল",
  "Bhola": "ভোলা",
  "Bogra": "বগুড়া",
  "Brahmanbaria": "ব্রাহ্মণবাড়িয়া",
  "Chandpur": "চাঁদপুর",
  "Chapainawabganj": "চাঁপাইনবাবগঞ্জ",
  "Chittagong": "চট্টগ্রাম",
  "Chuadanga": "চুয়াডাঙ্গা",
  "Cox's Bazar": "কক্সবাজার",
  "Cumilla": "কুমিল্লা",
  "Dinajpur": "দিনাজপুর",
  "Faridpur": "ফরিদপুর",
  "Feni": "ফেনী",
  "Gaibandha": "গাইবান্ধা",
  "Gazipur": "গাজীপুর",
  "Gopalganj": "গোপালগঞ্জ",
  "Habiganj": "হবিগঞ্জ",
  "Jamalpur": "জামালপুর",
  "Jashore": "যশোর",
  "Jhalokati": "ঝালকাঠি",
  "Jhenaidah": "ঝিনাইদহ",
  "Joypurhat": "জয়পুরহাট",
  "Khagrachori": "খাগড়াছড়ি",
  "Khulna": "খুলনা",
  "Kishoreganj": "কিশোরগঞ্জ",
  "Kurigram": "কুড়িগ্রাম",
  "Kustia": "কুষ্টিয়া",
  "Lalmonirhat": "লালমনিরহাট",
  "Laxmipur": "লক্ষ্মীপুর",
  "Madaripur": "মাদারীপুর",
  "Magura": "মাগুরা",
  "Manikganj": "মানিকগঞ্জ",
  "Meherpur": "মেহেরপুর",
  "Moulvibazar": "মৌলভীবাজার",
  "Munshiganj": "মুন্সিগঞ্জ",
  "Mymensingh": "ময়মনসিংহ",
  "Naogaon": "নওগাঁ",
  "Narail": "নড়াইল",
  "Narayanganj": "নারায়ণগঞ্জ",
  "Narshindi": "নরসিংদী",
  "Natore": "নাটোর",
  "Netrokona": "নেত্রকোণা",
  "Nilphamari": "নীলফামারী",
  "Noakhali": "নোয়াখালী",
  "Pabna": "পাবনা",
  "Panchgarh": "পঞ্চগড়",
  "Patuakhali": "পটুয়াখালী",
  "Pirojpur": "পিরোজপুর",
  "Rajbari": "রাজবাড়ী",
  "Rajshahi": "রাজশাহী",
  "Rangamati": "রাঙ্গামাটি",
  "Rangpur": "রংপুর",
  "Shariatpur": "শরীয়তপুর",
  "Shatkhira": "সাতক্ষীরা",
  "Sherpur": "শেরপুর",
  "Sirajganj": "সিরাজগঞ্জ",
  "Sunamganj": "সুনামগঞ্জ",
  "Sylhet": "সিলেট",
  "Tangail": "টাঙ্গাইল",
  "Thakurgaon": "ঠাকুরগাঁও",
  "Dhaka City": "ঢাকা সিটি",
  "Dhaka Sub-Urban": "ঢাকা শহরতলী",
};

const DISTRICT_ALIASES = {
  Barishal: ["barisal"],
  Bogra: ["bogura", "বগুরা"],
  Brahmanbaria: ["b.baria", "ব্রাহ্মনবাড়িয়া", "বি-বাড়িয়া", "বি বাড়িয়া"],
  Chandpur: ["চাদপুর"],
  Chapainawabganj: ["chapai", "chapai nawabganj", "চাঁপাই", "চাপাই"],
  Chittagong: ["chattogram", "ctg", "চট্রগ্রাম"],
  "Cox's Bazar": ["coxs bazar", "cox bazar", "coxsbazar"],
  Cumilla: ["comilla"],
  Feni: ["ফেনি"],
  Gazipur: ["গাজিপুর"],
  Jashore: ["jessore"],
  Jhalokati: ["jhalakathi", "jhalokathi", "ঝালকাঠী"],
  Khagrachori: ["khagrachari", "খাগড়াছড়ী"],
  Kustia: ["kushtia", "কুস্টিয়া"],
  Laxmipur: ["lakshmipur", "লক্ষীপুর"],
  Madaripur: ["মাদারিপুর"],
  Moulvibazar: ["moulvi bazar", "maulvibazar", "মৌলভি বাজার"],
  Munshiganj: ["মুন্সীগঞ্জ"],
  Narshindi: ["narsingdi", "narsingdhi", "নরসিংদি"],
  Netrokona: ["netrakona", "নেত্রকোনা"],
  Nilphamari: ["নিলফামারী"],
  Noakhali: ["নোয়াখালি"],
  Panchgarh: ["panchagarh"],
  Patuakhali: ["পটুয়াখালি"],
  Rajbari: ["রাজবাড়ি"],
  Rajshahi: ["রাজশাহি"],
  Rangamati: ["রাঙামাটি"],
  Shariatpur: ["শরিয়তপুর"],
  Shatkhira: ["satkhira"],
};

const DHAKA_KEYWORDS = ["dhaka", "ঢাকা"];
const DHAKA_SUB_URBAN_KEYWORDS = ["savar", "সাভার", "dhamrai", "ধামরাই", "dohar", "দোহার"];

const STATE_CODE_DISTRICTS = {
  "BD-05": "Bagerhat", "BD-01": "Bandarban", "BD-02": "Barguna",
  "BD-06": "Barishal", "BD-07": "Bhola", "BD-03": "Bogra",
  "BD-04": "Brahmanbaria", "BD-09": "Chandpur", "BD-45": "Chapainawabganj",
  "BD-10": "Chittagong", "BD-12": "Chuadanga", "BD-11": "Cox's Bazar",
  "BD-08": "Cumilla", "BD-14": "Dinajpur", "BD-15": "Faridpur",
  "BD-16": "Feni", "BD-19": "Gaibandha", "BD-18": "Gazipur",
  "BD-17": "Gopalganj", "BD-20": "Habiganj", "BD-21": "Jamalpur",
  "BD-22": "Jashore", "BD-25": "Jhalokati", "BD-23": "Jhenaidah",
  "BD-24": "Joypurhat", "BD-29": "Khagrachori", "BD-27": "Khulna",
  "BD-26": "Kishoreganj", "BD-28": "Kurigram", "BD-30": "Kustia",
  "BD-32": "Lalmonirhat", "BD-31": "Laxmipur", "BD-36": "Madaripur",
  "BD-37": "Magura", "BD-33": "Manikganj", "BD-39": "Meherpur",
  "BD-38": "Moulvibazar", "BD-35": "Munshiganj", "BD-34": "Mymensingh",
  "BD-48": "Naogaon", "BD-43": "Narail", "BD-40": "Narayanganj",
  "BD-42": "Narshindi", "BD-44": "Natore", "BD-41": "Netrokona",
  "BD-46": "Nilphamari", "BD-47": "Noakhali", "BD-49": "Pabna",
  "BD-52": "Panchgarh", "BD-51": "Patuakhali", "BD-50": "Pirojpur",
  "BD-53": "Rajbari", "BD-54": "Rajshahi", "BD-56": "Rangamati",
  "BD-55": "Rangpur", "BD-62": "Shariatpur", "BD-58": "Shatkhira",
  "BD-57": "Sherpur", "BD-59": "Sirajganj", "BD-61": "Sunamganj",
  "BD-60": "Sylhet", "BD-63": "Tangail", "BD-64": "Thakurgaon",
};

function normalize(value) {
  return value.normalize("NFC").toLowerCase().replace(/['’`]/g, "");
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// English names must be whole words; Bangla names may carry suffixes.
function keywordPattern(keyword) {
  const normalized = escapeRegExp(normalize(keyword));
  return /[a-z]/.test(normalized)
    ? new RegExp(`(?<![a-z])${normalized}(?![a-z])`, "g")
    : new RegExp(normalized, "g");
}

const DISTRICT_PATTERNS = Object.keys(VALID_DISTRICTS)
  .filter((city) => city !== "Dhaka City" && city !== "Dhaka Sub-Urban")
  .map((city) => ({
    city,
    patterns: [city, VALID_DISTRICTS[city], ...(DISTRICT_ALIASES[city] || [])].map(keywordPattern),
  }));
const DHAKA_PATTERNS = DHAKA_KEYWORDS.map(keywordPattern);
const DHAKA_SUB_URBAN_PATTERNS = DHAKA_SUB_URBAN_KEYWORDS.map(keywordPattern);

function lastIndex(text, patterns) {
  let last = -1;
  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern)) last = Math.max(last, match.index);
  }
  return last;
}

function detectDistrictFromText(parts) {
  const text = normalize(parts.filter(Boolean).join(" "));
  if (!text.trim()) return undefined;
  let best;
  for (const { city, patterns } of DISTRICT_PATTERNS) {
    const index = lastIndex(text, patterns);
    if (index >= 0 && (!best || index > best.index)) best = { city, index };
  }
  if (best) return best.city;
  if (lastIndex(text, DHAKA_SUB_URBAN_PATTERNS) >= 0) return "Dhaka Sub-Urban";
  if (lastIndex(text, DHAKA_PATTERNS) >= 0) return "Dhaka City";
  return undefined;
}

function text(address, key) {
  const value = address && address[key];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

// Shipping when it holds an address, otherwise billing. WooCommerce uses
// address_1/state, Shopify address1/province_code.
function districtFromSnapshot(snapshot) {
  const shipping = snapshot && snapshot.shipping_address;
  const billing = snapshot && snapshot.billing_address;
  const address = text(shipping, "address_1") || text(shipping, "address1") ? shipping : billing;
  const fromText = detectDistrictFromText([
    text(address, "address_1") || text(address, "address1"),
    text(address, "address_2") || text(address, "address2"),
    text(address, "city"),
    text(address, "province"),
  ]);
  const code = (text(address, "state") || text(address, "province_code") || "").toUpperCase();
  return fromText || STATE_CODE_DISTRICTS[code] || "";
}

(() => {
  print(DRY_RUN ? "DRY RUN: nothing will be written" : "APPLY: orders will be updated");

  const cursor = db.orders.find(
    {
      source_channel: { $in: ["woocommerce", "shopify"] },
      district: { $nin: Object.keys(VALID_DISTRICTS) },
    },
    { invoice_id: 1, district: 1, customer_snapshot: 1 },
  );

  const changes = {};
  const samples = [];
  const operations = [];
  let scanned = 0;
  let leftBlank = 0;

  cursor.forEach((order) => {
    scanned++;
    const district = districtFromSnapshot(order.customer_snapshot);
    if (!district) leftBlank++;
    const current = order.district === undefined ? null : order.district;
    if ((current || "") === district) return;

    const key = `${current || "(blank)"} -> ${district || "(blank)"}`;
    changes[key] = (changes[key] || 0) + 1;
    if (samples.length < 20) samples.push({ invoice_id: order.invoice_id, from: current, to: district });
    operations.push({
      updateOne: {
        // Including the old value skips orders edited while this runs.
        filter: { _id: order._id, district: current },
        update: { $set: { district } },
      },
    });
  });

  print(`Scanned ${scanned} channel orders without a valid district`);
  print(`${operations.length} to update, ${leftBlank} with no district found (left blank)`);
  print("Changes (old -> new: count):");
  Object.entries(changes)
    .sort((a, b) => b[1] - a[1])
    .forEach(([key, count]) => print(`  ${key}: ${count}`));
  print("Sample orders:");
  printjson(samples);

  if (DRY_RUN || operations.length === 0) {
    if (DRY_RUN) print("Dry run only. Set DRY_RUN = false and run again to apply.");
    return;
  }
  const result = db.orders.bulkWrite(operations, { ordered: false });
  print(`Updated ${result.modifiedCount} orders`);
})();
