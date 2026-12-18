import { useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { MOBILE_NAV } from '../../data/navigation';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';

/** Slide-in navigation drawer for phones/tablets. */
export default function Sidebar({ open, onClose }) {
  const { isAuthenticated } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  useBodyScrollLock(open);

  // Escape closes the drawer (modals handle their own Escape).
  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const navItems = MOBILE_NAV.filter((item) => !item.requiresAuth || isAuthenticated);

  return (
    <>
      <aside id="sidebar" className={open ? 'open' : ''} aria-label="Menu">
        <div className="sidebar-header">
          <Link to="/" className="brand" onClick={onClose}>
            <img src="/images/logo.png" alt="" className="brand-logo" />
            <span>BookifyMe</span>
          </Link>
          <button
            type="button"
            className="icon-btn"
            id="sidebar-close"
            aria-label="Close menu"
            onClick={onClose}
          >
            <i className="fas fa-xmark" />
          </button>
        </div>

        <nav aria-label="Mobile">
          {navItems.map((item, index) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              style={{ '--i': index }}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              onClick={onClose}
            >
              <i className={`fas ${item.icon}`} /> {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button type="button" className="sidebar-theme" onClick={toggleTheme}>
            <i className={`fas ${isDark ? 'fa-sun' : 'fa-moon'}`} />
            <span className="theme-label">{isDark ? 'Light theme' : 'Dark theme'}</span>
          </button>
        </div>
      </aside>

      <div
        id="sidebar-overlay"
        className={open ? 'active' : ''}
        onClick={onClose}
        aria-hidden="true"
      />
    </>
  );
}
