/**
 * Low-level HTTP client for the BookifyMe Spring Boot API.
 * All feature-specific API modules build on top of this.
 */

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

/**
 * Perform a JSON request against the backend.
 *
 * @param {string} endpoint - Path relative to the API base (e.g. "/auth/login").
 * @param {object} [options]
 * @param {string} [options.method="GET"]
 * @param {unknown} [options.body] - Serialized as JSON when provided.
 * @param {string|null} [options.token] - Bearer token for protected endpoints.
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<any>} Parsed JSON body (or null for empty responses).
 */
export async function apiRequest(endpoint, { method = 'GET', body, token, signal } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    const message = errorData
      ? errorData.message || `Request failed (status ${response.status})`
      : 'Something went wrong. Please try again.';
    throw new Error(message);
  }

  // Some endpoints (e.g. community join/leave) return an empty body.
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}
