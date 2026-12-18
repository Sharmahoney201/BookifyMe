import { useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { computeReadingStats } from '../lib/stats';
import { formatNumber } from '../lib/text';

const STAT_CARDS = [
  { key: 'booksRead', icon: 'fa-book', label: 'Books read' },
  { key: 'pagesRead', icon: 'fa-file-lines', label: 'Pages read' },
  { key: 'genresExplored', icon: 'fa-shapes', label: 'Genres explored' },
  { key: 'groupsJoined', icon: 'fa-users', label: 'Groups joined' },
];

/** Signed-in user's reading dashboard. */
export default function ProfilePage() {
  const { currentUser } = useAuth();
  const { shelves, joinedGroups } = useLibrary();

  const stats = useMemo(
    () => computeReadingStats(shelves, joinedGroups.size),
    [shelves, joinedGroups],
  );

  const name = currentUser?.name || 'Reader';

  return (
    <div id="profile" className="tab-content active">
      <div className="page-head">
        <h1 className="page-title">Your reading</h1>
        <p className="page-sub">A quick look at what you've read so far.</p>
      </div>

      <div className="profile-header">
        <div className="profile-avatar">{name.charAt(0).toUpperCase()}</div>
        <div className="profile-info">
          <h2>{name}</h2>
          <p>{currentUser?.email || ''}</p>
        </div>
      </div>

      <div className="dashboard-stats">
        {STAT_CARDS.map((card) => (
          <div className="stat-card" key={card.key}>
            <div className="stat-icon">
              <i className={`fas ${card.icon}`} />
            </div>
            <div className="stat-value">{formatNumber(stats[card.key])}</div>
            <div className="stat-label">{card.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
