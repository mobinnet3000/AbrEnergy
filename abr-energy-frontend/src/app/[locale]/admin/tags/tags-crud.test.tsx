import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AdminTagsPage from './page';

const MOCK_TAGS = [
  { id: 't-1', title: 'پنل خورشیدی', slug: 'solar-panel', articles_count: 3 },
  { id: 't-2', title: 'اینورتر هیبریدی', slug: 'hybrid-inverter', articles_count: 0 },
];

const createTagMock = vi.fn().mockResolvedValue({ id: 't-3', title: 'باتری لیتیومی', slug: 'lithium-battery', articles_count: 0 });
const updateTagMock = vi.fn().mockResolvedValue({ id: 't-1', title: 'پنل‌های خورشیدی', slug: 'solar-panels', articles_count: 3 });
const deleteTagMock = vi.fn().mockResolvedValue({ success: true });

vi.mock('@/api', () => ({
  tagsApi: {
    list: vi.fn().mockImplementation(() => Promise.resolve(MOCK_TAGS)),
    create: (...args: unknown[]) => createTagMock(...args),
    update: (...args: unknown[]) => updateTagMock(...args),
    delete: (...args: unknown[]) => deleteTagMock(...args),
  },
}));

vi.mock('@tanstack/react-query', () => ({
  useQuery: ({ queryKey }: { queryKey: string[] }) => {
    if (queryKey[0] === 'admin-tags') {
      return { data: MOCK_TAGS, isLoading: false, refetch: vi.fn() };
    }
    return { data: undefined, isLoading: false };
  },
  useMutation: ({ mutationFn, onSuccess }: { mutationFn: (...args: unknown[]) => Promise<unknown>; onSuccess?: (data: unknown, variables: unknown) => void }) => ({
    mutate: (vars: unknown) => {
      mutationFn(vars).then((res) => onSuccess && onSuccess(res, vars));
    },
    isPending: false,
  }),
  useQueryClient: () => ({
    invalidateQueries: vi.fn(),
  }),
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('@/i18n', () => ({
  useLocale: () => ({
    t: (key: string) => {
      const dict: Record<string, string> = {
        'admin.tags': 'برچسب‌ها',
        'admin.create_tag': 'ایجاد برچسب',
        'admin.edit_tag': 'ویرایش برچسب',
        'admin.delete_tag': 'حذف برچسب',
        'admin.title_label': 'عنوان',
        'admin.slug': 'نامک',
        'admin.tag_articles_count': 'تعداد مقالات',
        'admin.actions': 'عملیات',
        'admin.view_articles': 'مشاهده مقالات',
        'admin.all_tags': 'همه برچسب‌ها',
        'common.search': 'جستجو',
        'common.cancel': 'انصراف',
        'common.save': 'ذخیره',
        'common.delete': 'حذف',
      };
      return dict[key] || key;
    },
    locale: 'fa' as const,
    dir: 'rtl' as const,
    isRTL: true,
  }),
}));

describe('Admin Tags Management (Phase 12.46)', () => {
  beforeEach(() => {
    createTagMock.mockClear();
    updateTagMock.mockClear();
    deleteTagMock.mockClear();
  });

  it('renders tag list with title, slug, and articles count', () => {
    render(<AdminTagsPage />);

    expect(screen.getByText('برچسب‌ها')).toBeInTheDocument();
    expect(screen.getByText('پنل خورشیدی')).toBeInTheDocument();
    expect(screen.getByText('solar-panel')).toBeInTheDocument();
    expect(screen.getByText('اینورتر هیبریدی')).toBeInTheDocument();
    expect(screen.getByText('hybrid-inverter')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('opens create dialog and submits new tag', async () => {
    render(<AdminTagsPage />);

    const createBtn = screen.getByRole('button', { name: /ایجاد برچسب/i });
    fireEvent.click(createBtn);

    // Title input in dialog
    const titleInput = screen.getByPlaceholderText(/مثلاً: انرژی خورشیدی/i);
    expect(titleInput).toBeInTheDocument();

    fireEvent.change(titleInput, { target: { value: 'باتری لیتیومی' } });

    const saveBtn = screen.getByRole('button', { name: /ذخیره/i });
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(createTagMock).toHaveBeenCalledWith({
        title: 'باتری لیتیومی',
        slug: undefined,
      });
    });
  });

  it('links to related articles with search query', () => {
    render(<AdminTagsPage />);

    const articleLinks = screen.getAllByRole('link', { name: /مشاهده مقالات/i });
    expect(articleLinks.length).toBeGreaterThan(0);
    expect(articleLinks[0]).toHaveAttribute('href', expect.stringContaining('/admin/articles?search='));
  });

  it('triggers delete flow when delete button is clicked', async () => {
    render(<AdminTagsPage />);

    const deleteBtns = screen.getAllByTitle('حذف برچسب');
    fireEvent.click(deleteBtns[0]);

    // Confirmation dialog appears
    const confirmBtn = screen.getByRole('button', { name: /حذف/i });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(deleteTagMock).toHaveBeenCalledWith('t-1');
    });
  });
});
