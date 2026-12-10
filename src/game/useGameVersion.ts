import { useEffect, useState } from 'react';

/** Re-render when the in-browser game changes. */
export function useGameVersion() {
  const [v, setV] = useState(0);
  useEffect(() => {
    const on = () => setV((n) => n + 1);
    window.addEventListener('benito-game-change', on);
    return () => window.removeEventListener('benito-game-change', on);
  }, []);
  return v;
}
