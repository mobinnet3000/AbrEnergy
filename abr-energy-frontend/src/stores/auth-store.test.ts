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

describe('useAuthStore — Comprehensive Authentication & Session Lifecycle', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    useAuthStore.setState({
      user: null,
      tokens: null,
      isAuthenticated: false,
      isInitializing: true,
      status: 'idle',
    });
  });

  it('initializes cleanly to unauthenticated when localStorage has no token', async () => {
    await useAuthStore.getState().initialize();
    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(false);
    expect(state.isInitializing).toBe(false);
    expect(state.status).toBe('unauthenticated');
    expect(state.user).toBeNull();
  });

  it('authenticates user and persists tokens via setAuth', () => {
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
    const mockTokens = { access: 'access-123', refresh: 'refresh-456' };

    useAuthStore.getState().setAuth(mockUser, mockTokens);

    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(true);
    expect(state.isInitializing).toBe(false);
    expect(state.status).toBe('authenticated');
    expect(state.user).toEqual(mockUser);
    expect(localStorage.getItem('access_token')).toBe('access-123');
    expect(localStorage.getItem('refresh_token')).toBe('refresh-456');
  });

  it('restores session when access token exists and /users/me/ succeeds', async () => {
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

    localStorage.setItem('access_token', 'valid-token');
    localStorage.setItem('refresh_token', 'valid-refresh');

    await useAuthStore.getState().initialize();

    const state = useAuthStore.getState();
    expect(ax.get).toHaveBeenCalledWith('/users/me/');
    expect(state.isAuthenticated).toBe(true);
    expect(state.isInitializing).toBe(false);
    expect(state.status).toBe('authenticated');
    expect(state.user?.email).toBe('manager@abrenv.com');
  });

  it('handles invalid token by clearing localStorage and transitioning to unauthenticated', async () => {
    const { default: ax } = await import('@/api/axios');
    (ax.get as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Unauthorized'));

    localStorage.setItem('access_token', 'invalid-token');
    localStorage.setItem('refresh_token', 'invalid-refresh');

    await useAuthStore.getState().initialize();

    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(false);
    expect(state.isInitializing).toBe(false);
    expect(state.status).toBe('unauthenticated');
    expect(state.user).toBeNull();
    expect(localStorage.getItem('access_token')).toBeNull();
    expect(localStorage.getItem('refresh_token')).toBeNull();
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
    localStorage.setItem('access_token', 'token-concurrent');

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

    localStorage.setItem('access_token', 'tok-to-remove');
    localStorage.setItem('refresh_token', 'ref-to-blacklist');
    useAuthStore.setState({
      user: { id: 'u-1', email: 'a@a.com', full_name: 'A', role: 'super_admin' } as User,
      tokens: { access: 'tok-to-remove', refresh: 'ref-to-blacklist' },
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
    expect(state.tokens).toBeNull();
    expect(localStorage.getItem('access_token')).toBeNull();
    expect(localStorage.getItem('refresh_token')).toBeNull();
  });
});
