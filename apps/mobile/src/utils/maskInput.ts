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
/** "31/12/2026" -> "2026-12-31"; null when incomplete or not a real date. */
export function dmyToIso(dmy: string) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dmy);
  if (!m) return null;
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d)
    return null;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

/** "2026-12-31" (or a full ISO date-time) -> "31/12/2026". */
export function isoToDmy(iso?: string | null) {
  if (!iso) return '';
  const [y, mo, d] = iso.slice(0, 10).split('-');
  return `${d}/${mo}/${y}`;
}

/**
 * Clock time while typing: "4" -> "4", "40" -> "4:0", "400" -> "4:00", "430" -> "4:30",
 * "1030" -> "10:30", "0400" -> "04:00". A 2-digit hour only with 4 digits (or a leading 0),
 * so "400" never becomes "40:0".
 */
export function maskTime(next: string, _prev?: string) {
  const d = next.replace(/\D/g, '').slice(0, 4);
  if (d.length <= 1) return d;
  if (d.length === 2) return Number(d) <= 12 ? d : `${d[0]}:${d[1]}`;
  if (d.length === 3) return d[0] === '0' ? `${d.slice(0, 2)}:${d[2]}` : `${d[0]}:${d.slice(1)}`;
  return `${d.slice(0, 2)}:${d.slice(2)}`;
}
