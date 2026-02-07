import { useState, useEffect } from 'react';
import { User } from '@/types/propBets';

const USER_STORAGE_KEY = 'sb60_user';

export function useUser() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem(USER_STORAGE_KEY);
    if (stored) {
      try {
        setUser(JSON.parse(stored));
      } catch {
        localStorage.removeItem(USER_STORAGE_KEY);
      }
    }
    setIsLoading(false);
  }, []);

  const saveUser = (newUser: User) => {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(newUser));
    setUser(newUser);
  };

  const clearUser = () => {
    localStorage.removeItem(USER_STORAGE_KEY);
    setUser(null);
  };

  return { user, isLoading, saveUser, clearUser };
}
