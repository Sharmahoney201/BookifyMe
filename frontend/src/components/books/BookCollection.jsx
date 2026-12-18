import BookCard from './BookCard';
import BookSkeletons from './BookSkeletons';
import EmptyState from '../ui/EmptyState';

/**
 * Responsive grid of books (used on My books and Browse).
 * Supports loading skeletons and an empty state.
 */
export default function BookCollection({
  books = [],
  variant = 'standard',
  loading = false,
  skeletonCount = 12,
  emptyMessage,
  emptyIcon = 'fa-book-open',
}) {
  if (loading) {
    return (
      <div className="books-container">
        <BookSkeletons count={skeletonCount} />
      </div>
    );
  }

  if (books.length === 0) {
    return (
      <div className="books-container is-empty">
        <EmptyState message={emptyMessage} icon={emptyIcon} />
      </div>
    );
  }

  return (
    <div className="books-container">
      {books.map((book, index) => (
        <BookCard key={`${book.id}-${index}`} book={book} variant={variant} index={index} />
      ))}
    </div>
  );
}
