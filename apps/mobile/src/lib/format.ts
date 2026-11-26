const sv = 'en-GB';

export function greeting(d = new Date()): string {
  const h = d.getHours();
  if (h < 5) return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export function dayMonth(iso: string) {
  const d = new Date(iso);
  return {
    day: d.toLocaleDateString(sv, { day: '2-digit' }),
    month: d.toLocaleDateString(sv, { month: 'short' }).toUpperCase(),
    weekday: d.toLocaleDateString(sv, { weekday: 'long' }),
    time: d.toLocaleTimeString(sv, { hour: '2-digit', minute: '2-digit' }),
  };
}

/** Parses 'YYYY-MM-DD' as a local calendar date (not UTC midnight). */
function localDate(s: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(s);
}

export function relativeDay(isoDate: string): string {
  const d = localDate(isoDate);
  const today = new Date();
  const diff = Math.round((new Date(today.toDateString()).getTime() - new Date(d.toDateString()).getTime()) / 86_400_000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff > 1 && diff < 7) return `${diff} days ago`;
  return d.toLocaleDateString(sv, { day: 'numeric', month: 'short' });
}

export function daysUntil(iso: string): string {
  const diff = Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);
  if (diff <= 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  return `In ${diff} days`;
}
