import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import ToastStack from '../components/ui/ToastStack';

const ToastContext = createContext(null);

const TOAST_DURATION_MS = 3200;
const LEAVE_ANIMATION_MS = 300;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextIdRef = useRef(1);
  const timersRef = useRef(new Set());

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  /**
   * Show a temporary notification.
   * @param {string} message
   * @param {'success' | 'error' | 'info'} [type]
   */
  const showNotification = useCallback(
    (message, type = 'info') => {
      const id = nextIdRef.current;
      nextIdRef.current += 1;

      setToasts((prev) => [...prev, { id, message, type, leaving: false }]);

      const leaveTimer = window.setTimeout(() => {
        timersRef.current.delete(leaveTimer);
        setToasts((prev) =>
          prev.map((toast) => (toast.id === id ? { ...toast, leaving: true } : toast)),
        );

        const removeTimer = window.setTimeout(() => {
          timersRef.current.delete(removeTimer);
          removeToast(id);
        }, LEAVE_ANIMATION_MS);
        timersRef.current.add(removeTimer);
      }, TOAST_DURATION_MS);
      timersRef.current.add(leaveTimer);
    },
    [removeToast],
  );

  useEffect(
    () => () => {
      timersRef.current.forEach((timer) => window.clearTimeout(timer));
      timersRef.current.clear();
    },
    [],
  );

  const value = useMemo(() => ({ showNotification }), [showNotification]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastStack toasts={toasts} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within a ToastProvider');
  return context;
}
