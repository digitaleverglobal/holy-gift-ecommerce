/**
 * SMS Service Utilities - Main Exports
 *
 * This file provides clean exports for all SMS-related functionality.
 * Import from this file to access all SMS utilities in a modular way.
 */

// Main SMS Service (maintains backward compatibility)
export { default as smsService } from "./smsService";
export {
  sendSMS,
  sendFollowupSMS,
  testSMS,
  checkSMSBalance,
  checkSMSDeliveryStatus,
} from "./smsService";

// Template Processing
export {
  TemplateProcessor,
  templateProcessor,
  processTemplate,
  validateTemplate,
  testTemplate,
} from "./templateProcessor";

// Types
export type {
  TemplateVariables,
  SendSMSParams,
  SMSResponse,
} from "../types/smsTemplate.types";

// Phone Number Utilities
export {
  formatPhoneNumber,
  formatPhoneNumbers,
  joinPhoneNumbers,
  isValidBangladeshPhone,
  getDisplayFormat,
  cleanPhoneNumber,
  getPhoneNumberStats,
} from "./phoneNumberUtils";

// SMS Providers
export {
  SMSProviderFactory,
  BulkSMSBDProvider,
  BulkSMSDhakaProvider,
  CustomAPIProvider,
} from "./smsProviders";
export type { ISMSProvider } from "./smsProviders";

// Handlebars Helpers
export {
  registerSMSHandlebarsHelpers,
  getAvailableTemplateVariables,
  getAvailableHelpers,
} from "./handlebarsHelpers";

/**
 * Quick Start Guide:
 *
 * Basic SMS Sending:
 * ```typescript
 * import { sendSMS } from './utils';
 *
 * const result = await sendSMS({
 *   templateKey: 'order_confirmation',
 *   phoneNumber: '+8801234567890',
 *   variables: {
 *     customer_name: 'John Doe',
 *     invoice_id: 'INV-001',
 *     reference_no: 'ORD-123',
 *     business_name: 'Your Business'
 *   }
 * });
 * ```
 *
 * Template Processing:
 * ```typescript
 * import { processTemplate } from './utils';
 *
 * const message = processTemplate(
 *   'Hello {{customer_name}}, your order {{reference_no}} is confirmed!',
 *   { customer_name: 'John', reference_no: 'ORD-123' }
 * );
 * ```
 *
 * Phone Number Formatting:
 * ```typescript
 * import { formatPhoneNumber, isValidBangladeshPhone } from './utils';
 *
 * const formatted = formatPhoneNumber('01712345678'); // Returns: 8801712345678
 * const isValid = isValidBangladeshPhone('01712345678'); // Returns: true
 * ```
 *
 * Available Template Variables:
 * - {customer_name} - Customer's full name
 * - {email} - Customer's email address
 * - {invoice_id} - Unique invoice identifier
 * - {reference_no} - Order reference number
 * - {invoice_due} - Outstanding amount due on invoice
 * - {invoice_paid} - Amount already paid on invoice
 * - {courier_invoice} - Courier service invoice number
 * - {courier_tracking} - Courier tracking link/URL
 * - {courier_name} - Name of courier service provider
 * - {order_items} - List of ordered products/items
 * - {support_number} - Company support phone number
 * - {business_name} - Your business/company name
 * - {date} - Current date
 * - {date_and_time} - Current date and time
 * - {current_date} - Current date (formatted)
 * - {current_time} - Current time (formatted)
 * - {year} - Current year
 * - {month} - Current month
 * - {day} - Current day
 */
