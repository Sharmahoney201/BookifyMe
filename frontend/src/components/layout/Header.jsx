import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { TOP_NAV } from '../../data/navigation';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useModal } from '../../context/ModalContext';

/** Fixed site header: brand, primary nav, theme toggle, auth actions. */
export default function Header({ onOpenSidebar, sidebarOpen }) {
  const { isAuthenticated, currentUser, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { openAuthModal } = useModal();
  const navigate = useNavigate();

  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 8);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navItems = TOP_NAV.filter((item) => !item.requiresAuth || isAuthenticated);
  const displayName = currentUser?.name || 'Reader';

  return (
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}`} id="site-header">
      <div className="container header-content">
        <div className="header-left">
          <button
            type="button"
            className="icon-btn"
            id="menu-toggle"
            aria-label="Open menu"
            aria-controls="sidebar"
            aria-expanded={sidebarOpen}
            onClick={onOpenSidebar}
          >
            <i className="fas fa-bars" />
          </button>
          <Link to="/" className="brand">
            <img src="/images/logo.png" alt="" className="brand-logo" />
            <span>BookifyMe</span>
          </Link>
        </div>

        <nav className="top-nav" aria-label="Main">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="header-right">
          <button
            type="button"
            className="icon-btn theme-toggle"
            id="theme-toggle"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            <i className={`fas ${isDark ? 'fa-sun' : 'fa-moon'}`} />
          </button>

          <div className="user-actions">
            {isAuthenticated ? (
              <div id="user-profile" className="user-profile">
                <Link
                  to="/profile"
                  id="profile-name-link"
                  className="profile-chip"
                  title="Your profile"
                >
                  <span className="chip-avatar">{displayName.charAt(0).toUpperCase()}</span>
                  <span className="chip-name">{displayName}</span>
                </Link>
                <button
                  type="button"
                  id="logout-btn"
                  className="logout-btn"
                  title="Sign out"
                  aria-label="Sign out"
                  onClick={handleLogout}
                >
                  <i className="fas fa-arrow-right-from-bracket" />
                  <span className="btn-label">Sign out</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                id="auth-btn"
                className="btn btn-primary btn-sm"
                onClick={() => openAuthModal('login')}
              >
                Sign in
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
