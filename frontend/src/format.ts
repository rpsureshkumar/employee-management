// Dates come from the API as 2024-03-12; people read "12 Mar 2024".
export function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  if (!year || !month || !day) return iso;
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

// "today", "2 days ago", "3 weeks ago": how long ago a date was, for lists of recent records.
export function relativeDate(iso: string, now: Date = new Date()): string {
  const [year, month, day] = iso.split('-').map(Number);
  if (!year || !month || !day) return iso;
  const days = Math.round(
    (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(year, month - 1, day)) / 86_400_000,
  );
  const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  if (days < 7) return formatter.format(-days, 'day');
  if (days < 60) return formatter.format(-Math.round(days / 7), 'week');
  if (days < 365) return formatter.format(-Math.round(days / 30), 'month');
  return formatter.format(-Math.round(days / 365), 'year');
}

export function formatNumber(value: number): string {
  return value.toLocaleString('en-US');
}

export function initials(first: string, last: string): string {
  return `${first[0] ?? ''}${last[0] ?? ''}`.toUpperCase();
}
