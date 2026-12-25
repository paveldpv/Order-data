'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type Role = 'admin' | 'buch';

interface AuthState {
  user: string | null;
  password: string | null;
  role: Role | null;
  login: (user: string, password: string, role: Role) => void;
  logout: () => void;
}

/**
 * Стейт авторизации с персистентностью в localStorage.
 * Логин/пароль сохраняются между сессиями (но не защищено!).
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      password: null,
      role: null,
      login: (user, password, role) => set({ user, password, role }),
      logout: () => set({ user: null, password: null, role: null }),
    }),
    {
      name: 'auth-storage', // имя в localStorage
      storage: createJSONStorage(() => localStorage),
    }
  )
);

/** Заголовки для всех API-запросов. Пустые если не залогинены. */
export function authHeaders(): Record<string, string> {
  const { user, password } = useAuthStore.getState();
  if (!user || !password) return {};
  return { 'X-User': user, 'X-Password': password };
}