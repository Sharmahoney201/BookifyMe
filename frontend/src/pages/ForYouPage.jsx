import { useCallback, useEffect, useState } from 'react';
import BookCollection from '../components/books/BookCollection';
import GenrePickerModal from '../components/recommendations/GenrePickerModal';
import { getFavoriteGenres, getForYouRecommendations } from '../api/recommendations';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';

const FEED_LIMIT = 24;

const STRATEGY_SUBTITLES = {
  hybrid: 'Picked from the books on your shelves and readers with similar taste.',
  popular_fallback:
    'Popular with readers right now. Add a few books to your shelves for sharper picks.',
  cached: 'Showing your last set of picks while the recommender catches up.',
  trending_fallback: 'Trending books while we reconnect to the recommender.',
};

const EMPTY_MESSAGE =
  "We couldn't put picks together yet. Add a book or two to your shelves, or tune your genres.";

/** Full personalized recommendations page (signed-in users). */
export default function ForYouPage() {
  const { token } = useAuth();
  const { libraryVersion } = useLibrary();

  const [feed, setFeed] = useState({ loading: true, items: [], strategy: null, error: false });
  const [genres, setGenres] = useState([]);
  const [editingGenres, setEditingGenres] = useState(false);
  const [retryTick, setRetryTick] = useState(0);

  const retry = useCallback(() => setRetryTick((value) => value + 1), []);

  useEffect(() => {
    if (!token) return undefined;

    const controller = new AbortController();
    let cancelled = false;
    setFeed((previous) => ({ ...previous, loading: true, error: false }));

    (async () => {
      try {
        const [recommendations, preferences] = await Promise.all([
          getForYouRecommendations(token, { limit: FEED_LIMIT, signal: controller.signal }),
          // Genres only power the "Tune" button; ignore failures here.
          getFavoriteGenres(token, { signal: controller.signal }).catch(() => null),
        ]);
        if (cancelled) return;

        setFeed({
          loading: false,
          items: recommendations.items,
          strategy: recommendations.strategy,
          error: false,
        });
        if (preferences?.genres) setGenres(preferences.genres);
      } catch (error) {
        if (cancelled || error.name === 'AbortError') return;
        setFeed({ loading: false, items: [], strategy: null, error: true });
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [token, libraryVersion, retryTick]);

  const subtitle = feed.error
    ? "We couldn't reach the recommendation service. Please try again in a moment."
    : feed.loading
      ? 'Finding books that match your shelves and taste…'
      : STRATEGY_SUBTITLES[feed.strategy] || 'Books we think you will enjoy.';

  return (
    <div id="for-you" className="tab-content active">
      <div className="page-head foryou-head">
        <div>
          <h1 className="page-title">For you</h1>
          <p className="page-sub">{subtitle}</p>
        </div>

        <button
          type="button"
          className="btn btn-ghost btn-sm foryou-tune-btn"
          onClick={() => setEditingGenres(true)}
        >
          <i className="fas fa-sliders" /> Tune your genres
        </button>
      </div>

      <BookCollection
        books={feed.items}
        loading={feed.loading}
        skeletonCount={12}
        emptyMessage={feed.error ? 'Something went wrong while loading your picks.' : EMPTY_MESSAGE}
        emptyIcon="fa-wand-magic-sparkles"
      />

      {feed.error && !feed.loading && (
        <div className="foryou-retry">
          <button type="button" className="btn btn-primary btn-sm" onClick={retry}>
            <i className="fas fa-rotate-right" /> Try again
          </button>
        </div>
      )}

      {editingGenres && (
        <GenrePickerModal
          mode="edit"
          initialGenres={genres}
          onClose={() => setEditingGenres(false)}
        />
      )}
    </div>
  );
}
