/**
 * Format phone number to Bangladeshi format
 * @param phone - Phone number (e.g., "01701741656" or 1701741656)
 * @returns Formatted phone number (+8801701741656)
 */
export const formatPhoneBangladeshi = (phone: string | number): string => {
  if (!phone) return "";

  const phoneStr = String(phone);

  // If already formatted, return as is
  if (phoneStr.startsWith("+88")) {
    return phoneStr;
  }

  // If starts with 0, replace with +880
  if (phoneStr.startsWith("0") && phoneStr.length === 11) {
    return `+88${phoneStr}`;
  }

  // If doesn't start with 0, assume missing and add +880
  if (phoneStr.length === 10) {
    return `+880${phoneStr}`;
  }

  // If length is 11 and doesn't start with 0, add +88
  if (phoneStr.length === 11 && !phoneStr.startsWith("0")) {
    return `+88${phoneStr}`;
  }

  // Return as is with +88 prefix if unsure
  return `+88${phoneStr}`;
};

/**
 * Clean phone number for display (remove +88 prefix)
 * @param phone - Formatted phone number (+8801701741656)
 * @returns Clean phone number (01701741656)
 */
export const cleanPhone = (phone: string): string => {
  if (!phone) return "";

  if (phone.startsWith("+88")) {
    return phone.replace("+88", "");
  }

  return phone;
};

/**
 * Validate Bangladeshi phone number format
 * @param phone - Phone number to validate
 * @returns true if valid
 */
export const isValidBangladeshiPhone = (phone: string): boolean => {
  if (!phone) return false;

  const cleanedPhone = cleanPhone(phone);
  return /^0\d{10}$/.test(cleanedPhone);
};
