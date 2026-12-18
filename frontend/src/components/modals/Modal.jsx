import { useEffect, useRef } from 'react';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';

/**
 * Shared modal shell: scroll lock, Escape-to-close, backdrop click, initial focus.
 */
export default function Modal({
  id,
  labelledBy,
  contentClassName = '',
  onClose,
  children,
}) {
  const dialogRef = useRef(null);

  useBodyScrollLock(true);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Focus the first field/option on devices that have a hover pointer (like the original app).
  useEffect(() => {
    if (!window.matchMedia('(hover: hover)').matches) return undefined;

    const timer = window.setTimeout(() => {
      dialogRef.current
        ?.querySelector('.auth-form.active input, .shelf-option')
        ?.focus();
    }, 60);

    return () => window.clearTimeout(timer);
  }, []);

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) onClose();
  };

  return (
    <div
      id={id}
      className="modal is-open"
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      onMouseDown={handleBackdropClick}
    >
      <div ref={dialogRef} className={`modal-content ${contentClassName}`.trim()}>
        {children}
      </div>
    </div>
  );
}

/** Header row shared by all modals. */
export function ModalHeader({ titleId, title, subtitle, onClose }) {
  return (
    <div className="modal-header">
      <div>
        <h2 id={titleId}>{title}</h2>
        <p className="modal-sub">{subtitle}</p>
      </div>
      <button type="button" className="close-modal" aria-label="Close" onClick={onClose}>
        &times;
      </button>
    </div>
  );
}
