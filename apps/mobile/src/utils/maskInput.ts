/**
 * Formats digits into groups while typing, e.g. DD/MM/YYYY, MM/YYYY or HH:MM.
 * The separator appears as soon as a group is complete ("12" -> "12/"), and is
 * not re-added while the user is deleting, so backspace never gets stuck.
 */
export function maskDigits(next: string, prev: string, groups: number[], sep: string) {
  const max = groups.reduce((a, b) => a + b, 0);
  const digits = next.replace(/\D/g, '').slice(0, max);
  const deleting = next.length < prev.length;

  let out = '';
  let i = 0;
  for (let g = 0; g < groups.length; g++) {
    const part = digits.slice(i, i + groups[g]!);
    if (!part) break;
    out += part;
    i += groups[g]!;
    const groupDone = part.length === groups[g];
    const isLast = g === groups.length - 1;
    const moreDigits = digits.length > i;
    if (groupDone && !isLast && (moreDigits || !deleting)) out += sep;
  }
  return out;
}

export const maskDate = (next: string, prev: string) => maskDigits(next, prev, [2, 2, 4], '/');
export const maskMonthYear = (next: string, prev: string) => maskDigits(next, prev, [2, 4], '/');
export const maskTime = (next: string, prev: string) => maskDigits(next, prev, [2, 2], ':');
