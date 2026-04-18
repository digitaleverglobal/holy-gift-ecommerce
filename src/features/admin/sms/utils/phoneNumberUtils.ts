/**
 * Phone Number Utilities for SMS Service
 *
 * This file contains utilities for formatting and validating phone numbers,
 * specifically for Bangladesh phone number formats.
 */

/**
 * Format phone numbers for Bangladesh
 * Handles various input formats and converts them to international format
 */
export function formatPhoneNumber(phone: string): string {
  let cleanPhone = phone.replace(/\D/g, ""); // Remove non-digits

  // Handle Bangladesh numbers
  if (cleanPhone.startsWith("880")) {
    return cleanPhone; // Already in international format
  } else if (cleanPhone.startsWith("0")) {
    return "88" + cleanPhone; // Add country code
  } else if (cleanPhone.length === 11 && cleanPhone.startsWith("1")) {
    return "88" + cleanPhone; // Add country code for 11-digit numbers starting with 1
  } else if (cleanPhone.length === 10) {
    return "880" + cleanPhone; // Add full country code
  }

  return cleanPhone;
}

/**
 * Format multiple phone numbers
 */
export function formatPhoneNumbers(phoneNumbers: string[]): string[] {
  return phoneNumbers.map((num) => formatPhoneNumber(num));
}

/**
 * Join formatted phone numbers for API calls
 */
export function joinPhoneNumbers(phoneNumbers: string[]): string {
  const formattedNumbers = formatPhoneNumbers(phoneNumbers);
  return formattedNumbers.join(",");
}

/**
 * Validate Bangladesh phone number format
 */
export function isValidBangladeshPhone(phone: string): boolean {
  const cleanPhone = phone.replace(/\D/g, "");

  // Check various valid formats
  const validPatterns = [
    /^880[1-9]\d{8}$/, // 880 + 10 digits (international format)
    /^88[0][1-9]\d{8}$/, // 88 + 0 + 10 digits
    /^0[1-9]\d{8}$/, // 0 + 9 digits (local format)
    /^[1-9]\d{8}$/, // 9 digits (without leading 0)
    /^[1-9]\d{9}$/, // 10 digits
  ];

  return validPatterns.some((pattern) => pattern.test(cleanPhone));
}

/**
 * Get phone number display format for UI
 */
export function getDisplayFormat(phone: string): string {
  const formatted = formatPhoneNumber(phone);

  if (formatted.startsWith("880")) {
    return `+${formatted.slice(0, 3)} ${formatted.slice(
      3,
      5
    )} ${formatted.slice(5)}`;
  } else if (formatted.startsWith("88")) {
    return `+${formatted.slice(0, 2)} ${formatted.slice(
      2,
      4
    )} ${formatted.slice(4)}`;
  }

  return phone;
}

/**
 * Clean phone number for database storage
 */
export function cleanPhoneNumber(phone: string): string {
  return phone.replace(/\D/g, "");
}

/**
 * Get phone number statistics for validation
 */
export function getPhoneNumberStats(phoneNumbers: string[]): {
  total: number;
  valid: number;
  invalid: string[];
  formatted: string[];
} {
  const invalid: string[] = [];
  const formatted: string[] = [];

  phoneNumbers.forEach((phone) => {
    if (isValidBangladeshPhone(phone)) {
      formatted.push(formatPhoneNumber(phone));
    } else {
      invalid.push(phone);
    }
  });

  return {
    total: phoneNumbers.length,
    valid: formatted.length,
    invalid,
    formatted,
  };
}
