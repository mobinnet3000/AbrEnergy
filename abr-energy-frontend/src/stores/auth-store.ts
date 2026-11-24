import { create } from 'zustand';
import type { User, AuthTokens } from '@/types';

export type AuthStatus = 'idle' | 'initializing' | 'authenticated' | 'unauthenticated';

interface AuthState {
  user: User | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  status: AuthStatus;
  setAuth: (user: User, tokens: AuthTokens) => void;
  setUser: (user: User) => void;
  setTokens: (tokens: AuthTokens) => void;
  logout: () => void;
  initialize: () => Promise<void>;
}

let initPromise: Promise<void> | null = null;

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  tokens: null,
  isAuthenticated: false,
  isInitializing: true,
  status: 'idle',

  setAuth: (user, tokens) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('access_token', tokens.access);
      localStorage.setItem('refresh_token', tokens.refresh);
    }
    set({ user, tokens, isAuthenticated: true, isInitializing: false, status: 'authenticated' });
  },

  setUser: (user) => set({ user }),

  setTokens: (tokens) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('access_token', tokens.access);
      localStorage.setItem('refresh_token', tokens.refresh);
    }
    set({ tokens, isAuthenticated: true, isInitializing: false, status: 'authenticated' });
  },

  logout: () => {
    let refresh: string | null = null;
    if (typeof window !== 'undefined') {
      refresh = localStorage.getItem('refresh_token');
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
    }
    set({ user: null, tokens: null, isAuthenticated: false, isInitializing: false, status: 'unauthenticated' });
    if (refresh) {
      import('@/api/axios').then(({ default: ax }) => {
        ax.post('/auth/logout/', { refresh }).catch(() => {});
      });
    }
  },

  initialize: () => {
    if (initPromise) return initPromise;
    if (typeof window === 'undefined') {
      return Promise.resolve();
    }
    const access = localStorage.getItem('access_token');
    if (!access) {
      set({ isInitializing: false, status: 'unauthenticated' });
      return Promise.resolve();
    }
    set({ isInitializing: true, status: 'initializing' });
    initPromise = import('@/api/axios')
      .then(({ default: ax }) => ax.get('/users/me/'))
      .then((res) => {
        const refresh = localStorage.getItem('refresh_token') || '';
        set({
          user: res.data,
          tokens: { access, refresh },
          isAuthenticated: true,
          isInitializing: false,
          status: 'authenticated',
        });
      })
      .catch(() => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        set({
          user: null,
          tokens: null,
          isAuthenticated: false,
          isInitializing: false,
          status: 'unauthenticated',
        });
      })
      .finally(() => {
        initPromise = null;
      });
    return initPromise;
  },
}));
