export interface IPhoneValidationResult {
  isValid: boolean;
  cleanPhone: string;
  formatted: string;
}

/**
 * Validates and formats Bangladesh mobile phone numbers
 * @param phone - The phone number to validate
 * @returns Validation result with isValid flag, cleaned phone, and formatted phone
 */
export const validatePhoneNumber = (phone: string): IPhoneValidationResult => {
  // Remove all non-digit characters
  const cleanPhone = phone.replace(/\D/g, "");

  // Check if it's a valid Bangladesh mobile number
  // Bangladesh mobile numbers start with 01 followed by 3,4,5,6,7,8,9
  const bangladeshMobilePattern = /^01[3-9]\d{8}$/;

  return {
    isValid: bangladeshMobilePattern.test(cleanPhone),
    cleanPhone: cleanPhone,
    formatted:
      cleanPhone.length >= 11
        ? `${cleanPhone.slice(0, 4)}-${cleanPhone.slice(
            4,
            7
          )}-${cleanPhone.slice(7, 10)}`
        : cleanPhone,
  };
};
