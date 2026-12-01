const pad = (value: number, length = 2) => String(value).padStart(length, '0');

function dayOfYear(date: Date): number {
  const start = Date.UTC(date.getFullYear(), 0, 1);
  const current = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.floor((current - start) / 86_400_000) + 1;
}

/** The values produced by ACCEPT ... FROM DATE / DAY / TIME / DAY-OF-WEEK. */
export function acceptFromValues(date: Date): Record<string, string> {
  const yyyy = pad(date.getFullYear(), 4);
  const mm = pad(date.getMonth() + 1);
  const dd = pad(date.getDate());
  const ddd = pad(dayOfYear(date), 3);
  const hundredths = pad(Math.floor(date.getMilliseconds() / 10));
  return {
    date: `${yyyy.slice(2)}${mm}${dd}`,
    'date yyyymmdd': `${yyyy}${mm}${dd}`,
    day: `${yyyy.slice(2)}${ddd}`,
    'day yyyyddd': `${yyyy}${ddd}`,
    time: `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}${hundredths}`,
    'day-of-week': String(((date.getDay() + 6) % 7) + 1),
  };
}
