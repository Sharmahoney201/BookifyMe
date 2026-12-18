import { useEffect } from 'react';
import Modal, { ModalHeader } from './Modal';
import BookCover from '../books/BookCover';
import SimilarBooks from '../recommendations/SimilarBooks';
import { trackPreview } from '../../api/recommendations';
import {
  canEmbedPreview,
  getEmbedPreviewUrl,
  getGoogleBooksUrl,
} from '../../lib/books';
import { plainText } from '../../lib/text';
import { useAuth } from '../../context/AuthContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';

/** Book preview modal: details, Google Books embed (when allowed), shelf action and similar books. */
export default function PreviewModal({ book }) {
  const { isAuthenticated, token } = useAuth();
  const { closeModal, openAuthModal, openShelfModal } = useModal();
  const { showNotification } = useToast();

  // Start each book at the top (e.g. after jumping to a "More like this" pick).
  useEffect(() => {
    const content = document.querySelector('#preview-modal .modal-content');
    if (content) content.scrollTop = 0;
  }, [book?.id]);

  // Record the preview signal (fire-and-forget; signed-in users only).
  useEffect(() => {
    if (!isAuthenticated || !token || !book?.id) return;
    trackPreview(token, book.id);
  }, [book?.id, isAuthenticated, token]);

  const author = book.authors?.length ? book.authors.join(', ') : 'Unknown author';
  const googleUrl = getGoogleBooksUrl(book);
  const canEmbed = canEmbedPreview(book);

  const chips = [];
  if (book.publishedDate) chips.push(String(book.publishedDate).slice(0, 4));
  if (book.pageCount) chips.push(`${book.pageCount} pages`);
  if (book.categories?.[0]) chips.push(book.categories[0]);
  if (book.averageRating) chips.push(`★ ${book.averageRating}`);

  const description = book.description
    ? plainText(book.description)
    : 'No description is available for this book.';

  const handleAddToShelf = () => {
    closeModal();
    if (!isAuthenticated) {
      openAuthModal('login');
      showNotification('Sign in to save books to your shelves.', 'info');
      return;
    }
    openShelfModal(book);
  };

  return (
    <Modal
      id="preview-modal"
      labelledBy="preview-title"
      contentClassName="preview-content"
      onClose={closeModal}
    >
      <ModalHeader
        titleId="preview-title"
        title={book.title || 'Book preview'}
        subtitle={author}
        onClose={closeModal}
      />

      <div className="preview-body" id="preview-body">
        <div className="preview-top">
          <div className="preview-cover">
            <BookCover book={book} alt={false} fallbackAuthor={author} />
          </div>
          <div>
            {chips.length > 0 && (
              <div className="preview-meta">
                {chips.map((chip, index) => (
                  <span className="meta-chip" key={`${chip}-${index}`}>
                    {chip}
                  </span>
                ))}
              </div>
            )}
            <p className="preview-desc">{description}</p>
          </div>
        </div>

        {canEmbed ? (
          <iframe
            className="preview-frame"
            src={getEmbedPreviewUrl(book.id)}
            title={`Preview of ${book.title}`}
            loading="lazy"
            allowFullScreen
          />
        ) : (
          <p className="preview-note">
            <i className="fas fa-circle-info" /> A preview isn't available on this page for this
            book. You can still open it on Google Books.
          </p>
        )}

        <div className="preview-actions">
          {googleUrl && (
            <a
              className={`btn ${canEmbed ? 'btn-ghost' : 'btn-primary'}`}
              href={googleUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <i className="fas fa-arrow-up-right-from-square" /> Open in Google Books
            </a>
          )}

          <button
            type="button"
            className={`btn ${canEmbed || !googleUrl ? 'btn-primary' : 'btn-ghost'}`}
            id="preview-add-btn"
            onClick={handleAddToShelf}
          >
            <i className="fas fa-plus" /> Add to shelf
          </button>
        </div>

        <SimilarBooks key={book.id} bookId={book.id} limit={8} />
      </div>
    </Modal>
  );
}
