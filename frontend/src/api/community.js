import { apiRequest } from './client';

export function getGroups(token, { signal } = {}) {
  return apiRequest('/community/groups', { token, signal });
}

export function joinGroup(token, groupId) {
  return apiRequest(`/community/join/${groupId}`, { method: 'POST', token });
}

export function leaveGroup(token, groupId) {
  return apiRequest(`/community/leave/${groupId}`, { method: 'POST', token });
}
