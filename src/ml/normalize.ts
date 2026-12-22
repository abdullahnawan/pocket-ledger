/** Normalize messy bank merchant strings to a clean lowercase label (parity with Python). */

const PROCESSOR_PREFIX = /^(?:sq\s*\*|sq\*|tst\s*\*|tst\*|paypal\s*\*|pp\s*\*)\s*/i;

const STORE_NUMBER = /#\s*[A-Za-z0-9]+\b/g;

const PROVINCES = [
  'on',
  'bc',
  'ab',
  'qc',
  'mb',
  'sk',
  'ns',
  'nb',
  'nl',
  'pe',
  'yt',
  'nt',
  'nu',
].join('|');

const CITIES = [
  'toronto',
  'vancouver',
  'calgary',
  'montreal',
  'ottawa',
  'mississauga',
  'edmonton',
  'winnipeg',
  'halifax',
  'victoria',
  'hamilton',
  'london',
  'brampton',
  'surrey',
  'burnaby',
].join('|');

const LOCATION_TAIL = new RegExp(`(?:\\s+(?:${CITIES}))?(?:\\s+(?:${PROVINCES}))?\\s*$`, 'i');

const DOMAIN_SUFFIX = /\.(?:ca|com|net|org|co\.uk)\b/gi;

const MULTI_SPACE = /\s+/g;

/** Return a lowercase cleaned merchant suitable for categorizer features. */
export function normalizeMerchant(raw: string): string {
  let text = raw.trim();
  if (!text) {
    return '';
  }

  text = text.toLowerCase();
  text = text.replace(PROCESSOR_PREFIX, '');
  text = text.replace(DOMAIN_SUFFIX, '');
  text = text.replace(STORE_NUMBER, ' ');
  text = text.replace(LOCATION_TAIL, '');
  // Second pass: province-only or city-only leftovers after # strip.
  text = text.replace(LOCATION_TAIL, '');
  text = text.replace(MULTI_SPACE, ' ').trim();
  return text;
}
