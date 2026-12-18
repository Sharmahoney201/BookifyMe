import { useCallback, useEffect, useRef, useState } from 'react';
import BookRow from './BookRow';

/**
 * Home-page section: heading + optional prev/next row controls + horizontal book row.
 */
export default function BookSection({
  id,
  title,
  subtitle,
  books = [],
  loading = false,
  skeletonCount = 8,
  variant = 'standard',
  emptyMessage,
  emptyIcon = 'fa-book-open',
  showControls = true,
  action = null,
  scrollLabel = title?.toLowerCase(),
}) {
  const rowRef = useRef(null);
  const [controls, setControls] = useState({ prevDisabled: true, nextDisabled: true });

  const updateControls = useCallback(() => {
    const row = rowRef.current;
    if (!row) return;
    const maxScroll = row.scrollWidth - row.clientWidth;
    setControls({
      prevDisabled: row.scrollLeft <= 4,
      nextDisabled: row.scrollLeft >= maxScroll - 4,
    });
  }, []);

  // Re-measure whenever the rendered content changes, and keep buttons in sync while scrolling.
  useEffect(() => {
    const row = rowRef.current;
    if (row) row.scrollLeft = 0;
    updateControls();

    if (!row) return undefined;
    row.addEventListener('scroll', updateControls, { passive: true });
    window.addEventListener('resize', updateControls);
    return () => {
      row.removeEventListener('scroll', updateControls);
      window.removeEventListener('resize', updateControls);
    };
  }, [books, loading, updateControls]);

  const scrollByPage = (direction) => {
    const row = rowRef.current;
    if (!row) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    row.scrollBy({
      left: direction * row.clientWidth * 0.85,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <section className="section">
      <div className="section-head">
        <div>
          <h2 className="section-title">{title}</h2>
          <p className="section-sub">{subtitle}</p>
        </div>

        {(showControls || action) && (
          <div className="section-head-actions">
            {action}
            {showControls && (
              <div className="row-controls">
                <button
                  type="button"
                  className="row-btn"
                  disabled={controls.prevDisabled}
                  onClick={() => scrollByPage(-1)}
                  aria-label={`Scroll ${scrollLabel} left`}
                >
                  <i className="fas fa-chevron-left" />
                </button>
                <button
                  type="button"
                  className="row-btn"
                  disabled={controls.nextDisabled}
                  onClick={() => scrollByPage(1)}
                  aria-label={`Scroll ${scrollLabel} right`}
                >
                  <i className="fas fa-chevron-right" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <BookRow
        id={id}
        rowRef={rowRef}
        books={books}
        loading={loading}
        skeletonCount={skeletonCount}
        variant={variant}
        emptyMessage={emptyMessage}
        emptyIcon={emptyIcon}
      />
    </section>
  );
}
