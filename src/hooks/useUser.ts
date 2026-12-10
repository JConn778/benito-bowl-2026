import { useState, useEffect } from 'react';
import { User } from '@/types/propBets';
import { content } from '@/content/party';

const USER_STORAGE_KEY = content.userKey;

// Storage can be unavailable (private mode, blocked site data), so every
// access is guarded; the player just has to re-join in that case.
function readStoredUser(): User | null {
  try {
    const stored = localStorage.getItem(USER_STORAGE_KEY);
    return stored ? (JSON.parse(stored) as User) : null;
  } catch {
    try { localStorage.removeItem(USER_STORAGE_KEY); } catch { /* ignore */ }
    return null;
  }
}

export function useUser() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setUser(readStoredUser());
    setIsLoading(false);
  }, []);

  const saveUser = (newUser: User) => {
    try { localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(newUser)); } catch { /* ignore */ }
    setUser(newUser);
  };

  const clearUser = () => {
    try { localStorage.removeItem(USER_STORAGE_KEY); } catch { /* ignore */ }
    setUser(null);
  };

  return { user, isLoading, saveUser, clearUser };
}
