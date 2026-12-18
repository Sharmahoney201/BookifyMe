import { apiRequest } from './client';
import { normalizeBook } from '../lib/books';

// Values Google Books treats as the default, so we do not send them.
const DEFAULT_FILTER_VALUES = ['any', 'all', 'relevance'];

/**
 * Search books through the backend (which proxies the Google Books API).
 *
 * @param {object} params
 * @param {string} params.q
 * @param {number} [params.limit=40]
 * @param {string} [params.orderBy]
 * @param {string} [params.printType]
 * @param {string} [params.langRestrict]
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<Array>} Normalized books.
 */
export async function searchBooks(
  { q, limit = 40, orderBy, printType, langRestrict } = {},
  { signal } = {},
) {
  const searchParams = new URLSearchParams({ q: q ?? '', limit: String(limit) });

  Object.entries({ orderBy, printType, langRestrict }).forEach(([key, value]) => {
    if (value && !DEFAULT_FILTER_VALUES.includes(value)) {
      searchParams.set(key, value);
    }
  });

  const data = await apiRequest(`/books/search?${searchParams.toString()}`, { signal });
  const items = Array.isArray(data?.items) ? data.items : [];

  return items.map(normalizeBook).filter(Boolean);
}
