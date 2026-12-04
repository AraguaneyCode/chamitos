/**
 * Normalises a Venezuelan phone number to wa.me form: "584141234567".
 * Accepts 0414-123 4567, 04141234567, +58 414 1234567, 414 1234567, …
 * Returns null when it isn't a plausible Venezuelan mobile/landline number.
 */
export function normalizeVePhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  let national: string;
  if (digits.length === 12 && digits.startsWith("58")) national = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) national = digits.slice(1);
  else if (digits.length === 10) national = digits;
  else return null;
  if (!/^[24]\d{9}$/.test(national)) return null;
  return `58${national}`;
}
