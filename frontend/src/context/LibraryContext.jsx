import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getBookshelf, addBookToShelf as addBookToShelfRequest } from '../api/bookshelf';
import {
  EMPTY_SHELVES,
  API_TO_LOCAL_SHELF,
  SHELF_LABELS,
  parseShelves,
  withBookOnShelf,
} from '../lib/shelves';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const LibraryContext = createContext(null);

/**
 * Owns the signed-in user's library: shelves (with optimistic updates) and joined groups.
 */
export function LibraryProvider({ children }) {
  const { isAuthenticated, token, currentUser } = useAuth();
  const { showNotification } = useToast();

  const [shelves, setShelves] = useState(EMPTY_SHELVES);
  const [joinedGroups, setJoinedGroups] = useState(() => new Set());
  // Bumped whenever shelves or genres change so recommendation hooks know to refetch.
  const [libraryVersion, setLibraryVersion] = useState(0);

  // Refs keep async handlers working from the latest value without stale closures.
  const shelvesRef = useRef(EMPTY_SHELVES);
  const joinedGroupsRef = useRef(joinedGroups);

  const applyShelves = useCallback((nextShelves) => {
    shelvesRef.current = nextShelves;
    setShelves(nextShelves);
  }, []);

  const applyJoinedGroups = useCallback((nextGroups) => {
    joinedGroupsRef.current = nextGroups;
    setJoinedGroups(nextGroups);
  }, []);

  const bumpLibraryVersion = useCallback(() => {
    setLibraryVersion((version) => version + 1);
  }, []);

  // Load shelves when a user signs in; clear local library state on sign out.
  useEffect(() => {
    if (!isAuthenticated || !token) {
      applyShelves(EMPTY_SHELVES);
      applyJoinedGroups(new Set());
      return undefined;
    }

    let cancelled = false;
    (async () => {
      try {
        const data = await getBookshelf(token);
        if (!cancelled) applyShelves(parseShelves(data));
      } catch (error) {
        console.error('Failed to get bookshelf:', error);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, token, currentUser?.id, applyShelves, applyJoinedGroups]);

  /**
   * Add/move a book to a shelf with optimistic UI.
   * @param {object} book - Normalized book.
   * @param {'reading' | 'wantToRead' | 'finished'} shelfOption - Backend shelf value.
   */
  const addBookToShelf = useCallback(
    async (book, shelfOption) => {
      const localKey = API_TO_LOCAL_SHELF[shelfOption];
      if (!token || !book?.id || !localKey) return;

      const previous = shelvesRef.current;
      applyShelves(withBookOnShelf(previous, localKey, book, shelfOption));

      try {
        await addBookToShelfRequest(token, { bookId: book.id, shelfType: shelfOption });
        showNotification(`Added to ${SHELF_LABELS[shelfOption]}`, 'success');
        bumpLibraryVersion();
      } catch (error) {
        applyShelves(previous);
        showNotification(`Couldn't save that change: ${error.message}`, 'error');
      }
    },
    [token, applyShelves, showNotification, bumpLibraryVersion],
  );

  /** Move a book from "Currently reading" to "Reading history". */
  const markBookAsRead = useCallback(
    async (book) => {
      if (!token || !book?.id) return;

      const previous = shelvesRef.current;
      const reading = previous.reading.filter((entry) => entry.book.id !== book.id);
      const alreadyInHistory = previous.history.some((entry) => entry.book.id === book.id);
      const history = alreadyInHistory
        ? previous.history
        : [{ book, shelfType: 'finished' }, ...previous.history];

      applyShelves({ ...previous, reading, history });

      try {
        await addBookToShelfRequest(token, { bookId: book.id, shelfType: 'finished' });
        showNotification('Marked as read and added to Reading history', 'success');
        bumpLibraryVersion();
      } catch (error) {
        console.error('Error marking book as read:', error);
        applyShelves(previous);
        showNotification(`Couldn't mark the book as read: ${error.message}`, 'error');
      }
    },
    [token, applyShelves, showNotification, bumpLibraryVersion],
  );

  /** Join/leave a community group (stored client-side, like the original app). */
  const toggleGroup = useCallback(
    (groupId) => {
      const isJoined = joinedGroupsRef.current.has(groupId);
      const next = new Set(joinedGroupsRef.current);
      if (isJoined) next.delete(groupId);
      else next.add(groupId);

      applyJoinedGroups(next);
      showNotification(isJoined ? 'Left the group' : 'Joined the group', isJoined ? 'info' : 'success');
    },
    [applyJoinedGroups, showNotification],
  );

  const value = useMemo(
    () => ({
      shelves,
      joinedGroups,
      libraryVersion,
      bumpLibraryVersion,
      addBookToShelf,
      markBookAsRead,
      toggleGroup,
    }),
    [
      shelves,
      joinedGroups,
      libraryVersion,
      bumpLibraryVersion,
      addBookToShelf,
      markBookAsRead,
      toggleGroup,
    ],
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary() {
  const context = useContext(LibraryContext);
  if (!context) throw new Error('useLibrary must be used within a LibraryProvider');
  return context;
}
