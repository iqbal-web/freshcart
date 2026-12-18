/**
 * Up to two initials for the Account avatar: from the name when there is one, else the first
 * letter of the email. Splits by code point, so a Bangla name keeps whole characters.
 */
export function initials(fullName: string | null, email: string): string {
  const words = (fullName ?? '').trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 0 ? words.slice(0, 2).map((w) => [...w][0]) : [[...email][0]];
  return letters.join('').toLocaleUpperCase();
}
