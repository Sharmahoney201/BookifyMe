import BookCover from './BookCover';
import { formatAuthors } from '../../lib/books';
import { useAuth } from '../../context/AuthContext';
import { useLibrary } from '../../context/LibraryContext';
import { useModal } from '../../context/ModalContext';

/**
 * Book card used in rows, grids and shelves.
 *
 * @param {object} props
 * @param {object} props.book - Normalized book.
 * @param {'standard' | 'small' | 'reading'} [props.variant]
 *   - standard: default card with "+" and preview buttons
 *   - small: compact card with "+" and preview buttons
 *   - reading: "Currently reading" card with a "Mark as read" button
 * @param {number} [props.index] - Used for the staggered entrance animation.
 */
export default function BookCard({ book, variant = 'standard', index = 0 }) {
  const { isAuthenticated } = useAuth();
  const { markBookAsRead } = useLibrary();
  const { openAuthModal, openShelfModal, openPreviewModal } = useModal();

  const isReading = variant === 'reading';
  const isSmall = variant === 'small' || isReading;

  const className = [
    'book-card',
    isReading ? 'book-card--reading' : '',
    isSmall ? 'small-book-card' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const handleOpenShelf = (event) => {
    event.stopPropagation();
    if (!isAuthenticated) {
      openAuthModal('login');
      return;
    }
    openShelfModal(book);
  };

  const handlePreview = (event) => {
    event.stopPropagation();
    openPreviewModal(book);
  };

  const handleMarkAsRead = (event) => {
    event.stopPropagation();
    markBookAsRead(book);
  };

  return (
    <article className={className} style={{ '--i': Math.min(index, 12) }}>
      <div className="book-cover" onClick={() => openPreviewModal(book)}>
        <BookCover book={book} />
      </div>

      <div className="book-info">
        <div className="book-details">
          <h3 className="book-title" title={book.title}>
            {book.title}
          </h3>
          <p className="book-author">{formatAuthors(book.authors)}</p>
        </div>

        <div className="book-actions">
          {isReading ? (
            <button
              type="button"
              className="mark-as-read-btn"
              title="Mark as read"
              onClick={handleMarkAsRead}
            >
              <i className="fas fa-check" /> Mark as read
            </button>
          ) : (
            <button
              type="button"
              className="add-to-shelf-btn"
              title="Add to shelf"
              aria-label={`Add ${book.title} to a shelf`}
              onClick={handleOpenShelf}
            >
              <i className="fas fa-plus" />
            </button>
          )}

          {book.id && (
            <button
              type="button"
              className="read-now-btn"
              title="Preview"
              aria-label={`Preview ${book.title}`}
              onClick={handlePreview}
            >
              <i className="fas fa-book-open-reader" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
