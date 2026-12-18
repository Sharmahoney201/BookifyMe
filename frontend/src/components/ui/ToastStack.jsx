const TOAST_ICONS = {
  success: 'fa-check',
  error: 'fa-exclamation',
  info: 'fa-info',
};

/** Bottom-right toast stack. Rendered by ToastProvider. */
export default function ToastStack({ toasts }) {
  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map(({ id, message, type, leaving }) => (
        <div
          key={id}
          className={`notification notification-${type}${leaving ? ' leaving' : ''}`}
        >
          <span className="toast-icon">
            <i className={`fas ${TOAST_ICONS[type] || TOAST_ICONS.info}`} />
          </span>
          <span className="toast-text">{message}</span>
        </div>
      ))}
    </div>
  );
}
