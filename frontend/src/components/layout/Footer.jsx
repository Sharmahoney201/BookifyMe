import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { useScrollReveal } from '../../hooks/useScrollReveal';

const HELP_LINKS = ['FAQ', 'Contact us', 'Privacy policy'];

const CURRENT_YEAR = new Date().getFullYear();

/** Site footer with brand, link columns, back-to-top and scroll-reveal wordmark. */
export default function Footer() {
  const footerRef = useRef(null);
  const { isAuthenticated } = useAuth();
  const { openAuthModal } = useModal();
  const { showNotification } = useToast();

  useScrollReveal(footerRef);

  const year = CURRENT_YEAR;

  const handleComingSoon = (event) => {
    event.preventDefault();
    showNotification("This page isn't available yet.", 'info');
  };

  const handleSignIn = (event) => {
    event.preventDefault();
    openAuthModal('login');
  };

  const handleRegister = (event) => {
    event.preventDefault();
    openAuthModal('register');
  };

  const handleBackToTop = () => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  };

  return (
    <footer className="site-footer" ref={footerRef}>
      <div className="container">
        <div className="footer-top">
          <div className="footer-brand reveal" data-reveal>
            <Link to="/" className="brand">
              <img src="/images/logo.png" alt="" className="brand-logo" />
              <span>BookifyMe</span>
            </Link>
            <p>
              Discover books worth your time, keep your shelves in one place, and pick up right
              where you left off.
            </p>
          </div>

          <nav className="footer-col reveal" data-reveal style={{ '--d': '.08s' }} aria-label="Explore">
            <h3>Explore</h3>
            <Link to="/">Home</Link>
            <Link to="/browse">Browse</Link>
            <Link to="/categories">Categories</Link>
            <Link to="/community">Community</Link>
          </nav>

          <nav className="footer-col reveal" data-reveal style={{ '--d': '.16s' }} aria-label="Your library">
            <h3>Your library</h3>
            {isAuthenticated ? (
              <>
                <Link to="/my-books">My books</Link>
                <Link to="/profile">Profile</Link>
              </>
            ) : (
              <>
                <a href="#" onClick={handleSignIn}>
                  Sign in
                </a>
                <a href="#" onClick={handleRegister}>
                  Create an account
                </a>
              </>
            )}
          </nav>

          <nav className="footer-col reveal" data-reveal style={{ '--d': '.24s' }} aria-label="Help">
            <h3>Help</h3>
            {HELP_LINKS.map((label) => (
              <a key={label} href="#" onClick={handleComingSoon}>
                {label}
              </a>
            ))}
          </nav>
        </div>

        <div className="footer-bottom">
          <p>&copy; {year} BookifyMe. Book data from Google Books.</p>
          <div className="footer-bottom-links">
            <button
              type="button"
              className="back-to-top"
              id="back-to-top"
              aria-label="Back to top"
              onClick={handleBackToTop}
            >
              <i className="fas fa-arrow-up" />
            </button>
          </div>
        </div>
      </div>

      <div className="footer-wordmark" data-reveal aria-hidden="true">
        <span>BookifyMe</span>
      </div>
    </footer>
  );
}
