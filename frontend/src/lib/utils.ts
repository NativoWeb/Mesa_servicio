export { cn } from "cn"

/**
 * Parse a date string safely, avoiding timezone offset for date-only strings.
 * "2024-06-15" parsed as `new Date("2024-06-15")` is UTC midnight, which in UTC-5
 * displays as the previous day. This function detects date-only strings and uses
 * the local-time constructor instead.
 */
export function parseLocalDate(dateStr: string): Date {
  if (!dateStr) return new Date(NaN);
  if (dateStr.includes('T') || dateStr.includes(' ')) return new Date(dateStr);
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}
