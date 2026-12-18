import { useNavigate } from 'react-router-dom';
import { CATEGORIES } from '../data/categories';

/** Genre grid. Selecting a card opens Browse pre-filled with that subject. */
export default function CategoriesPage() {
  const navigate = useNavigate();

  const handleSelect = (categoryName) => {
    navigate(`/browse?q=${encodeURIComponent(`subject:"${categoryName}"`)}`);
  };

  return (
    <div id="categories" className="tab-content active">
      <div className="page-head">
        <h1 className="page-title">Categories</h1>
        <p className="page-sub">Pick a genre to see books in it.</p>
      </div>

      <div className="categories-grid">
        {CATEGORIES.map((category) => (
          <button
            key={category.name}
            type="button"
            className="category-card"
            data-category={category.name}
            style={{ '--tint': category.tint }}
            onClick={() => handleSelect(category.name)}
          >
            <span className="category-icon">
              <i className={`fas ${category.icon}`} />
            </span>
            <span>
              <span className="category-name">{category.name}</span>
              <span className="category-desc">{category.description}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
