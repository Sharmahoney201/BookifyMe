import { useRef, useState } from 'react';
import HeroStack from './HeroStack';

const QUICK_SUBJECTS = [
  { subject: 'Fantasy', label: 'Fantasy' },
  { subject: 'Mystery', label: 'Mystery' },
  { subject: 'Science Fiction', label: 'Science fiction' },
  { subject: 'Romance', label: 'Romance' },
  { subject: 'Biography', label: 'Biography' },
];

/** Home hero: headline, search field, popular genre chips and the cover fan. */
export default function Hero({ onSearch }) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      inputRef.current?.focus();
      return;
    }
    onSearch(trimmed);
  };

  return (
    <section className="hero">
      <div className="hero-bg" aria-hidden="true">
        <span className="blob blob-1" />
        <span className="blob blob-2" />
        <span className="hero-dots" />
      </div>

      <div className="hero-copy">
        <h1 className="hero-title">Find the book you won't put down.</h1>
        <p className="hero-sub">
          Search millions of titles, keep your shelves in one place, and pick up right where you
          left off.
        </p>

        <form
          className="search-field hero-search"
          id="hero-search-form"
          role="search"
          onSubmit={handleSubmit}
        >
          <i className="fas fa-magnifying-glass search-icon" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            id="hero-search-input"
            placeholder="Search by title, author or subject"
            autoComplete="off"
            aria-label="Search books"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            Search
          </button>
        </form>

        <div className="hero-chips">
          <span className="chips-label">Popular:</span>
          {QUICK_SUBJECTS.map(({ subject, label }) => (
            <button
              key={subject}
              type="button"
              className="chip"
              data-subject={subject}
              onClick={() => onSearch(`subject:"${subject}"`)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <HeroStack onBrowseSubject={(subject) => onSearch(`subject:"${subject}"`)} />
    </section>
  );
}
