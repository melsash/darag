// Phone number normalization utilities for Dara ID system
// Ensures consistent phone number format across the application

export interface PhoneNormalizationResult {
  normalized: string;
  isValid: boolean;
  countryCode: string;
  nationalNumber: string;
  formatted: string;
  masked: string;
}

// Kazakhstan phone number patterns
const KZ_PHONE_PATTERNS = [
  /^(\+7|7|8)?[-\s]?\(?(\d{3})\)?[-\s]?(\d{3})[-\s]?(\d{2})[-\s]?(\d{2})$/,
  /^(\+7|7|8)?[-\s]?(\d{3})[-\s]?(\d{3})[-\s]?(\d{2})[-\s]?(\d{2})$/,
];

// Common country codes for Kazakhstan
const COUNTRY_CODES = {
  KZ: '+7',
  RU: '+7',
  DEFAULT: '+7'
};

/**
 * Normalizes a phone number to E.164 format
 * @param phoneNumber - Raw phone number input
 * @param kzPreferred - Whether to prefer Kazakhstan format (+7)
 * @returns Normalized phone number in E.164 format
 */
export function normalizePhoneToE164(phoneNumber: string, kzPreferred: boolean = true): PhoneNormalizationResult {
  if (!phoneNumber || typeof phoneNumber !== 'string') {
    return {
      normalized: '',
      isValid: false,
      countryCode: '',
      nationalNumber: '',
      formatted: '',
      masked: ''
    };
  }

  // Remove all non-digit characters except +
  let cleaned = phoneNumber.replace(/[^\d+]/g, '');
  
  // Handle different input formats
  if (cleaned.startsWith('+')) {
    // Already has country code
    cleaned = cleaned.substring(1);
  } else if (cleaned.startsWith('8') && cleaned.length === 11) {
    // Russian/Kazakh format starting with 8
    cleaned = '7' + cleaned.substring(1);
  } else if (cleaned.startsWith('7') && cleaned.length === 11) {
    // Already has 7 prefix
    cleaned = cleaned;
  } else if (cleaned.length === 10) {
    // Missing country code, add 7 for Kazakhstan
    cleaned = '7' + cleaned;
  }

  // Validate length (should be 11 digits for +7)
  if (cleaned.length !== 11) {
    return {
      normalized: '',
      isValid: false,
      countryCode: '',
      nationalNumber: '',
      formatted: '',
      masked: ''
    };
  }

  // Extract country code and national number
  const countryCode = cleaned.substring(0, 1);
  const nationalNumber = cleaned.substring(1);

  // Validate Kazakhstan number format
  if (countryCode !== '7') {
    return {
      normalized: '',
      isValid: false,
      countryCode: '',
      nationalNumber: '',
      formatted: '',
      masked: ''
    };
  }

  // Validate Kazakhstan mobile number patterns
  const mobilePrefixes = ['700', '701', '702', '703', '704', '705', '706', '707', '708', '709', '747', '750', '751', '752', '753', '754', '755', '756', '757', '758', '759', '771', '775', '777', '778'];
  const prefix = nationalNumber.substring(0, 3);
  
  if (!mobilePrefixes.includes(prefix)) {
    return {
      normalized: '',
      isValid: false,
      countryCode: '',
      nationalNumber: '',
      formatted: '',
      masked: ''
    };
  }

  const normalized = `+${cleaned}`;
  const formatted = formatPhoneNumber(normalized);
  const masked = maskPhoneNumber(normalized);

  return {
    normalized,
    isValid: true,
    countryCode: `+${countryCode}`,
    nationalNumber,
    formatted,
    masked
  };
}

/**
 * Formats a normalized phone number for display
 * @param normalizedPhone - Phone number in E.164 format
 * @returns Formatted phone number for display
 */
export function formatPhoneNumber(normalizedPhone: string): string {
  if (!normalizedPhone || !normalizedPhone.startsWith('+')) {
    return normalizedPhone;
  }

  const digits = normalizedPhone.substring(1);
  
  if (digits.length === 11 && digits.startsWith('7')) {
    // Format as +7 (XXX) XXX-XX-XX
    const countryCode = digits.substring(0, 1);
    const areaCode = digits.substring(1, 4);
    const firstPart = digits.substring(4, 7);
    const secondPart = digits.substring(7, 9);
    const thirdPart = digits.substring(9, 11);
    
    return `+${countryCode} (${areaCode}) ${firstPart}-${secondPart}-${thirdPart}`;
  }
  
  return normalizedPhone;
}

/**
 * Masks a phone number for privacy (shows only last 2 digits)
 * @param normalizedPhone - Phone number in E.164 format
 * @returns Masked phone number for display
 */
export function maskPhoneNumber(normalizedPhone: string): string {
  if (!normalizedPhone || !normalizedPhone.startsWith('+')) {
    return '***';
  }

  const digits = normalizedPhone.substring(1);
  
  if (digits.length === 11 && digits.startsWith('7')) {
    // Mask as +7 *** ***-**-XX
    const countryCode = digits.substring(0, 1);
    const lastTwo = digits.substring(9, 11);
    
    return `+${countryCode} *** ***-**-${lastTwo}`;
  }
  
  return '***';
}

/**
 * Validates if a phone number is a valid Kazakhstan mobile number
 * @param phoneNumber - Phone number to validate
 * @returns True if valid Kazakhstan mobile number
 */
export function isValidKazakhstanMobile(phoneNumber: string): boolean {
  const result = normalizePhoneToE164(phoneNumber, true);
  return result.isValid;
}

/**
 * Extracts Dara ID from a normalized phone number
 * @param normalizedPhone - Phone number in E.164 format
 * @returns Dara ID (national number without country code)
 */
export function extractDaraId(normalizedPhone: string): string {
  if (!normalizedPhone || !normalizedPhone.startsWith('+')) {
    return '';
  }

  const digits = normalizedPhone.substring(1);
  
  if (digits.length === 11 && digits.startsWith('7')) {
    return digits.substring(1); // Remove country code
  }
  
  return digits;
}

/**
 * Creates a Dara ID from a phone number
 * @param phoneNumber - Raw phone number input
 * @returns Dara ID string
 */
export function createDaraId(phoneNumber: string): string {
  const result = normalizePhoneToE164(phoneNumber, true);
  return result.isValid ? result.nationalNumber : '';
}

/**
 * Validates Dara ID format
 * @param daraId - Dara ID to validate
 * @returns True if valid Dara ID format
 */
export function isValidDaraId(daraId: string): boolean {
  if (!daraId || typeof daraId !== 'string') {
    return false;
  }

  // Dara ID should be 10 digits (Kazakhstan mobile without country code)
  return /^\d{10}$/.test(daraId);
}

/**
 * Converts Dara ID back to E.164 format
 * @param daraId - Dara ID
 * @returns Phone number in E.164 format
 */
export function daraIdToE164(daraId: string): string {
  if (!isValidDaraId(daraId)) {
    return '';
  }

  return `+7${daraId}`;
}

/**
 * Converts Dara ID to formatted display string
 * @param daraId - Dara ID
 * @returns Formatted phone number for display
 */
export function daraIdToFormatted(daraId: string): string {
  const e164 = daraIdToE164(daraId);
  return e164 ? formatPhoneNumber(e164) : '';
}

/**
 * Converts Dara ID to masked display string
 * @param daraId - Dara ID
 * @returns Masked phone number for display
 */
export function daraIdToMasked(daraId: string): string {
  const e164 = daraIdToE164(daraId);
  return e164 ? maskPhoneNumber(e164) : '';
}


