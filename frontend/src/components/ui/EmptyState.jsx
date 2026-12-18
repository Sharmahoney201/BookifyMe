/** Friendly placeholder shown when a list/shelf has no books. */
export default function EmptyState({ message, icon = 'fa-book-open' }) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <i className={`fas ${icon}`} />
      </span>
      <p>{message}</p>
    </div>
  );
}
