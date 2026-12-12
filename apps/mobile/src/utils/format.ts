/** Paise -> "₹15,000". */
export function formatMoney(paise: number, currency = 'INR') {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = {}) {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
    ...opts,
  });
}

/** When something was uploaded, in the phone's time: "29 Nov 2026, 2:15 pm". */
export function formatDateTime(iso: string) {
  const d = new Date(iso);
  const date = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const time = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
  return `${date}, ${time.toLowerCase()}`;
}

/** Changed noticeably after it was first uploaded (more than a minute later). */
export const wasEdited = (createdAt: string, updatedAt?: string) =>
  !!updatedAt && new Date(updatedAt).getTime() - new Date(createdAt).getTime() > 60_000;

/** Local calendar date as YYYY-MM-DD. */
export function toIsoDate(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function shiftDate(iso: string, days: number) {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

export const firstName = (name?: string | null) => name?.split(' ')[0] ?? '';
