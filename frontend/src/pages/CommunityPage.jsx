import { COMMUNITY_STATS, READING_GROUPS } from '../data/groups';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { useModal } from '../context/ModalContext';
import { formatNumber } from '../lib/text';

/** Community page: headline stats and reading groups (join requires an account). */
export default function CommunityPage() {
  const { isAuthenticated } = useAuth();
  const { joinedGroups, toggleGroup } = useLibrary();
  const { openAuthModal } = useModal();

  const handleToggleGroup = (groupId) => {
    if (!isAuthenticated) {
      openAuthModal('login');
      return;
    }
    toggleGroup(groupId);
  };

  return (
    <div id="community" className="tab-content active">
      <div className="page-head">
        <h1 className="page-title">Community</h1>
        <p className="page-sub">Join reading groups and see what other readers are into.</p>
      </div>

      <div className="community-stats">
        {COMMUNITY_STATS.map((stat) => (
          <div className="stat" key={stat.label}>
            <div className="stat-value">{stat.value}</div>
            <div className="stat-label">{stat.label}</div>
          </div>
        ))}
      </div>

      <section className="section">
        <div className="section-head">
          <div>
            <h2 className="section-title">Popular reading groups</h2>
            <p className="section-sub">Join a group to add it to your profile.</p>
          </div>
        </div>

        <div className="groups-container">
          {READING_GROUPS.map((group) => {
            const isJoined = joinedGroups.has(group.id);
            return (
              <div className="group-card" key={group.id}>
                <div className="group-icon">
                  <i className={`fas ${group.icon}`} />
                </div>
                <div className="group-info">
                  <h3>{group.name}</h3>
                  <p>{formatNumber(group.memberCount)} members</p>
                </div>
                <button
                  type="button"
                  className={`btn btn-sm ${isJoined ? 'btn-ghost' : 'btn-primary'} join-group-btn`}
                  data-group-id={group.id}
                  onClick={() => handleToggleGroup(group.id)}
                >
                  {isJoined ? 'Joined' : 'Join'}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
