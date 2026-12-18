import { useEffect, useState } from 'react';
import GenrePickerModal from './GenrePickerModal';
import { getFavoriteGenres } from '../../api/recommendations';
import { useAuth } from '../../context/AuthContext';

/**
 * Shows the genre picker once for signed-in users who have not saved or skipped
 * it yet. If the preferences endpoint is unreachable, the app carries on without
 * blocking navigation.
 */
export default function GenreOnboardingGate() {
  const { isAuthenticated, token, currentUser } = useAuth();
  const [showPicker, setShowPicker] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      setShowPicker(false);
      return undefined;
    }

    const controller = new AbortController();
    let cancelled = false;

    (async () => {
      try {
        const prefs = await getFavoriteGenres(token, { signal: controller.signal });
        if (!cancelled) setShowPicker(prefs?.onboardingDone === false);
      } catch {
        if (!cancelled) setShowPicker(false);
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [isAuthenticated, token, currentUser?.id]);

  if (!showPicker) return null;

  return <GenrePickerModal mode="onboarding" onClose={() => setShowPicker(false)} />;
}
