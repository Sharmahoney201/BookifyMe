import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const ModalContext = createContext(null);

/**
 * Small UI-state store for the global modals (auth, shelf picker, book preview).
 * `modal` is one of:
 *   { type: null }
 *   { type: 'auth', tab: 'login' | 'register' }
 *   { type: 'shelf', book }
 *   { type: 'preview', book }
 */
export function ModalProvider({ children }) {
  const [modal, setModal] = useState({ type: null });

  const openAuthModal = useCallback((tab = 'login') => setModal({ type: 'auth', tab }), []);
  const openShelfModal = useCallback((book) => setModal({ type: 'shelf', book }), []);
  const openPreviewModal = useCallback((book) => setModal({ type: 'preview', book }), []);
  const closeModal = useCallback(() => setModal({ type: null }), []);

  const value = useMemo(
    () => ({ modal, openAuthModal, openShelfModal, openPreviewModal, closeModal }),
    [modal, openAuthModal, openShelfModal, openPreviewModal, closeModal],
  );

  return <ModalContext.Provider value={value}>{children}</ModalContext.Provider>;
}

export function useModal() {
  const context = useContext(ModalContext);
  if (!context) throw new Error('useModal must be used within a ModalProvider');
  return context;
}
