import { useEffect, useMemo, useRef, useState } from 'react';
import { HERO_BOOKS, HERO_CENTER_INDEX } from '../../data/heroBooks';
import { searchBooks } from '../../api/books';
import { getCoverUrl } from '../../lib/covers';

const HERO_CACHE_KEY = 'heroCovers.v2';
const AUTO_ROTATE_MS = 3500;

function readHeroCache() {
  try {
    const cache = JSON.parse(localStorage.getItem(HERO_CACHE_KEY) || '{}');
    return cache && typeof cache === 'object' ? cache : {};
  } catch {
    return {};
  }
}

function writeHeroCache(cache) {
  try {
    localStorage.setItem(HERO_CACHE_KEY, JSON.stringify(cache));
  } catch {
    /* storage unavailable */
  }
}

/* ---------- Fallback cover art (shown until a real cover is loaded) ---------- */

function MysteryArt() {
  return (
    <svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="200" height="300" fill="#17324D" />
      <circle cx="142" cy="66" r="28" fill="#F4E9C9" />
      <circle cx="154" cy="58" r="25" fill="#17324D" />
      <g fill="#0E2236">
        <rect x="16" y="150" width="36" height="150" />
        <rect x="56" y="118" width="42" height="182" />
        <rect x="102" y="160" width="30" height="140" />
        <rect x="136" y="132" width="48" height="168" />
      </g>
      <g fill="#F5A524">
        <rect x="66" y="132" width="7" height="9" rx="1" />
        <rect x="82" y="148" width="7" height="9" rx="1" />
        <rect x="66" y="164" width="7" height="9" rx="1" />
        <rect x="148" y="148" width="7" height="9" rx="1" />
        <rect x="164" y="166" width="7" height="9" rx="1" />
        <rect x="26" y="168" width="7" height="9" rx="1" />
      </g>
      <text x="20" y="232" fontFamily="Fraunces, Georgia, serif" fontSize="27" fontWeight="600" fill="#F4E9C9">
        The Quiet
      </text>
      <text x="20" y="260" fontFamily="Fraunces, Georgia, serif" fontSize="27" fontWeight="600" fill="#F4E9C9">
        Hour
      </text>
      <text x="20" y="284" fontFamily="Manrope, sans-serif" fontSize="11" fontWeight="600" fill="#8FA6BF">
        Mara Quill
      </text>
    </svg>
  );
}

function FantasyArt() {
  return (
    <svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="fantasySky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6B4DFF" />
          <stop offset="1" stopColor="#2A168F" />
        </linearGradient>
      </defs>
      <rect width="200" height="300" fill="url(#fantasySky)" />
      <g fill="#FFFFFF" opacity=".75">
        <circle cx="28" cy="34" r="1.6" />
        <circle cx="62" cy="58" r="1.2" />
        <circle cx="160" cy="30" r="1.8" />
        <circle cx="176" cy="74" r="1.2" />
        <circle cx="40" cy="96" r="1.2" />
        <circle cx="120" cy="44" r="1.2" />
      </g>
      <circle cx="100" cy="108" r="46" fill="#F5A524" opacity=".18" />
      <circle cx="100" cy="108" r="34" fill="#F5A524" />
      <g fill="#FFD27A">
        <circle cx="38" cy="150" r="2.6" />
        <circle cx="60" cy="128" r="2" />
        <circle cx="142" cy="140" r="2.6" />
        <circle cx="162" cy="116" r="2" />
      </g>
      <path d="M0 196 L48 140 L82 172 L118 118 L200 196 V300 H0 Z" fill="#24127A" />
      <path d="M0 222 L58 178 L104 208 L148 176 L200 214 V300 H0 Z" fill="#170B55" />
      <text x="20" y="246" fontFamily="Fraunces, Georgia, serif" fontSize="22" fontWeight="600" fill="#FFFFFF">
        Where the
      </text>
      <text x="20" y="270" fontFamily="Fraunces, Georgia, serif" fontSize="22" fontWeight="600" fill="#FFFFFF">
        Lanterns Go
      </text>
      <text x="20" y="290" fontFamily="Manrope, sans-serif" fontSize="11" fontWeight="600" fill="#C9BFFF">
        Ines Calder
      </text>
    </svg>
  );
}

function RomanceArt() {
  return (
    <svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="200" height="300" fill="#F6C1B2" />
      <circle cx="84" cy="108" r="46" fill="#E8577A" />
      <circle cx="120" cy="108" r="46" fill="#F59B6B" opacity=".85" />
      <rect x="20" y="184" width="40" height="2" fill="#5A1630" />
      <text x="20" y="226" fontFamily="Fraunces, Georgia, serif" fontSize="27" fontWeight="600" fill="#5A1630">
        Letters
      </text>
      <text x="20" y="254" fontFamily="Fraunces, Georgia, serif" fontSize="27" fontWeight="600" fill="#5A1630">
        in June
      </text>
      <text x="20" y="282" fontFamily="Manrope, sans-serif" fontSize="11" fontWeight="600" fill="#8A3B52">
        Noor Hale
      </text>
    </svg>
  );
}

const HERO_ART = {
  mystery: MysteryArt,
  fantasy: FantasyArt,
  romance: RomanceArt,
};

/**
 * Rotating fan of three genre covers.
 * Desktop: click a cover to browse that genre.
 * Phone: auto-rotates, side covers can be tapped/swiped to the front; the front cover opens the genre.
 */
export default function HeroStack({ onBrowseSubject }) {
  const [center, setCenter] = useState(HERO_CENTER_INDEX);
  const [isPhone, setIsPhone] = useState(
    () => window.matchMedia('(max-width: 640px)').matches,
  );
  const [pageHidden, setPageHidden] = useState(() => document.hidden);
  const [coverUrls, setCoverUrls] = useState({});

  const touchStartXRef = useRef(null);
  const prefersReducedMotion = useMemo(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  // Phone breakpoint: leaving phone mode restores the desktop arrangement.
  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 640px)');
    const handleChange = (event) => {
      setIsPhone(event.matches);
      if (!event.matches) setCenter(HERO_CENTER_INDEX);
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  // Pause the auto-rotate timer while the tab is in the background.
  useEffect(() => {
    const handleVisibilityChange = () => setPageHidden(document.hidden);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Auto-rotate on phones.
  useEffect(() => {
    if (!isPhone || prefersReducedMotion || pageHidden) return undefined;

    const timer = window.setInterval(() => {
      setCenter((previous) => (previous + 1) % HERO_BOOKS.length);
    }, AUTO_ROTATE_MS);

    return () => window.clearInterval(timer);
  }, [isPhone, prefersReducedMotion, pageHidden, center]);

  // Fetch real covers (cached in localStorage, only shown once fully preloaded).
  useEffect(() => {
    let cancelled = false;
    const cache = readHeroCache();

    const showWhenLoaded = (query, url) => {
      if (!url) return;
      const preload = new Image();
      preload.onload = () => {
        if (!cancelled && preload.naturalWidth > 40) {
          setCoverUrls((previous) =>
            previous[query] === url ? previous : { ...previous, [query]: url },
          );
        }
      };
      preload.src = url;
    };

    (async () => {
      for (const item of HERO_BOOKS) {
        if (cancelled) return;

        if (cache[item.query]) {
          showWhenLoaded(item.query, cache[item.query]);
          continue;
        }

        try {
          const books = await searchBooks({ q: item.query, limit: 5 });
          if (cancelled) return;

          const match = books.find((book) => getCoverUrl(book));
          if (!match) continue;

          const url = getCoverUrl(match);
          cache[item.query] = url;
          writeHeroCache(cache);
          showWhenLoaded(item.query, url);
        } catch {
          /* designed cover stays */
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const positionFor = (index) => {
    const offset = (index - center + HERO_BOOKS.length) % HERO_BOOKS.length;
    if (offset === 0) return 'center';
    if (offset === 1) return 'right';
    return 'left';
  };

  const handleBookClick = (index, subject) => {
    if (isPhone && index !== center) {
      setCenter(index);
      return;
    }
    onBrowseSubject(subject);
  };

  const handleTouchStart = (event) => {
    touchStartXRef.current = event.touches[0].clientX;
  };

  const handleTouchEnd = (event) => {
    if (touchStartXRef.current === null) return;
    const dx = event.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(dx) > 40) {
      setCenter(
        (previous) =>
          (previous + (dx < 0 ? 1 : -1) + HERO_BOOKS.length) % HERO_BOOKS.length,
      );
    }
  };

  const hint = isPhone
    ? `Tap the front cover to browse ${HERO_BOOKS[center].subject.toLowerCase()}`
    : 'Pick a cover to browse that genre';

  return (
    <div className="hero-stack" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
      {HERO_BOOKS.map((book, index) => {
        const Art = HERO_ART[book.id];
        return (
          <button
            key={book.id}
            type="button"
            className="stack-book"
            data-pos={positionFor(index)}
            data-subject={book.subject}
            aria-label={`Browse ${book.subject.toLowerCase()} books`}
            onClick={() => handleBookClick(index, book.subject)}
          >
            <span className="stack-art">
              <Art />
              {coverUrls[book.query] && (
                <img className="stack-cover loaded" alt="" src={coverUrls[book.query]} />
              )}
            </span>
            <span className="stack-label">{book.label}</span>
          </button>
        );
      })}

      <div className="stack-dots" aria-hidden="true">
        {HERO_BOOKS.map((book, index) => (
          <span key={book.id} className={index === center ? 'active' : undefined} />
        ))}
      </div>
      <p className="stack-hint">{hint}</p>
    </div>
  );
}
