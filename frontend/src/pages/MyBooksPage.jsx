import BookCollection from '../components/books/BookCollection';
import { useLibrary } from '../context/LibraryContext';

const SHELF_CONFIG = [
  {
    key: 'reading',
    title: 'Currently reading',
    icon: 'fa-book-open',
    variant: 'reading',
    emptyMessage: 'Nothing here yet. Tap + on any book and choose Currently reading.',
  },
  {
    key: 'wantToRead',
    title: 'Want to read',
    icon: 'fa-bookmark',
    variant: 'small',
    emptyMessage: 'Save books for later. Tap + on any book and choose Want to read.',
  },
  {
    key: 'history',
    title: 'Reading history',
    icon: 'fa-check',
    variant: 'small',
    emptyMessage: 'Books you finish collect here. Mark a book as read to add it.',
  },
];

function ShelfSection({ title, icon, count, books, variant, emptyMessage }) {
  return (
    <div className="shelf-section">
      <div className="shelf-head">
        <h2 className="shelf-title">
          <span className="shelf-icon">
            <i className={`fas ${icon}`} />
          </span>
          {title}
        </h2>
        <span className="shelf-count">{count}</span>
      </div>

      <BookCollection books={books} variant={variant} emptyMessage={emptyMessage} />
    </div>
  );
}

/** Signed-in user's three shelves: currently reading, want to read, reading history. */
export default function MyBooksPage() {
  const { shelves } = useLibrary();

  return (
    <div id="my-books" className="tab-content active">
      <div className="page-head">
        <h1 className="page-title">My books</h1>
        <p className="page-sub">
          Everything you're reading, saving for later, and have finished.
        </p>
      </div>

      <div className="shelves">
        {SHELF_CONFIG.map((shelf) => {
          const books = shelves[shelf.key].map((entry) => entry.book);
          return (
            <ShelfSection
              key={shelf.key}
              title={shelf.title}
              icon={shelf.icon}
              count={books.length}
              books={books}
              variant={shelf.variant}
              emptyMessage={shelf.emptyMessage}
            />
          );
        })}
      </div>
    </div>
  );
}
