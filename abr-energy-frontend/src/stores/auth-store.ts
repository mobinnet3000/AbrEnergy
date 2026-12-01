import { create } from 'zustand';
import type { User } from '@/types';

const clearCsrfCache = () => {
  import('@/api/axios')
    .then((mod) => {
      if (typeof mod.resetCsrfTokenCache === 'function') {
        mod.resetCsrfTokenCache();
      }
    })
    .catch(() => {});
};

export type AuthStatus = 'idle' | 'initializing' | 'authenticated' | 'unauthenticated';

const SESSION_HINT_KEY = 'abarenergy_has_session';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  status: AuthStatus;
  setAuth: (user: User) => void;
  setUser: (user: User) => void;
  clearAuth: () => void;
  logout: () => void;
  initialize: () => Promise<void>;
}

let initPromise: Promise<void> | null = null;

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isInitializing: true,
  status: 'idle',

  setAuth: (user) => {
    if (typeof window !== 'undefined') {
      // Tokens are stored in HttpOnly cookies by the backend; never persist JWTs in localStorage.
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.setItem(SESSION_HINT_KEY, '1');
      clearCsrfCache();
    }
    set({ user, isAuthenticated: true, isInitializing: false, status: 'authenticated' });
  },

  setUser: (user) => set({ user }),

  clearAuth: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem(SESSION_HINT_KEY);
      clearCsrfCache();
    }
    set({ user: null, isAuthenticated: false, isInitializing: false, status: 'unauthenticated' });
  },

  logout: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem(SESSION_HINT_KEY);
      clearCsrfCache();
    }
    set({ user: null, isAuthenticated: false, isInitializing: false, status: 'unauthenticated' });
    import('@/api/axios').then(({ default: ax }) => {
      ax.post('/auth/logout/', {}).catch(() => {});
    });
  },

  initialize: () => {
    if (initPromise) return initPromise;
    if (typeof window === 'undefined') {
      return Promise.resolve();
    }
    const hasSession = localStorage.getItem(SESSION_HINT_KEY) === '1';
    if (!hasSession) {
      set({ isInitializing: false, status: 'unauthenticated' });
      return Promise.resolve();
    }
    set({ isInitializing: true, status: 'initializing' });
    initPromise = import('@/api/axios')
      .then(({ default: ax }) => ax.get('/users/me/'))
      .then((res) => {
        set({
          user: res.data,
          isAuthenticated: true,
          isInitializing: false,
          status: 'authenticated',
        });
      })
      .catch(() => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem(SESSION_HINT_KEY);
        set({
          user: null,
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
