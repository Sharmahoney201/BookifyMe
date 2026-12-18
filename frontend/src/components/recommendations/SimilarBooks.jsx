import BookCover from '../books/BookCover';
import { formatAuthors } from '../../lib/books';
import { useSimilarBooks } from '../../hooks/useSimilarBooks';
import { useModal } from '../../context/ModalContext';

const SKELETON_COUNT = 5;

/**
 * "More like this" strip shown inside the preview modal.
 * Selecting a book swaps the modal to that book (and tracks it as a preview).
 */
export default function SimilarBooks({ bookId, limit = 8 }) {
  const { books, loading } = useSimilarBooks(bookId, { limit });
  const { openPreviewModal } = useModal();

  // Nothing to show (no match, recommender + fallback both empty): stay out of the way.
  if (!loading && books.length === 0) return null;

  return (
    <section className="similar-books" aria-label="More like this">
      <h3 className="similar-title">
        <i className="fas fa-wand-magic-sparkles" aria-hidden="true" /> More like this
      </h3>

      {loading ? (
        <div className="similar-row" aria-hidden="true">
          {Array.from({ length: SKELETON_COUNT }, (_, index) => (
            <div className="similar-card" key={index}>
              <span className="similar-cover sk" />
              <span className="sk sk-line" />
              <span className="sk sk-line short" />
            </div>
          ))}
        </div>
      ) : (
        <div className="similar-row">
          {books.map((book) => (
            <button
              key={book.id}
              type="button"
              className="similar-card"
              title={`Preview ${book.title}`}
              onClick={() => openPreviewModal(book)}
            >
              <span className="similar-cover">
                <BookCover book={book} alt={false} fallbackAuthor={formatAuthors(book.authors)} />
              </span>
              <span className="similar-name">{book.title}</span>
              <span className="similar-author">{formatAuthors(book.authors)}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
