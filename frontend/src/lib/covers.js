/** Cover-image helpers. All covers are rendered through <BookCover />. */

const COVER_PALETTES = [
  ['#5B3DF5', '#2A168F'],
  ['#17324D', '#0E2236'],
  ['#E8577A', '#9E2A4B'],
  ['#16766C', '#0D4A44'],
  ['#D4731C', '#8A4310'],
  ['#3B4A6B', '#1F2A40'],
];

/**
 * Cleans a Google Books cover URL (https, real cover zoom, no page-curl overlay).
 * Returns null when the book has no thumbnail.
 */
export function getCoverUrl(book) {
  let url = book?.thumbnail || book?.imageLinks?.thumbnail || book?.imageLinks?.smallThumbnail;
  if (!url) return null;

  url = url.replace(/^http:\/\//, 'https://');
  url = url.replace('&edge=curl', '');
  if (url.includes('zoom=')) url = url.replace(/zoom=\d/, 'zoom=1');
  return url;
}

/** Picks a deterministic gradient palette for the designed fallback cover. */
export function getCoverPalette(title) {
  let hash = 0;
  for (const ch of String(title ?? '')) {
    hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  }
  return COVER_PALETTES[hash % COVER_PALETTES.length];
}
