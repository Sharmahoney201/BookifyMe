import { apiRequest } from './client';
import { normalizeBook } from '../lib/books';

/**
 * Converts a recommendation feed ({ strategy, items }) into normalized books.
 * Each item keeps its `reason` and `score` so the UI can explain why it was picked.
 */
function normalizeFeed(payload) {
  const items = Array.isArray(payload?.items) ? payload.items : [];

  return {
    strategy: payload?.strategy || 'empty',
    items: items
      .map((item) => {
        const book = normalizeBook(item);
        if (!book) return null;
        return {
          ...book,
          reason: item.reason || null,
          score: item.score ?? null,
        };
      })
      .filter(Boolean),
  };
}

/** Personalized feed for the home page (signed-in users). */
export async function getHomeRecommendations(token, { limit = 12, signal } = {}) {
  const data = await apiRequest(`/recommendations/home?limit=${limit}`, { token, signal });
  return normalizeFeed(data);
}

/** Full personalized feed for the "For you" page (signed-in users). */
export async function getForYouRecommendations(token, { limit = 24, signal } = {}) {
  const data = await apiRequest(`/recommendations/for-you?limit=${limit}`, { token, signal });
  return normalizeFeed(data);
}

/** Public "Popular now" feed. */
export async function getPopularRecommendations({ limit = 12, signal } = {}) {
  const data = await apiRequest(`/recommendations/popular?limit=${limit}`, { signal });
  return normalizeFeed(data);
}

/** "More like this" for a book (public). `exclude` hides ids already shown/on shelves. */
export async function getSimilarBooks(googleBookId, { limit = 8, exclude = [], signal } = {}) {
  const params = new URLSearchParams({ limit: String(limit) });
  if (exclude.length > 0) params.set('exclude', exclude.join(','));

  const data = await apiRequest(
    `/recommendations/similar/${encodeURIComponent(googleBookId)}?${params}`,
    { signal },
  );
  return normalizeFeed(data);
}

/**
 * Fire-and-forget preview tracking. Recommendations still work if this fails,
 * so errors are swallowed on purpose.
 */
export function trackPreview(token, googleBookId) {
  if (!token || !googleBookId) return Promise.resolve();
  return apiRequest(`/books/${encodeURIComponent(googleBookId)}/preview`, {
    method: 'POST',
    token,
  }).catch(() => {});
}

/** Favorite genres + whether the user finished (or skipped) onboarding. */
export function getFavoriteGenres(token, { signal } = {}) {
  return apiRequest('/users/me/genres', { token, signal });
}

/** Saves favorite genres and/or marks onboarding as done. */
export function saveFavoriteGenres(token, { genres, onboardingDone } = {}) {
  const body = {};
  if (genres !== undefined) body.genres = genres;
  if (onboardingDone !== undefined) body.onboardingDone = onboardingDone;

  return apiRequest('/users/me/genres', { method: 'PUT', token, body });
}
