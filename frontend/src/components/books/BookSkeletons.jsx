/** Placeholder cards shown while books are loading. */
export default function BookSkeletons({ count = 8 }) {
  return Array.from({ length: count }, (_, index) => (
    <div className="skeleton-card" aria-hidden="true" key={index}>
      <div className="sk sk-cover" />
      <div className="sk sk-line" />
      <div className="sk sk-line short" />
    </div>
  ));
}
