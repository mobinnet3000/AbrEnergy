/**
 * Phase 9.2 — dirty navigation guards for the article editors.
 *
 * Both pages reuse the EXISTING Phase 8.3 `useDirtyNavigationGuard` (no new
 * dirty system) over their own form state:
 * - new: initial-vs-current comparison (reverting restores clean)
 * - edit: pending `edits` (same latch semantics as Homepage Studio)
 *
 * Clean → direct navigation. Dirty → single Stay/Leave dialog (existing
 * localized ConfirmDialog). Stay keeps edits; Leave navigates exactly once.
 * Failed saves preserve edits+dirty; successful saves navigate with no
 * prompt. No Save & Continue exists here (per scope: not added).
 */
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import NewArticlePage from '@/app/[locale]/admin/articles/new/page';
import EditArticlePage from '@/app/[locale]/admin/articles/[id]/edit/page';

vi.mock('@/i18n', () => ({
  useLocale: () => ({ t: (key: string) => key, locale: 'fa' as const, dir: 'rtl' as const, isRTL: true }),
}));

const pushMock = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
  useParams: () => ({ id: 'art-1' }),
}));

vi.mock('next/link', () => ({
  // Faithful test double for clean navigation: a real Next Link performs
  // default SPA navigation to `href` when the click is not prevented (the
  // dirty guard prevents it while dirty). jsdom cannot navigate, so the
  // double records it via the mocked router instead. Also avoids the real
  // Link's prefetch observers (IntersectionObserver) that jsdom lacks.
  default: ({ href, onClick, children, ...rest }: { href: string; onClick?: (e: React.MouseEvent) => void; children: React.ReactNode }) => (
    <a
      href={href}
      onClick={(e: React.MouseEvent) => {
        onClick?.(e);
        if (!e.defaultPrevented) pushMock(typeof href === 'string' ? href : '');
      }}
      {...rest}
    >
      {children}
    </a>
  ),
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('@/components/shared/media-upload', () => ({ MediaUpload: () => null }));
vi.mock('@/components/shared/rich-text-editor', () => ({ RichTextEditor: () => null }));

const getMock = vi.fn();
const postMock = vi.fn();
const patchMock = vi.fn();
vi.mock('@/api/axios', () => ({
  default: {
    get: (...args: unknown[]) => getMock(...args),
    post: (...args: unknown[]) => postMock(...args),
    patch: (...args: unknown[]) => patchMock(...args),
  },
}));

function wrapper() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
  };
}

const articleDetail = {
  id: 'art-1',
  status: 'draft',
  category: null,
  is_featured: false,
  publish_date: '2026-09-01',
  cover_image: '',
  cover_image_url: '',
  tags: [{ id: 't1', title: 'solar' }],
  translations: {
    fa: {
      title: 'عنوان موجود',
      slug: 'existing-article',
      short_description: 'خلاصه',
      content: 'متن',
      meta_title: '',
      meta_description: '',
    },
  },
};

beforeEach(() => {
  getMock.mockReset();
  postMock.mockReset();
  patchMock.mockReset();
  getMock.mockImplementation((url: string) => {
    if (String(url).startsWith('/categories')) return Promise.resolve({ data: { results: [] } });
    return Promise.resolve({ data: articleDetail });
  });
  postMock.mockResolvedValue({ data: { id: 'art-9' } });
  patchMock.mockResolvedValue({ data: articleDetail });
});

afterEach(() => {
  vi.clearAllMocks();
});

function faTitleInput(container: HTMLElement): HTMLInputElement {
  const input = container.querySelector('input');
  if (!input) throw new Error('fa title input not found');
  return input as HTMLInputElement;
}

function backLink(container: HTMLElement): HTMLAnchorElement {
  const link = container.querySelector('a[href="/fa/admin/articles"]');
  if (!link) throw new Error('back link not found');
  return link as HTMLAnchorElement;
}

describe('Article new — dirty guard (Phase 9.2)', () => {
  it('clean form navigates directly with no dialog', () => {
    const { container } = render(<NewArticlePage />, { wrapper: wrapper() });
    fireEvent.click(backLink(container));
    expect(pushMock).toHaveBeenCalledTimes(1);
    expect(pushMock).toHaveBeenCalledWith('/fa/admin/articles');
    expect(screen.queryByText('admin.unsaved_changes_title')).toBeNull();
  });

  it('dirty back-link opens the dialog; Stay keeps edits, Leave navigates once', async () => {
    const { container } = render(<NewArticlePage />, { wrapper: wrapper() });
    fireEvent.change(faTitleInput(container), { target: { value: 'عنوان تازه' } });

    fireEvent.click(backLink(container));
    expect(await screen.findByText('admin.unsaved_changes_title')).toBeTruthy();
    expect(pushMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'admin.unsaved_changes_stay' }));
    await waitFor(() => expect(screen.queryByText('admin.unsaved_changes_title')).toBeNull());
    expect(pushMock).not.toHaveBeenCalled();
    expect(faTitleInput(container).value).toBe('عنوان تازه');

    fireEvent.click(backLink(container));
    expect(await screen.findByText('admin.unsaved_changes_title')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'admin.unsaved_changes_leave' }));
    await waitFor(() => expect(pushMock).toHaveBeenCalledTimes(1));
    expect(pushMock).toHaveBeenCalledWith('/fa/admin/articles');
  });

  it('reverting every field restores clean (comparison, not a stuck latch)', () => {
    const { container } = render(<NewArticlePage />, { wrapper: wrapper() });
    const input = faTitleInput(container);
    fireEvent.change(input, { target: { value: 'موقت' } });
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.click(backLink(container));
    expect(pushMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('admin.unsaved_changes_title')).toBeNull();
  });

  it('failed save preserves edits and keeps the form dirty', async () => {
    postMock.mockRejectedValueOnce(new Error('network'));
    const { container } = render(<NewArticlePage />, { wrapper: wrapper() });
    fireEvent.change(faTitleInput(container), { target: { value: 'عنوان تازه' } });

    fireEvent.click(screen.getByRole('button', { name: 'admin.create_article' }));
    await waitFor(() => expect(postMock).toHaveBeenCalledTimes(1));
    expect(pushMock).not.toHaveBeenCalled();
    expect(faTitleInput(container).value).toBe('عنوان تازه');

    fireEvent.click(backLink(container));
    expect(await screen.findByText('admin.unsaved_changes_title')).toBeTruthy();
    expect(pushMock).not.toHaveBeenCalled();
  });

  it('successful save navigates with no prompt', async () => {
    const { container } = render(<NewArticlePage />, { wrapper: wrapper() });
    fireEvent.change(faTitleInput(container), { target: { value: 'عنوان تازه' } });

    fireEvent.click(screen.getByRole('button', { name: 'admin.create_article' }));
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith('/fa/admin/articles'));
    expect(screen.queryByText('admin.unsaved_changes_title')).toBeNull();

    const [, payload] = postMock.mock.calls[0];
    expect(payload).toEqual(expect.objectContaining({
      tags: [],
      category: null,
      cover_image: null,
      status: 'draft',
      publish_date: null,
      is_featured: false,
      translations: {
        fa: expect.objectContaining({ title: 'عنوان تازه' }),
      },
    }));
    expect(payload).not.toHaveProperty('language_code');
    expect(payload).not.toHaveProperty('cover_image_url');
    expect(payload).not.toHaveProperty('title_fa');
  });
});

describe('Article edit — dirty guard (Phase 9.2)', () => {
  it('clean form navigates directly with no dialog', async () => {
    const { container } = render(<EditArticlePage />, { wrapper: wrapper() });
    await screen.findByDisplayValue('عنوان موجود');
    fireEvent.click(backLink(container));
    expect(pushMock).toHaveBeenCalledTimes(1);
    expect(pushMock).toHaveBeenCalledWith('/fa/admin/articles');
    expect(screen.queryByText('admin.unsaved_changes_title')).toBeNull();
  });

  it('dirty back-link opens the dialog; Stay keeps edits, Leave navigates once', async () => {
    const { container } = render(<EditArticlePage />, { wrapper: wrapper() });
    const input = await screen.findByDisplayValue('عنوان موجود');
    fireEvent.change(input, { target: { value: 'عنوان ویراسته' } });

    fireEvent.click(backLink(container));
    expect(await screen.findByText('admin.unsaved_changes_title')).toBeTruthy();
    expect(pushMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'admin.unsaved_changes_stay' }));
    await waitFor(() => expect(screen.queryByText('admin.unsaved_changes_title')).toBeNull());
    expect(pushMock).not.toHaveBeenCalled();
    expect(await screen.findByDisplayValue('عنوان ویراسته')).toBeTruthy();

    fireEvent.click(backLink(container));
    expect(await screen.findByText('admin.unsaved_changes_title')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'admin.unsaved_changes_leave' }));
    await waitFor(() => expect(pushMock).toHaveBeenCalledTimes(1));
    expect(pushMock).toHaveBeenCalledWith('/fa/admin/articles');
  });

  it('failed save preserves edits and keeps the form dirty', async () => {
    patchMock.mockRejectedValueOnce(new Error('network'));
    const { container } = render(<EditArticlePage />, { wrapper: wrapper() });
    const input = await screen.findByDisplayValue('عنوان موجود');
    fireEvent.change(input, { target: { value: 'عنوان ویراسته' } });

    fireEvent.click(screen.getByRole('button', { name: 'admin.save_changes' }));
    await waitFor(() => expect(patchMock).toHaveBeenCalledTimes(1));
    expect(pushMock).not.toHaveBeenCalled();
    expect(await screen.findByDisplayValue('عنوان ویراسته')).toBeTruthy();

    fireEvent.click(backLink(container));
    expect(await screen.findByText('admin.unsaved_changes_title')).toBeTruthy();
  });

  it('successful save navigates with no prompt', async () => {
    render(<EditArticlePage />, { wrapper: wrapper() });
    const input = await screen.findByDisplayValue('عنوان موجود');
    fireEvent.change(input, { target: { value: 'عنوان ویراسته' } });

    fireEvent.click(screen.getByRole('button', { name: 'admin.save_changes' }));
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith('/fa/admin/articles'));
    expect(screen.queryByText('admin.unsaved_changes_title')).toBeNull();

    const [, payload] = patchMock.mock.calls[0];
    expect(payload).toEqual(expect.objectContaining({
      tags: ['solar'],
      category: null,
      cover_image: null,
      status: 'draft',
      publish_date: '2026-09-01',
      translations: {
        fa: expect.objectContaining({
          title: 'عنوان ویراسته',
          slug: 'existing-article',
          short_description: 'خلاصه',
          content: 'متن',
        }),
      },
    }));
    expect(payload).not.toHaveProperty('title_fa');
    expect(payload).not.toHaveProperty('cover_image_url');
  });
});
