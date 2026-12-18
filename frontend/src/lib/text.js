/** Safely converts HTML in a book description into plain text. */
export function plainText(html) {
  if (!html) return '';
  return new DOMParser().parseFromString(String(html), 'text/html').body.textContent || '';
}

/** Formats a number with locale separators (e.g. 12589 -> "12,589"). */
export function formatNumber(value) {
  return Number(value || 0).toLocaleString();
}
