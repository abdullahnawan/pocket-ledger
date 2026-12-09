/**
 * Parse common Canadian bank date strings into YYYY-MM-DD.
 * Prefers MM/DD/YYYY when ambiguous (bank CSV convention).
 */
export function parseBankDate(raw: string): string | null {
  const value = raw.trim();
  if (!value) {
    return null;
  }

  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (iso) {
    return toIso(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  }

  const slash = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value);
  if (slash) {
    const a = Number(slash[1]);
    const b = Number(slash[2]);
    const year = Number(slash[3]);
    // MM/DD/YYYY — if first part > 12, treat as DD/MM/YYYY instead.
    if (a > 12) {
      return toIso(year, b, a);
    }
    return toIso(year, a, b);
  }

  return null;
}

function toIso(year: number, month: number, day: number): string | null {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return null;
  }
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}
