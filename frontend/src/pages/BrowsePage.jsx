import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import BookCollection from '../components/books/BookCollection';
import EmptyState from '../components/ui/EmptyState';
import { searchBooks } from '../api/books';
import { useToast } from '../context/ToastContext';

const DEFAULT_FILTERS = {
  orderBy: 'relevance',
  printType: 'all',
  langRestrict: 'any',
};

const SUGGESTION_MIN_LENGTH = 3;
const SUGGESTION_DEBOUNCE_MS = 300;

const IDLE_MESSAGE = 'Type a title, author or subject above to see results.';
const EMPTY_MESSAGE =
  'No books match that search. Try a different title, author or a broader word.';

export default function BrowsePage() {
  // The searched query lives in the URL (?q=...) so searches can be linked/shared.
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const { showNotification } = useToast();

  const [inputValue, setInputValue] = useState(query);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [searchTick, setSearchTick] = useState(0);
  const [results, setResults] = useState({ status: query ? 'loading' : 'idle', books: [] });
  const [suggestions, setSuggestions] = useState([]);

  const searchBarRef = useRef(null);
  const suggestionRequestRef = useRef(0);

  // Keep the input in sync when the URL query changes (hero search, chips, categories).
  useEffect(() => {
    setInputValue(query);
  }, [query]);

  // Run the search whenever the query or filters change.
  useEffect(() => {
    if (!query) {
      setResults({ status: 'idle', books: [] });
      return undefined;
    }

    const controller = new AbortController();
    let cancelled = false;
    setResults({ status: 'loading', books: [] });

    (async () => {
      try {
        const books = await searchBooks(
          { q: query, limit: 40, ...filters },
          { signal: controller.signal },
        );
        if (!cancelled) setResults({ status: 'done', books });
      } catch (error) {
        if (cancelled || error.name === 'AbortError') return;
        showNotification("Couldn't load books. Check your connection and try again.", 'error');
        setResults({ status: 'done', books: [] });
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [query, filters, searchTick, showNotification]);

  // Live title suggestions (debounced) while the user types.
  useEffect(() => {
    const requestId = (suggestionRequestRef.current += 1);
    const trimmed = inputValue.trim();

    if (trimmed.length < SUGGESTION_MIN_LENGTH || trimmed === query) {
      setSuggestions([]);
      return undefined;
    }

    const timer = window.setTimeout(async () => {
      try {
        const books = await searchBooks({ q: trimmed, limit: 5 });
        if (requestId !== suggestionRequestRef.current) return;
        setSuggestions(books.map((book) => book.title).filter(Boolean));
      } catch {
        if (requestId === suggestionRequestRef.current) setSuggestions([]);
      }
    }, SUGGESTION_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [inputValue, query]);

  // Hide suggestions when clicking outside the search bar or pressing Escape.
  useEffect(() => {
    const handleMouseDown = (event) => {
      if (searchBarRef.current && !searchBarRef.current.contains(event.target)) {
        setSuggestions([]);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setSuggestions([]);
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const submitSearch = (rawQuery) => {
    const trimmed = rawQuery.trim();
    setSuggestions([]);

    if (!trimmed) {
      if (query) setSearchParams({});
      else setResults({ status: 'idle', books: [] });
      return;
    }

    if (trimmed === query) {
      setSearchTick((tick) => tick + 1); // re-run the same search
    } else {
      setSearchParams({ q: trimmed });
    }
  };

  const handleSearchSubmit = (event) => {
    event?.preventDefault();
    submitSearch(inputValue);
  };

  const handleSuggestionClick = (title) => {
    setInputValue(title);
    submitSearch(title);
  };

  const handleFilterChange = (name) => (event) => {
    setSuggestions([]);
    const { value } = event.target;
    setFilters((previous) => ({ ...previous, [name]: value }));
  };

  return (
    <div id="browse" className="tab-content active">
      <div className="page-head">
        <h1 className="page-title">Browse</h1>
        <p className="page-sub">
          Search by title, author or subject, then narrow the results with the filters.
        </p>
      </div>

      <div className="search-bar search-field" ref={searchBarRef}>
        <i className="fas fa-magnifying-glass search-icon" aria-hidden="true" />
        <input
          type="search"
          id="search-input"
          placeholder="Search for books, authors or subjects"
          autoComplete="off"
          aria-label="Search books"
          value={inputValue}
          onChange={(event) => setInputValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') handleSearchSubmit(event);
          }}
        />
        <button
          type="button"
          id="search-button"
          className="btn btn-primary"
          onClick={handleSearchSubmit}
        >
          Search
        </button>

        {suggestions.length > 0 && (
          <div className="search-suggestions" id="search-suggestions">
            {suggestions.map((title, index) => (
              <button
                key={`${title}-${index}`}
                type="button"
                className="suggestion-item"
                onClick={() => handleSuggestionClick(title)}
              >
                <i className="fas fa-magnifying-glass" />
                <span>{title}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="search-options">
        <div className="filter-group">
          <label htmlFor="sort-by">Sort by</label>
          <select id="sort-by" value={filters.orderBy} onChange={handleFilterChange('orderBy')}>
            <option value="relevance">Relevance</option>
            <option value="newest">Newest</option>
          </select>
        </div>
        <div className="filter-group">
          <label htmlFor="print-type">Print type</label>
          <select
            id="print-type"
            value={filters.printType}
            onChange={handleFilterChange('printType')}
          >
            <option value="all">All</option>
            <option value="books">Books</option>
            <option value="magazines">Magazines</option>
          </select>
        </div>
        <div className="filter-group">
          <label htmlFor="language">Language</label>
          <select
            id="language"
            value={filters.langRestrict}
            onChange={handleFilterChange('langRestrict')}
          >
            <option value="any">Any</option>
            <option value="en">English</option>
            <option value="fr">French</option>
            <option value="es">Spanish</option>
            <option value="de">German</option>
          </select>
        </div>
      </div>

      {results.status === 'idle' ? (
        <div className="books-container is-empty" id="search-results-container">
          <EmptyState message={IDLE_MESSAGE} icon="fa-magnifying-glass" />
        </div>
      ) : (
        <BookCollection
          loading={results.status === 'loading'}
          books={results.books}
          skeletonCount={12}
          emptyMessage={EMPTY_MESSAGE}
          emptyIcon="fa-magnifying-glass"
        />
      )}
    </div>
  );
}
