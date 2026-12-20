import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import LoginPage from './page';
import { useAuthStore } from '@/stores/auth-store';

const mockPush = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: vi.fn() }),
  usePathname: () => '/fa/login',
}));

vi.mock('@/api/axios', () => ({
  default: {
    post: vi.fn(),
  },
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('LoginPage — Authentication & RBAC Redirection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({ user: null, isAuthenticated: false });
  });

  it('renders login form with email and password inputs', () => {
    render(<LoginPage />);
    expect(screen.getByLabelText(/ایمیل|email/i)).toBeTruthy();
    expect(screen.getByLabelText(/رمز عبور|password/i)).toBeTruthy();
  });

  it('navigates admin/manager roles to /admin upon successful login', async () => {
    const { default: ax } = await import('@/api/axios');
    (ax.post as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: {
        access: 'acc-cm',
        refresh: 'ref-cm',
        user: { id: 'u-cm', email: 'cm@abrenv.com', role: 'content_manager', full_name: 'Content Manager' },
      },
    });

    render(<LoginPage />);

    fireEvent.change(screen.getByLabelText(/ایمیل|email/i), { target: { value: 'cm@abrenv.com' } });
    fireEvent.change(screen.getByLabelText(/رمز عبور|password/i), { target: { value: 'SecurePass123!' } });
    fireEvent.click(screen.getByRole('button', { name: /ورود|login/i }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/fa/admin');
    });
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().user?.role).toBe('content_manager');
  });

  it('navigates customer role to /dashboard upon successful login', async () => {
    const { default: ax } = await import('@/api/axios');
    (ax.post as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: {
        access: 'acc-cust',
        refresh: 'ref-cust',
        user: { id: 'u-c', email: 'cust@abrenv.com', role: 'customer', full_name: 'Customer One' },
      },
    });

    render(<LoginPage />);

    fireEvent.change(screen.getByLabelText(/ایمیل|email/i), { target: { value: 'cust@abrenv.com' } });
    fireEvent.change(screen.getByLabelText(/رمز عبور|password/i), { target: { value: 'SecurePass123!' } });
    fireEvent.click(screen.getByRole('button', { name: /ورود|login/i }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/fa/dashboard');
    });
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().user?.role).toBe('customer');
  });

  it('displays error toast when backend rejects credentials', async () => {
    const { default: ax } = await import('@/api/axios');
    const { toast } = await import('sonner');
    (ax.post as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Invalid credentials'));

    render(<LoginPage />);

    fireEvent.change(screen.getByLabelText(/ایمیل|email/i), { target: { value: 'bad@abrenv.com' } });
    fireEvent.change(screen.getByLabelText(/رمز عبور|password/i), { target: { value: 'wrongpassword' } });
    fireEvent.click(screen.getByRole('button', { name: /ورود|login/i }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalled();
    });
    expect(mockPush).not.toHaveBeenCalled();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });
});
