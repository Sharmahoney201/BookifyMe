import BookCard from './BookCard';
import BookSkeletons from './BookSkeletons';
import EmptyState from '../ui/EmptyState';

/**
 * Horizontal, swipeable row of books (with skeletons / empty state).
 * The parent (`BookSection`) owns the scroll ref and the prev/next controls.
 */
export default function BookRow({
  id,
  rowRef,
  books = [],
  loading = false,
  skeletonCount = 8,
  variant = 'standard',
  emptyMessage,
  emptyIcon = 'fa-book-open',
}) {
  const isEmpty = !loading && books.length === 0;

  return (
    <div id={id} ref={rowRef} className={`book-row${isEmpty ? ' is-empty' : ''}`}>
      {loading ? (
        <BookSkeletons count={skeletonCount} />
      ) : isEmpty ? (
        <EmptyState message={emptyMessage} icon={emptyIcon} />
      ) : (
        books.map((book, index) => (
          // Google Books can return the same volume twice, so pair the id with the position.
          <BookCard key={`${book.id}-${index}`} book={book} variant={variant} index={index} />
        ))
      )}
    </div>
  );
}
