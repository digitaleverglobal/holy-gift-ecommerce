/**
 * Search for the order filter dropdowns. The dropdown's built-in fuzzy match
 * accepted any option holding the typed characters in order, so searching the
 * SKU "HG-101" also listed "HG-1001" and "HG-10-1". Here:
 * - a search equal to an option's SKU lists only those exact SKUs
 * - otherwise an option must contain the search as one continuous piece of
 *   its label, SKU or attributes
 */
export function filterSelectOptions<
  T extends { label: string; sku?: string; attributes?: string[] },
>(options: T[], query: string): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return options;

  const exactSku = options.filter((o) => o.sku?.trim().toLowerCase() === q);
  if (exactSku.length) return exactSku;

  return options.filter((o) =>
    [o.label, o.sku ?? "", ...(o.attributes ?? [])].some((text) =>
      text.toLowerCase().includes(q),
    ),
  );
}
