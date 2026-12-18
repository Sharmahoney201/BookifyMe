import { useState } from 'react';
import { getCoverPalette, getCoverUrl } from '../../lib/covers';
import { formatAuthors } from '../../lib/books';

/** Designed gradient cover used when a book has no usable thumbnail. */
export function GeneratedCover({ title, author }) {
  const [startColor, endColor] = getCoverPalette(title);
  return (
    <div className="generated-cover" style={{ '--c1': startColor, '--c2': endColor }}>
      <span className="gc-title">{title}</span>
      <span className="gc-author">{author}</span>
    </div>
  );
}

/**
 * Renders a book's cover image, automatically falling back to the designed
 * cover when the thumbnail is missing, broken, or a tiny placeholder.
 */
export default function BookCover({ book, alt = true, fallbackAuthor }) {
  const url = getCoverUrl(book);
  // Remember which URL failed so a new URL (e.g. after re-fetch) gets a fresh attempt.
  const [failedUrl, setFailedUrl] = useState(null);

  if (!url || failedUrl === url) {
    return (
      <GeneratedCover
        title={book.title}
        author={fallbackAuthor ?? formatAuthors(book.authors)}
      />
    );
  }

  return (
    <img
      src={url}
      alt={alt ? `Cover of ${book.title}` : ''}
      loading="lazy"
      onError={() => setFailedUrl(url)}
      onLoad={(event) => {
        if (event.currentTarget.naturalWidth < 20) setFailedUrl(url);
      }}
    />
  );
}
