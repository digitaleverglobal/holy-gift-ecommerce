/**
 * The forms one Bangladeshi mobile number is stored in across the customer
 * collection: "+8801XXXXXXXXX" (order API), "8801XXXXXXXXX" and "01XXXXXXXXX"
 * (imports, store sync, older data). Look customers up by all of them, or the
 * same person gets a second customer record.
 *
 * @param local the 11-digit local number, e.g. "01510213813"
 */
export function bdPhoneVariants(local: string): string[] {
  return [`+88${local}`, `88${local}`, local];
}
