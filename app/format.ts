export function formatRuntime(minutes: number | null): string {
  if (!minutes) return "Runtime unknown";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} hr` : `${hours} hr ${rest} min`;
}

export function formatScore(score: number | null | undefined): string {
  if (score === null || score === undefined) return "Not rated";
  return Number(score).toFixed(1);
}

export function formatYear(year: number | null): string {
  return year ? String(year) : "Year unknown";
}

export function shorten(text: string, limit = 170): string {
  if (text.length <= limit) return text;
  return `${text.slice(0, limit - 1).trimEnd()}…`;
}
