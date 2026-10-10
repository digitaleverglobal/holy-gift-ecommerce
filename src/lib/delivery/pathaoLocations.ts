import "server-only";
import { connectToDatabase } from "@/database/db";
import { DeliveryPartnerModel } from "@/features/admin/deliveryPartners/schema/deliveryPartners.schema";
import { PathaoLocationCacheModel } from "@/features/admin/deliveryPartners/schema/pathaoLocationCache.schema";
import {
  PathaoService,
  type PathaoArea,
  type PathaoCity,
  type PathaoZone,
} from "./pathao";

// Pathao's location lists change rarely; refresh a cached list after a week.
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
// Parallel zone-list requests when building the search index for the first time.
const ZONE_FETCH_CONCURRENCY = 5;

export interface PathaoLocationSelection {
  city_id: number;
  city_name: string;
  zone_id: number;
  zone_name: string;
  area_id?: number;
  area_name?: string;
}

/**
 * Account used for location lookups: location IDs differ between Pathao's live
 * and sandbox environments, so a live account is preferred.
 */
async function locationService(): Promise<PathaoService> {
  await connectToDatabase();
  const partner = await DeliveryPartnerModel.findOne({
    partner_code: "PATHAO",
    is_active: true,
  }).lean();
  const active = (partner?.accounts || []).filter((account) => account.is_active);
  const preferred = active.find((account) => !account.sandbox) || active[0];
  if (!preferred) {
    throw new Error("No active Pathao account. Please add one in Delivery Settings.");
  }
  return PathaoService.getInstance(preferred._id.toString());
}

async function cachedList<T>(
  service: PathaoService,
  kind: "cities" | "zones" | "areas",
  parentId: number | null,
  fetch: () => Promise<T[]>,
): Promise<T[]> {
  const key = { environment: service.environment, kind, parent_id: parentId };
  const cached = await PathaoLocationCacheModel.findOne(key).lean();
  if (cached && Date.now() - new Date(cached.fetched_at).getTime() < CACHE_TTL_MS) {
    return cached.items as T[];
  }
  try {
    const items = await fetch();
    await PathaoLocationCacheModel.updateOne(
      key,
      { $set: { items, fetched_at: new Date() } },
      { upsert: true },
    );
    return items;
  } catch (error) {
    // Pathao unreachable: an outdated list is better than none.
    if (cached) return cached.items as T[];
    throw error;
  }
}

export async function getPathaoCities() {
  const service = await locationService();
  return cachedList<PathaoCity>(service, "cities", null, () => service.getCities());
}

export async function getPathaoZones(cityId: number) {
  const service = await locationService();
  return cachedList<PathaoZone>(service, "zones", cityId, () => service.getZones(cityId));
}

export async function getPathaoAreas(zoneId: number) {
  const service = await locationService();
  return cachedList<PathaoArea>(service, "areas", zoneId, () => service.getAreas(zoneId));
}

/** Environment the cached location IDs belong to. */
export async function pathaoLocationEnvironment() {
  return (await locationService()).environment;
}

function normalize(value: string) {
  return value.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
}

/**
 * Searches every Pathao city and zone, plus the areas of any zone already
 * opened once (Pathao has no search endpoint, and indexing every area up
 * front would take about a thousand requests). The first search fetches all
 * zone lists, which takes a few seconds; later searches use the cache.
 */
export async function searchPathaoLocations(query: string, limit = 30) {
  const needle = normalize(query);
  if (needle.length < 2) return [];

  const service = await locationService();
  const cities = await cachedList<PathaoCity>(service, "cities", null, () => service.getCities());

  const zonesByCity = new Map<number, PathaoZone[]>();
  for (let i = 0; i < cities.length; i += ZONE_FETCH_CONCURRENCY) {
    const batch = cities.slice(i, i + ZONE_FETCH_CONCURRENCY);
    const lists = await Promise.all(
      batch.map((city) =>
        cachedList<PathaoZone>(service, "zones", city.city_id, () =>
          service.getZones(city.city_id),
        ).catch(() => [] as PathaoZone[]),
      ),
    );
    batch.forEach((city, index) => zonesByCity.set(city.city_id, lists[index]));
  }

  const cityById = new Map(cities.map((city) => [city.city_id, city]));
  const zoneIndex = new Map<number, { city: PathaoCity; zone: PathaoZone }>();
  zonesByCity.forEach((zones, cityId) => {
    const city = cityById.get(cityId);
    if (city) zones.forEach((zone) => zoneIndex.set(zone.zone_id, { city, zone }));
  });

  const results: Array<PathaoLocationSelection & { label: string }> = [];

  const areaLists = await PathaoLocationCacheModel.find({
    environment: service.environment,
    kind: "areas",
  }).lean();
  for (const list of areaLists) {
    const parent = list.parent_id === null ? undefined : zoneIndex.get(list.parent_id);
    if (!parent) continue;
    for (const area of list.items as unknown as PathaoArea[]) {
      if (normalize(area.area_name).includes(needle)) {
        results.push({
          city_id: parent.city.city_id,
          city_name: parent.city.city_name,
          zone_id: parent.zone.zone_id,
          zone_name: parent.zone.zone_name.trim(),
          area_id: area.area_id,
          area_name: area.area_name.trim(),
          label: `${area.area_name.trim()}, ${parent.zone.zone_name.trim()}, ${parent.city.city_name}`,
        });
      }
    }
  }

  zoneIndex.forEach(({ city, zone }) => {
    if (normalize(zone.zone_name).includes(needle) || normalize(city.city_name).includes(needle)) {
      results.push({
        city_id: city.city_id,
        city_name: city.city_name,
        zone_id: zone.zone_id,
        zone_name: zone.zone_name.trim(),
        label: `${zone.zone_name.trim()}, ${city.city_name}`,
      });
    }
  });

  // Names that start with the query first, then shorter (more specific) labels.
  const rank = (label: string) => (normalize(label).startsWith(needle) ? 0 : 1);
  return results
    .sort((a, b) => rank(a.label) - rank(b.label) || a.label.length - b.label.length)
    .slice(0, limit);
}

/**
 * Checks that the zone belongs to the city and the area to the zone, and
 * returns the names to store with the IDs.
 */
export async function resolvePathaoLocation(input: {
  city_id: number;
  zone_id: number;
  area_id?: number;
}): Promise<PathaoLocationSelection> {
  const cities = await getPathaoCities();
  const city = cities.find((c) => c.city_id === input.city_id);
  if (!city) throw new Error("Unknown Pathao city");
  const zones = await getPathaoZones(city.city_id);
  const zone = zones.find((z) => z.zone_id === input.zone_id);
  if (!zone) throw new Error("This zone does not belong to the selected city");

  const selection: PathaoLocationSelection = {
    city_id: city.city_id,
    city_name: city.city_name,
    zone_id: zone.zone_id,
    zone_name: zone.zone_name.trim(),
  };
  if (input.area_id) {
    const areas = await getPathaoAreas(zone.zone_id);
    const area = areas.find((a) => a.area_id === input.area_id);
    if (!area) throw new Error("This area does not belong to the selected zone");
    selection.area_id = area.area_id;
    selection.area_name = area.area_name.trim();
  }
  return selection;
}
