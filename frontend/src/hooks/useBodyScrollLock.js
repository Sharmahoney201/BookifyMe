import { useEffect } from 'react';

// Ref-counted so the modal and the mobile drawer can both request a scroll lock.
let lockCount = 0;

/** Adds `no-scroll` to <body> while `locked` is true. */
export function useBodyScrollLock(locked) {
  useEffect(() => {
    if (!locked) return undefined;

    lockCount += 1;
    document.body.classList.add('no-scroll');

    return () => {
      lockCount = Math.max(0, lockCount - 1);
      if (lockCount === 0) document.body.classList.remove('no-scroll');
    };
  }, [locked]);
}
