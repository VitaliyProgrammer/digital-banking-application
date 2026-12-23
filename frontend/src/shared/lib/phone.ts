/**
 * A Ukrainian mobile number the way operators store it, "380671234567", or null when it is not one.
 * People type it as "067 123 45 67" or "+38 (067) 123-45-67": both are the same number.
 */
export function normalizeUaPhone(text: string): string | null {
  const digits = text.replace(/[\s()+-]/g, '');
  if (/^0\d{9}$/.test(digits)) {
    return `38${digits}`;
  }
  return /^380\d{9}$/.test(digits) ? digits : null;
}

/** "+380 67 123 45 67"; anything that is not a phone number stays as typed. */
export function formatUaPhone(text: string): string {
  const phone = normalizeUaPhone(text);
  return phone ? phone.replace(/^(380)(\d{2})(\d{3})(\d{2})(\d{2})$/, '+$1 $2 $3 $4 $5') : text;
}
