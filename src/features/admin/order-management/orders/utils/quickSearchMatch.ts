export function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Regex source that matches an invoice id *exactly*, with or without its
 * prefix: "1000123" matches "1000123", "HG-1000123" and "ORD-1000123", but
 * never "10001234" or "HG-91000123". The typed prefix is honoured too:
 * "HG-1000123" only matches "HG-1000123".
 */
export function exactInvoicePattern(query: string): string {
  return `^(?:.*-)?${escapeRegex(query.trim())}$`;
}
