import { useEffect, useState } from 'react';

/** Whole seconds until `deadline` (a local timestamp), counting down to 0. */
export function useSecondsLeft(deadline: number): number {
  const left = () => Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  const [seconds, setSeconds] = useState(left);

  useEffect(() => {
    // Computed from the clock every time: a sleeping tab skips ticks, but never shows more time than there is.
    const timer = setInterval(() => {
      const now = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSeconds(now);
      if (now === 0) {
        clearInterval(timer);
      }
    }, 250);
    return () => clearInterval(timer);
  }, [deadline]);

  return seconds;
}
