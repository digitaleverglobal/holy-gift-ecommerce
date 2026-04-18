/**
 * Formats a phone number to Bangladesh format (+880XXXXXXXXXX)
 * @param phone - The phone number to format
 * @param fallback - Optional fallback number if formatting fails
 * @returns Formatted phone number in Bangladesh format
 */
export const formatBangladeshPhone = (
  phone: string,
  fallback: string = "+880170000000"
): string => {
  if (!phone) return fallback;

  // Remove all non-digit characters
  const cleaned = phone.replace(/\D/g, "");

  // If already starts with 880, ensure it has +
  if (cleaned.startsWith("880")) {
    return "+" + cleaned;
  }

  // If starts with 0, replace with +880
  if (cleaned.startsWith("0")) {
    return "+880" + cleaned.substring(1);
  }

  // If it's just the local number (10 digits), add +880
  if (cleaned.length === 10) {
    return "+880" + cleaned;
  }

  // If it's 11 digits starting with 1, add +880
  if (cleaned.length === 11 && cleaned.startsWith("1")) {
    return "+880" + cleaned;
  }

  // Return as is with + if it doesn't match any pattern
  return cleaned.startsWith("+") ? phone : "+" + cleaned;
};
