/**
 * Product Payment Configuration Constants
 *
 * These constants define how payment should be handled for products:
 *
 * - PARTIAL_PAYMENT: Product requires a specific partial payment amount upfront
 *   - Takes priority over payment gateway configuration
 *   - COD payment option will be hidden for products with this setting
 *
 * - FULL_PAYMENT: Product requires full payment upfront
 *   - Takes priority over payment gateway configuration
 *   - COD payment option will be hidden for products with this setting
 *
 * - NO_PAYMENT: Product uses default payment gateway configuration
 *   - Payment gateway settings (COD, bKash, SSLCommerz) determine payment flow
 *   - All payment options including COD remain available
 */
export const productPaymentType = {
  PARTIAL_PAYMENT: "partial-payment",
  FULL_PAYMENT: "full-payment",
  NO_PAYMENT: "no-payment",
} as const;
