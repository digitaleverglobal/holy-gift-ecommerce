// Large order pages (limit > ORDER_CHUNK_SIZE) are not fetched in one
// request. The server renders the first chunk; the browser loads the rest of
// the page in ORDER_CHUNK_SIZE pieces using the API's `offset` parameter.
// One 5000-row request regularly exceeded the server-side fetch timeout and
// rendered as "No data found"; each chunk stays well inside it.
export const ORDER_CHUNK_SIZE = 500;

/**
 * Largest page the table offers; the API never returns more per request, and
 * the orders page redirects larger `limit` values down to it. Was 5000 — every
 * row of a page is loaded (chunked, but all of it) and re-loaded on refresh,
 * which was too much for the database.
 */
export const MAX_ORDER_PAGE_SIZE = 2000;

/**
 * Most order IDs one `detailIds` request may carry. Print/Export of a full
 * 2000-row selection is 20 requests at this size (it was 100 at 20 per request,
 * which took minutes). Kept at 100 so the API stays on its per-page item join.
 */
export const MAX_DETAIL_IDS = 100;

/** Rows the current page should contain once every chunk has loaded. */
export function expectedPageRows(total: number, page: number, limit: number) {
  return Math.max(0, Math.min(limit, total - (page - 1) * limit));
}

/**
 * The next chunk to request, or null when the page is complete. `fetched`
 * counts rows received from the API (duplicates included), so the offset
 * always advances even when a chunk only repeats rows already shown.
 */
export function nextChunk(params: {
  page: number;
  limit: number;
  expected: number;
  fetched: number;
}): { offset: number; limit: number } | null {
  const remaining = params.expected - params.fetched;
  if (remaining <= 0) return null;
  return {
    offset: (params.page - 1) * params.limit + params.fetched,
    limit: Math.min(ORDER_CHUNK_SIZE, remaining),
  };
}

/**
 * Query string for one chunk: the page's own filters, with the chunk's
 * offset/limit. `page` is kept so the API echoes it back unchanged.
 */
export function buildChunkQuery(
  queryString: string,
  chunk: { offset: number; limit: number },
): string {
  const params = new URLSearchParams(queryString);
  params.set("offset", String(chunk.offset));
  params.set("limit", String(chunk.limit));
  params.set("view", "summary");
  return params.toString();
}

/**
 * Appends rows not already present. Orders created between two chunk
 * requests shift later offsets by one, which would otherwise repeat a row.
 */
export function appendUniqueRows<T extends { _id: string }>(
  existing: T[],
  incoming: T[],
): T[] {
  const seen = new Set(existing.map((row) => row._id));
  const fresh = incoming.filter((row) => {
    if (seen.has(row._id)) return false;
    seen.add(row._id);
    return true;
  });
  return fresh.length ? [...existing, ...fresh] : existing;
}
