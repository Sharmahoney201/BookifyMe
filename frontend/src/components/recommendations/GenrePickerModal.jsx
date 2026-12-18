import { useState } from 'react';
import Modal, { ModalHeader } from '../modals/Modal';
import { CATEGORIES } from '../../data/categories';
import { saveFavoriteGenres } from '../../api/recommendations';
import { useAuth } from '../../context/AuthContext';
import { useLibrary } from '../../context/LibraryContext';
import { useToast } from '../../context/ToastContext';

/**
 * Genre picker used in two places:
 *  - onboarding: shown once after sign-in so new users can pick favorite genres (or skip)
 *  - edit: opened from the "For you" page to tune picks later
 *
 * @param {object} props
 * @param {string[]} [props.initialGenres] - Genres already saved on the server.
 * @param {'onboarding' | 'edit'} [props.mode]
 * @param {() => void} props.onClose - Called after saving, skipping, or cancelling.
 */
export default function GenrePickerModal({ initialGenres = [], mode = 'onboarding', onClose }) {
  const { token } = useAuth();
  const { bumpLibraryVersion } = useLibrary();
  const { showNotification } = useToast();

  const [selected, setSelected] = useState(() => new Set(initialGenres));
  const [busy, setBusy] = useState(false);

  const toggleGenre = (name) => {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  // Keep the same order as the backend's canonical genre list.
  const chosenGenres = () =>
    CATEGORIES.map((category) => category.name).filter((name) => selected.has(name));

  const handleSave = async () => {
    if (!token || busy) return;
    setBusy(true);
    try {
      await saveFavoriteGenres(token, {
        genres: chosenGenres(),
        onboardingDone: true,
      });
      bumpLibraryVersion();
      showNotification('Preferences saved — your recommendations are tuned.', 'success');
      onClose();
    } catch (error) {
      showNotification(`Couldn't save your genres: ${error.message}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSkip = async () => {
    if (busy) return;

    // Editing an existing selection: just close without touching what was saved.
    if (mode === 'edit') {
      onClose();
      return;
    }

    setBusy(true);
    try {
      await saveFavoriteGenres(token, { onboardingDone: true });
    } catch {
      // Non-blocking: the picker will simply appear again next time.
    } finally {
      setBusy(false);
    }
    onClose();
  };

  const count = selected.size;

  return (
    <Modal
      id="genre-picker-modal"
      labelledBy="genre-picker-title"
      contentClassName="genre-picker-content"
      onClose={handleSkip}
    >
      <ModalHeader
        titleId="genre-picker-title"
        title={mode === 'edit' ? 'Tune your genres' : 'What do you love to read?'}
        subtitle={
          mode === 'edit'
            ? 'Pick the genres you enjoy — we use them to shape your For you page.'
            : 'Pick a few favorite genres to get better recommendations. You can change this later.'
        }
        onClose={handleSkip}
      />

      <div className="genre-picker-grid" role="group" aria-label="Genres">
        {CATEGORIES.map((category) => {
          const isSelected = selected.has(category.name);
          return (
            <button
              key={category.name}
              type="button"
              className={`genre-option${isSelected ? ' is-selected' : ''}`}
              aria-pressed={isSelected}
              onClick={() => toggleGenre(category.name)}
              disabled={busy}
            >
              <span className="genre-option-icon" aria-hidden="true">
                <i className={`fas ${category.icon}`} />
              </span>
              <span className="genre-option-text">
                <span className="genre-option-name">{category.name}</span>
                <span className="genre-option-desc">{category.description}</span>
              </span>
              <i className="fas fa-circle-check genre-option-check" aria-hidden="true" />
            </button>
          );
        })}
      </div>

      <div className="genre-picker-actions">
        <button type="button" className="btn btn-ghost btn-sm" onClick={handleSkip} disabled={busy}>
          {mode === 'edit' ? 'Cancel' : 'Skip for now'}
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={handleSave}
          disabled={busy}
        >
          <i className="fas fa-wand-magic-sparkles" />
          {busy ? 'Saving…' : count > 0 ? `Save ${count} ${count === 1 ? 'genre' : 'genres'}` : 'Continue'}
        </button>
      </div>
    </Modal>
  );
}
