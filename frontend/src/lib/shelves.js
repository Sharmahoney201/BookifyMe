import { normalizeBook } from './books';

/** Local shelf keys used in app state. */
export const EMPTY_SHELVES = { reading: [], wantToRead: [], history: [] };

/** Backend shelf value -> local shelf key. */
export const API_TO_LOCAL_SHELF = {
  reading: 'reading',
  wantToRead: 'wantToRead',
  finished: 'history',
};

/** Display labels for shelf values (both local and backend keys). */
export const SHELF_LABELS = {
  reading: 'Currently reading',
  wantToRead: 'Want to read',
  finished: 'Reading history',
  history: 'Reading history',
};

// Maps any backend shelf name (READING, WANTTOREAD, want_to_read, FINISHED...) to a local key.
const SHELF_KEY_MAP = {
  READING: 'reading',
  CURRENTLYREADING: 'reading',
  WANTTOREAD: 'wantToRead',
  FINISHED: 'history',
  READ: 'history',
  HISTORY: 'history',
};

export function shelfKeyFor(type) {
  return SHELF_KEY_MAP[String(type || '').replace(/[^a-zA-Z]/g, '').toUpperCase()] || null;
}

/**
 * Converts a /bookshelf response into { reading, wantToRead, history }.
 * Accepts both grouped ({ reading: [...] }) and flat ([{ shelfType, book }]) payloads.
 */
export function parseShelves(payload) {
  const result = { reading: [], wantToRead: [], history: [] };
  const root = payload?.data ?? payload;
  const shelves = root?.bookshelves ?? root?.shelves ?? root;

  const add = (key, entry) => {
    const book = normalizeBook(entry);
    if (!key || !book) return;
    result[key].push({
      book,
      shelfType: entry?.shelfType || entry?.shelf_type || key,
    });
  };

  if (Array.isArray(shelves)) {
    shelves.forEach((entry) => add(shelfKeyFor(entry?.shelfType || entry?.shelf_type), entry));
  } else if (shelves && typeof shelves === 'object') {
    Object.entries(shelves).forEach(([name, list]) => {
      if (Array.isArray(list)) list.forEach((entry) => add(shelfKeyFor(name), entry));
    });
  }

  return result;
}

/** Removes a book from every shelf (returns a new shelves object). */
export function withoutBook(shelves, bookId) {
  const next = {};
  Object.keys(shelves).forEach((key) => {
    next[key] = shelves[key].filter((entry) => entry.book.id !== bookId);
  });
  return next;
}

/** Adds a book to the front of a shelf, removing it from any other shelf first. */
export function withBookOnShelf(shelves, localKey, book, shelfType) {
  const cleaned = withoutBook(shelves, book.id);
  const entry = { book, shelfType };
  return { ...cleaned, [localKey]: [entry, ...cleaned[localKey]] };
}
