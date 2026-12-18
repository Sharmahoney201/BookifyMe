/** Links in the desktop top navigation. */
export const TOP_NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/for-you', label: 'For you', requiresAuth: true },
  { to: '/browse', label: 'Browse' },
  { to: '/categories', label: 'Categories' },
  { to: '/my-books', label: 'My books', requiresAuth: true },
  { to: '/community', label: 'Community' },
];

/** Links in the mobile drawer (with icons). */
export const MOBILE_NAV = [
  { to: '/', label: 'Home', icon: 'fa-house', end: true },
  { to: '/for-you', label: 'For you', icon: 'fa-wand-magic-sparkles', requiresAuth: true },
  { to: '/browse', label: 'Browse', icon: 'fa-magnifying-glass' },
  { to: '/categories', label: 'Categories', icon: 'fa-shapes' },
  { to: '/my-books', label: 'My books', icon: 'fa-book-bookmark', requiresAuth: true },
  { to: '/community', label: 'Community', icon: 'fa-users' },
  { to: '/profile', label: 'Profile', icon: 'fa-circle-user', requiresAuth: true },
];
