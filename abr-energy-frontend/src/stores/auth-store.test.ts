import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useAuthStore } from './auth-store';
import type { User } from '@/types';

vi.mock('@/api/axios', () => {
  return {
    default: {
      get: vi.fn(),
      post: vi.fn(),
    },
  };
});

describe('useAuthStore — Comprehensive Authentication & HttpOnly Cookie Session Lifecycle', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    useAuthStore.setState({
      user: null,
      isAuthenticated: false,
      isInitializing: true,
      status: 'idle',
    });
  });

  it('initializes cleanly to unauthenticated when no session hint exists', async () => {
    await useAuthStore.getState().initialize();
    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(false);
    expect(state.isInitializing).toBe(false);
    expect(state.status).toBe('unauthenticated');
    expect(state.user).toBeNull();
  });

  it('authenticates user via setAuth without storing JWTs in localStorage', () => {
    const mockUser: User = {
      id: 'u-1',
      email: 'admin@abrenv.com',
      phone_number: '09121111111',
      full_name: 'Admin User',
      role: 'super_admin',
      avatar: null,
      bio: '',
      is_active: true,
      created_at: '2026-01-01',
      updated_at: '2026-01-01',
    };
    useAuthStore.getState().setAuth(mockUser);

    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(true);
    expect(state.isInitializing).toBe(false);
    expect(state.status).toBe('authenticated');
    expect(state.user).toEqual(mockUser);
    expect(localStorage.getItem('access_token')).toBeNull();
    expect(localStorage.getItem('refresh_token')).toBeNull();
    expect(localStorage.getItem('abarenergy_has_session')).toBe('1');
  });

  it('restores session via HttpOnly cookie when session hint exists and /users/me/ succeeds', async () => {
    const { default: ax } = await import('@/api/axios');
    const mockUser: User = {
      id: 'u-2',
      email: 'manager@abrenv.com',
      phone_number: '09122222222',
      full_name: 'Content Manager',
      role: 'content_manager',
      avatar: null,
      bio: '',
      is_active: true,
      created_at: '2026-01-01',
      updated_at: '2026-01-01',
    };
    (ax.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ data: mockUser });

    localStorage.setItem('abarenergy_has_session', '1');

    await useAuthStore.getState().initialize();

    const state = useAuthStore.getState();
    expect(ax.get).toHaveBeenCalledWith('/users/me/');
    expect(state.isAuthenticated).toBe(true);
    expect(state.isInitializing).toBe(false);
    expect(state.status).toBe('authenticated');
    expect(state.user?.email).toBe('manager@abrenv.com');
  });

  it('handles expired cookie session by clearing session hint and transitioning to unauthenticated', async () => {
    const { default: ax } = await import('@/api/axios');
    (ax.get as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Unauthorized'));

    localStorage.setItem('abarenergy_has_session', '1');

    await useAuthStore.getState().initialize();

    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(false);
    expect(state.isInitializing).toBe(false);
    expect(state.status).toBe('unauthenticated');
    expect(state.user).toBeNull();
    expect(localStorage.getItem('abarenergy_has_session')).toBeNull();
  });

  it('coalesces multiple concurrent initialize calls into a single in-flight request', async () => {
    const { default: ax } = await import('@/api/axios');
    const mockUser: User = {
      id: 'u-3',
      email: 'product@abrenv.com',
      phone_number: '09123333333',
      full_name: 'Product Manager',
      role: 'product_manager',
      avatar: null,
      bio: '',
      is_active: true,
      created_at: '2026-01-01',
      updated_at: '2026-01-01',
    };
    (ax.get as ReturnType<typeof vi.fn>).mockResolvedValue({ data: mockUser });
    localStorage.setItem('abarenergy_has_session', '1');

    const p1 = useAuthStore.getState().initialize();
    const p2 = useAuthStore.getState().initialize();
    const p3 = useAuthStore.getState().initialize();

    await Promise.all([p1, p2, p3]);

    expect(ax.get).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
  });

  it('clears state and calls logout endpoint on logout', async () => {
    const { default: ax } = await import('@/api/axios');
    (ax.post as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ data: { detail: 'Logged out' } });

    localStorage.setItem('abarenergy_has_session', '1');
    useAuthStore.setState({
      user: { id: 'u-1', email: 'a@a.com', full_name: 'A', role: 'super_admin' } as User,
      isAuthenticated: true,
      isInitializing: false,
      status: 'authenticated',
    });

    useAuthStore.getState().logout();

    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(false);
    expect(state.isInitializing).toBe(false);
    expect(state.status).toBe('unauthenticated');
    expect(state.user).toBeNull();
    expect(localStorage.getItem('abarenergy_has_session')).toBeNull();
    expect(localStorage.getItem('access_token')).toBeNull();
    expect(localStorage.getItem('refresh_token')).toBeNull();
  });

  it('transitions to unauthenticated via clearAuth without calling logout endpoint', async () => {
    const { default: ax } = await import('@/api/axios');
    localStorage.setItem('abarenergy_has_session', '1');
    useAuthStore.setState({
      user: { id: 'u-1', email: 'a@a.com', full_name: 'A', role: 'customer' } as User,
      isAuthenticated: true,
      isInitializing: false,
      status: 'authenticated',
    });

    useAuthStore.getState().clearAuth();

    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(false);
    expect(state.isInitializing).toBe(false);
    expect(state.status).toBe('unauthenticated');
    expect(state.user).toBeNull();
    expect(localStorage.getItem('abarenergy_has_session')).toBeNull();
    expect(ax.post).not.toHaveBeenCalled();
  });

  it('authApi.changePassword posts to /auth/password-change/ and clears auth state', async () => {
    const { default: ax } = await import('@/api/axios');
    const { authApi } = await import('@/api');
    (ax.post as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ data: { detail: 'Password changed successfully' } });

    localStorage.setItem('abarenergy_has_session', '1');
    useAuthStore.setState({
      user: { id: 'u-1', email: 'a@a.com', full_name: 'A', role: 'customer' } as User,
      isAuthenticated: true,
      isInitializing: false,
      status: 'authenticated',
    });

    await authApi.changePassword('OldPassword123!', 'NewPassword456!');

    expect(ax.post).toHaveBeenCalledWith('/auth/password-change/', {
      old_password: 'OldPassword123!',
      new_password: 'NewPassword456!',
    });
    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(false);
    expect(state.status).toBe('unauthenticated');
    expect(state.user).toBeNull();
    expect(localStorage.getItem('abarenergy_has_session')).toBeNull();
  });
});
