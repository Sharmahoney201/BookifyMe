import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import App from './App.jsx';

// Apply the saved theme before first paint to avoid a flash of the wrong colour.
(function applyInitialTheme() {
  let theme = 'light';
  try {
    theme =
      localStorage.getItem('theme') ||
      (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  } catch {
    /* storage unavailable */
  }
  document.documentElement.setAttribute('data-theme', theme);
})();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
