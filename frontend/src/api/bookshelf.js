import { apiRequest } from './client';

export function getBookshelf(token, { signal } = {}) {
  return apiRequest('/bookshelf', { token, signal });
}

/**
 * Add a book to a shelf, or move it if it is already on one.
 *
 * @param {string} token
 * @param {{ bookId: string, shelfType: 'reading' | 'wantToRead' | 'finished' }} payload
 */
export function addBookToShelf(token, { bookId, shelfType }) {
  return apiRequest('/bookshelf/add', {
    method: 'POST',
    token,
    body: { book_id: bookId, shelf_type: shelfType },
  });
}
