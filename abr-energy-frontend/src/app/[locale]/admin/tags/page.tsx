'use client';

import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tagsApi } from '@/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { PageHeader, PageLoading, EmptyState } from '@/components/shared';
import { toast } from 'sonner';
import { Plus, Edit, Trash2, Search, Tag as TagIcon, FileText, ExternalLink } from 'lucide-react';
import { useLocale } from '@/i18n';

import { LocalizedLink } from '@/i18n/localized-link';
interface TagItem {
  id: string;
  title: string;
  slug: string;
  articles_count?: number;
}

export default function AdminTagsPage() {
  const { t, locale } = useLocale();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTag, setEditingTag] = useState<TagItem | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formSlug, setFormSlug] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<TagItem | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-tags'],
    queryFn: () => tagsApi.list(),
  });

  const rawItems: TagItem[] = useMemo(() => {
    if (!data) return [];
    if (Array.isArray(data.results)) return data.results;
    if (Array.isArray(data)) return data;
    return [];
  }, [data]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rawItems;
    return rawItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        (item.slug && item.slug.toLowerCase().includes(q)),
    );
  }, [rawItems, search]);

  const saveMutation = useMutation({
    mutationFn: async ({ id, title, slug }: { id?: string; title: string; slug?: string }) => {
      if (id) {
        return tagsApi.update(id, { title, slug: slug?.trim() || undefined });
      }
      return tagsApi.create({ title, slug: slug?.trim() || undefined });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin-tags'] });
      toast.success(variables.id ? t('admin.tag_updated') : t('admin.tag_created'));
      setDialogOpen(false);
      setEditingTag(null);
      setFormTitle('');
      setFormSlug('');
    },
    onError: (err: unknown) => {
      const msg = err && typeof err === 'object' && 'response' in err
        ? JSON.stringify((err as { response?: { data?: unknown } }).response?.data)
        : t('admin.failed_save');
      toast.error(msg);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => tagsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tags'] });
      toast.success(t('admin.tag_deleted'));
      setDeleteTarget(null);
    },
    onError: () => {
      toast.error(t('admin.failed_delete') || 'خطا در حذف برچسب');
    },
  });

  const handleOpenCreate = () => {
    setEditingTag(null);
    setFormTitle('');
    setFormSlug('');
    setDialogOpen(true);
  };

  const handleOpenEdit = (tag: TagItem) => {
    setEditingTag(tag);
    setFormTitle(tag.title);
    setFormSlug(tag.slug || '');
    setDialogOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      toast.error(t('admin.required_field') || 'عنوان برچسب الزامی است');
      return;
    }
    saveMutation.mutate({
      id: editingTag?.id,
      title: formTitle.trim(),
      slug: formSlug.trim() || undefined,
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.tags')}
        description={locale === 'fa' ? 'مدیریت برچسب‌های مقالات، اتصال به محتوا و بهینه‌سازی کلمات کلیدی' : 'Manage article tags and taxonomy'}
      >
        <Button onClick={handleOpenCreate} className="gap-2">
          <Plus className="h-4 w-4" />
          {t('admin.create_tag')}
        </Button>
      </PageHeader>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-72">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t('common.search')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="ps-9"
          />
        </div>
      </div>

      {isLoading ? (
        <PageLoading />
      ) : filteredItems.length === 0 ? (
        <EmptyState
          title={t('admin.no_tags')}
          message={search ? (t('admin.no_results_found') || 'نتیجه‌ای یافت نشد') : (locale === 'fa' ? 'هنوز برچسبی ایجاد نشده است. برای اتصال به مقالات، برچسب جدید اضافه کنید.' : 'No tags created yet.')}
          action={
            !search
              ? {
                  label: t('admin.create_tag'),
                  onClick: handleOpenCreate,
                }
              : undefined
          }
        />
      ) : (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-medium flex items-center justify-between">
              <span>{t('admin.all_tags')} ({filteredItems.length})</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/40 text-muted-foreground">
                    <th className="py-3 px-4 text-start font-medium">{t('admin.title_label')}</th>
                    <th className="py-3 px-4 text-start font-medium">{t('admin.slug')}</th>
                    <th className="py-3 px-4 text-center font-medium">{t('admin.tag_articles_count')}</th>
                    <th className="py-3 px-4 text-end font-medium">{t('admin.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredItems.map((item) => (
                    <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4 font-medium">
                        <div className="flex items-center gap-2">
                          <TagIcon className="h-4 w-4 text-primary shrink-0" />
                          <span>{item.title}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground font-mono text-xs">
                        <Badge variant="outline" className="font-normal">
                          {item.slug}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <LocalizedLink
                          href={`/admin/articles?search=${encodeURIComponent(item.title)}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                          title={t('admin.view_articles')}
                        >
                          <FileText className="h-3.5 w-3.5" />
                          <span>{item.articles_count ?? 0}</span>
                          <span className="text-[11px]">{locale === 'fa' ? 'مقاله' : 'articles'}</span>
                        </LocalizedLink>
                      </td>
                      <td className="py-3 px-4 text-end">
                        <div className="flex items-center justify-end gap-1">
                          <LocalizedLink
                            href={`/admin/articles?search=${encodeURIComponent(item.title)}`}
                            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md text-xs font-medium hover:bg-accent hover:text-accent-foreground transition-colors"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">{t('admin.view_articles')}</span>
                          </LocalizedLink>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleOpenEdit(item)}
                            title={t('admin.edit_tag')}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => setDeleteTarget(item)}
                            title={t('admin.delete_tag')}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleSave}>
            <DialogHeader>
              <DialogTitle>
                {editingTag ? t('admin.edit_tag') : t('admin.create_tag')}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">{t('admin.title_label')} *</label>
                <Input
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder={locale === 'fa' ? 'مثلاً: انرژی خورشیدی' : 'e.g. Solar Energy'}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium">{t('admin.slug')}</label>
                <Input
                  value={formSlug}
                  onChange={(e) => setFormSlug(e.target.value)}
                  placeholder={locale === 'fa' ? 'اختیاری (خودکار تولید می‌شود)' : 'optional (auto-generated)'}
                  dir="ltr"
                  className="font-mono text-xs"
                />
                <p className="text-[11px] text-muted-foreground">
                  {locale === 'fa'
                    ? 'در صورت خالی گذاشتن، نامک به طور خودکار از عنوان تولید می‌شود.'
                    : 'If empty, slug is generated automatically from the title.'}
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={saveMutation.isPending}
              >
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? t('common.saving') : t('common.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={t('admin.delete_tag')}
        description={`${t('admin.delete_tag_confirm')} (${deleteTarget?.title || ''})`}
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
        variant="destructive"
        onConfirm={() => {
          if (deleteTarget) {
            deleteMutation.mutate(deleteTarget.id);
          }
        }}
      />
    </div>
  );
}
