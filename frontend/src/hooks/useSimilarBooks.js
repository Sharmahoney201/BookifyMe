import { useEffect, useState } from 'react';
import { getSimilarBooks } from '../api/recommendations';

/**
 * "More like this" for the book currently open in the preview modal.
 * Works for signed-out visitors too (the endpoint is public).
 */
export function useSimilarBooks(bookId, { limit = 8, exclude = [] } = {}) {
  const excludeKey = exclude.join(',');
  const [state, setState] = useState({ loading: Boolean(bookId), books: [], strategy: null });

  useEffect(() => {
    if (!bookId) {
      setState({ loading: false, books: [], strategy: null });
      return undefined;
    }

    const controller = new AbortController();
    let cancelled = false;
    setState({ loading: true, books: [], strategy: null });

    (async () => {
      try {
        const feed = await getSimilarBooks(bookId, {
          limit,
          exclude: excludeKey ? excludeKey.split(',') : [],
          signal: controller.signal,
        });
        if (cancelled) return;
        setState({ loading: false, books: feed.items, strategy: feed.strategy });
      } catch (error) {
        if (cancelled || error.name === 'AbortError') return;
        setState({ loading: false, books: [], strategy: null });
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [bookId, limit, excludeKey]);

  return state;
}
