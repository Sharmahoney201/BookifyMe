import { useEffect, useState } from 'react';
import { getHomeRecommendations } from '../api/recommendations';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';

const INITIAL_STATE = { loading: false, books: [], strategy: null };

/**
 * Personalized "Recommended for you" row for the home page.
 * Refetches when the user's shelves/genres change; fails quietly (the row is
 * simply hidden) so a recommender hiccup never breaks the home page.
 */
export function useHomeRecommendations(limit = 12) {
  const { isAuthenticated, token } = useAuth();
  const { libraryVersion } = useLibrary();
  const [state, setState] = useState(INITIAL_STATE);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      setState(INITIAL_STATE);
      return undefined;
    }

    const controller = new AbortController();
    let cancelled = false;
    setState((previous) => ({ ...previous, loading: true }));

    (async () => {
      try {
        const feed = await getHomeRecommendations(token, {
          limit,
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
  }, [isAuthenticated, token, limit, libraryVersion]);

  return state;
}
