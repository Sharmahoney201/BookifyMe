import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Hero from '../components/home/Hero';
import BookSection from '../components/books/BookSection';
import { searchBooks } from '../api/books';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { useToast } from '../context/ToastContext';
import { useHomeRecommendations } from '../hooks/useHomeRecommendations';

const TRENDING_QUERY = 'bestselling fiction 2024';
const NEW_RELEASES_QUERY = 'new release books';

const EMPTY_MESSAGES = {
  currentlyReading:
    "Books you're reading will show up here. Tap + on any book and choose Currently reading.",
  trending: "Couldn't load trending books. Check your connection and refresh the page.",
  newReleases: "Couldn't load new releases. Check your connection and refresh the page.",
};

const RECOMMENDATION_SUBTITLES = {
  hybrid: 'Matched to the books on your shelves.',
  popular_fallback: 'Popular picks to get you started — add books to sharpen these.',
  cached: 'Your recent picks, ready when you are.',
  trending_fallback: 'Trending books while we reconnect.',
};

function recommendationSubtitle(strategy) {
  return RECOMMENDATION_SUBTITLES[strategy] || 'Books we think you will enjoy.';
}

export default function HomePage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { shelves } = useLibrary();
  const { showNotification } = useToast();
  const recommendations = useHomeRecommendations(12);

  const [trending, setTrending] = useState({ loading: true, books: [] });
  const [newReleases, setNewReleases] = useState({ loading: true, books: [] });

  // Load the two home-page book rows once.
  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    (async () => {
      try {
        const [trendingBooks, newReleaseBooks] = await Promise.all([
          searchBooks({ q: TRENDING_QUERY, limit: 12 }, { signal: controller.signal }),
          searchBooks(
            { q: NEW_RELEASES_QUERY, limit: 12, orderBy: 'newest' },
            { signal: controller.signal },
          ),
        ]);
        if (cancelled) return;
        setTrending({ loading: false, books: trendingBooks });
        setNewReleases({ loading: false, books: newReleaseBooks });
      } catch (error) {
        if (cancelled || error.name === 'AbortError') return;
        showNotification("Couldn't load books. Check your connection and try again.", 'error');
        setTrending({ loading: false, books: [] });
        setNewReleases({ loading: false, books: [] });
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [showNotification]);

  const handleSearch = (query) => {
    navigate(`/browse?q=${encodeURIComponent(query)}`);
  };

  const continueReading = shelves.reading.slice(0, 8).map((entry) => entry.book);

  return (
    <div id="home" className="tab-content active">
      <Hero onSearch={handleSearch} />

      {isAuthenticated && (
        <BookSection
          id="currently-reading-container"
          title="Continue reading"
          subtitle="Pick up where you left off."
          books={continueReading}
          variant="reading"
          showControls={false}
          emptyMessage={EMPTY_MESSAGES.currentlyReading}
        />
      )}

      {isAuthenticated && (recommendations.loading || recommendations.books.length > 0) && (
        <BookSection
          id="recommended-books-container"
          title="Recommended for you"
          subtitle={recommendationSubtitle(recommendations.strategy)}
          books={recommendations.books}
          loading={recommendations.loading}
          scrollLabel="recommended books"
          action={
            <Link to="/for-you" className="section-link">
              See all <i className="fas fa-arrow-right" aria-hidden="true" />
            </Link>
          }
        />
      )}

      <BookSection
        id="trending-books-container"
        title="Trending now"
        subtitle="Bestselling fiction readers keep recommending."
        books={trending.books}
        loading={trending.loading}
        emptyMessage={EMPTY_MESSAGES.trending}
        scrollLabel="trending books"
      />

      <BookSection
        id="new-releases-container"
        title="New releases"
        subtitle="Recently published books worth a look."
        books={newReleases.books}
        loading={newReleases.loading}
        emptyMessage={EMPTY_MESSAGES.newReleases}
        scrollLabel="new releases"
      />
    </div>
  );
}
