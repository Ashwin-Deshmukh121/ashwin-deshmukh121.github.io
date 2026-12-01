export const pct = (v: number | null): string => (v === null ? '—' : `${Math.round(v * 100)}%`);
export const per = (total: number, games: number): string => (games > 0 ? (total / games).toFixed(1) : '—');
export const shortDate = (iso: string): string =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
