/**
 * Normalizes raw API book shapes into one consistent object used across the UI.
 *
 * Accepted inputs:
 *  - Google Books item:  { id, volumeInfo: {...}, accessInfo: {...} }
 *  - Backend shelf item: { book: { id, volumeInfo: {...} } }
 *  - Flattened shelf book: { google_books_id, title, authors, ... }
 */
export function normalizeBook(raw) {
  if (!raw) return null;

  const source = raw.book || raw;
  const info = source.volumeInfo || source;

  const id = source.id || source.googleBooksId || source.google_books_id;
  if (!id) return null;

  const authors = Array.isArray(info.authors)
    ? info.authors.filter(Boolean)
    : info.authors
      ? [String(info.authors)]
      : [];

  const categories = Array.isArray(info.categories)
    ? info.categories.filter(Boolean)
    : info.categories
      ? [String(info.categories)]
      : [];

  return {
    id: String(id),
    title: info.title || 'Untitled',
    authors,
    description: info.description || '',
    categories,
    averageRating: info.averageRating ?? null,
    pageCount: info.pageCount ?? info.page_count ?? null,
    thumbnail:
      info.thumbnail || info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || null,
    previewLink: info.previewLink || info.preview_link || null,
    infoLink: info.infoLink || null,
    publishedDate: info.publishedDate || null,
    accessInfo: source.accessInfo || info.accessInfo || {},
  };
}

/** Human-friendly author line used on cards and in previews. */
export function formatAuthors(authors, fallback = 'Unknown author') {
  if (!Array.isArray(authors) || authors.length === 0) return fallback;
  if (authors.length > 2) return `${authors.slice(0, 2).join(', ')} et al.`;
  return authors.join(', ');
}

/** Google Books page that shows the book (used by the preview modal). */
export function getGoogleBooksUrl(book) {
  return (
    book?.previewLink ||
    book?.infoLink ||
    (book?.id ? `https://books.google.com/books?id=${encodeURIComponent(book.id)}` : '')
  );
}

/** True when Google explicitly allows embedding a preview for this book. */
export function canEmbedPreview(book) {
  const access = book?.accessInfo || {};
  return (
    Boolean(book?.id) &&
    access.embeddable === true &&
    ['PARTIAL', 'ALL_PAGES'].includes(access.viewability)
  );
}

/** Embeddable Google Books viewer URL. */
export function getEmbedPreviewUrl(bookId) {
  return `https://books.google.com/books?id=${encodeURIComponent(bookId)}&lpg=PP1&pg=PP1&output=embed`;
}
