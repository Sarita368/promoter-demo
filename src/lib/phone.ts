/**
 * Tidy a phone number the way the database does (normalize_phone in the SQL).
 * Returns the cleaned number (+447...), null if empty, or "invalid".
 */
export function normalizePhone(raw: string): string | null | "invalid" {
  let p = raw.replace(/[ \-().]/g, "");
  if (!p) return null;
  if (p.startsWith("00")) p = "+" + p.slice(2);
  else if (/^0[0-9]{10}$/.test(p)) p = "+44" + p.slice(1); // UK number written 07...
  return /^\+[0-9]{9,15}$/.test(p) ? p : "invalid";
}
