import {
  bangladeshCities,
  bangladeshCitiesBn,
  type BangladeshCity,
} from "@/features/client/product/lib/bangladesh-locations";

// Other spellings customers type, beyond the English and Bangla names.
const DISTRICT_ALIASES: Partial<Record<BangladeshCity, string[]>> = {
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

// Dhaka is matched separately: addresses often mention it alongside the real
// district, so it only wins when no other district is named.
const DHAKA_KEYWORDS = ["dhaka", "ঢাকা"];
const DHAKA_SUB_URBAN_KEYWORDS = ["savar", "সাভার", "dhamrai", "ধামরাই", "dohar", "দোহার"];

// ISO 3166-2:BD codes as sent in WooCommerce billing/shipping "state". BD-13
// (Dhaka) is left out on purpose: it is the checkout default, so most
// customers outside Dhaka leave it unchanged.
const STATE_CODE_DISTRICTS: Record<string, BangladeshCity> = {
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

// NFC makes both ways of writing য়/ড়/ঢ় compare equal; apostrophes are
// dropped so "Cox's" and "coxs" match.
function normalize(value: string) {
  return value.normalize("NFC").toLowerCase().replace(/['’`]/g, "");
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// English names must be whole words ("feni" must not match "fenix"). Bangla
// names match inside a word so suffixed forms like "কুমিল্লায়" still count.
function keywordPattern(keyword: string) {
  const normalized = escapeRegExp(normalize(keyword));
  return /[a-z]/.test(normalized)
    ? new RegExp(`(?<![a-z])${normalized}(?![a-z])`, "g")
    : new RegExp(normalized, "g");
}

const DISTRICT_PATTERNS = bangladeshCities
  .filter((city) => city !== "Dhaka City" && city !== "Dhaka Sub-Urban")
  .map((city) => ({
    city,
    patterns: [city, bangladeshCitiesBn[city], ...(DISTRICT_ALIASES[city] || [])].map(
      keywordPattern,
    ),
  }));
const DHAKA_PATTERNS = DHAKA_KEYWORDS.map(keywordPattern);
const DHAKA_SUB_URBAN_PATTERNS = DHAKA_SUB_URBAN_KEYWORDS.map(keywordPattern);

function lastIndex(text: string, patterns: RegExp[]) {
  let last = -1;
  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern)) {
      last = Math.max(last, match.index ?? -1);
    }
  }
  return last;
}

/**
 * Finds the district named in a free-text address. When several districts are
 * named, the one mentioned last wins, since Bangladeshi addresses usually end
 * with the district.
 */
export function detectDistrictFromText(
  ...parts: Array<string | null | undefined>
): BangladeshCity | undefined {
  const text = normalize(parts.filter(Boolean).join(" "));
  if (!text.trim()) return undefined;

  let best: { city: BangladeshCity; index: number } | undefined;
  for (const { city, patterns } of DISTRICT_PATTERNS) {
    const index = lastIndex(text, patterns);
    if (index >= 0 && (!best || index > best.index)) best = { city, index };
  }
  if (best) return best.city;

  if (lastIndex(text, DHAKA_SUB_URBAN_PATTERNS) >= 0) return "Dhaka Sub-Urban";
  if (lastIndex(text, DHAKA_PATTERNS) >= 0) return "Dhaka City";
  return undefined;
}

export function districtFromStateCode(code?: string | null) {
  return code ? STATE_CODE_DISTRICTS[code.trim().toUpperCase()] : undefined;
}

/**
 * District for an imported order: a district named in the address text wins,
 * then the WooCommerce/Shopify state code (except the BD-13 default), else "".
 */
export function resolveOrderDistrict(input: {
  addressParts: Array<string | null | undefined>;
  stateCode?: string | null;
}): BangladeshCity | "" {
  return (
    detectDistrictFromText(...input.addressParts) ||
    districtFromStateCode(input.stateCode) ||
    ""
  );
}
