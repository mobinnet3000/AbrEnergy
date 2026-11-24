'use client';
import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { articleCategoriesApi } from '@/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import { Plus, Edit, Trash2, Search, Globe } from 'lucide-react';
import { useLocale } from '@/i18n';

type LangCode = 'fa' | 'en' | 'ar';

interface CategoryTranslationForm {
  title: string;
  slug: string;
  description: string;
  meta_title: string;
  meta_description: string;
}

interface CategoryFormData {
  id?: string;
  parent: string | null;
  is_active: boolean;
  translations: Record<LangCode, CategoryTranslationForm>;
}

const LANGUAGES: Array<{ code: LangCode; label: string; dir: 'rtl' | 'ltr' }> = [
  { code: 'fa', label: 'فارسی (FA)', dir: 'rtl' },
  { code: 'en', label: 'English (EN)', dir: 'ltr' },
  { code: 'ar', label: 'العربية (AR)', dir: 'rtl' },
];

function emptyTranslations(): Record<LangCode, CategoryTranslationForm> {
  return {
    fa: { title: '', slug: '', description: '', meta_title: '', meta_description: '' },
    en: { title: '', slug: '', description: '', meta_title: '', meta_description: '' },
    ar: { title: '', slug: '', description: '', meta_title: '', meta_description: '' },
  };
}

export default function AdminCategoriesPage() {
  const { t } = useLocale();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [activeLang, setActiveLang] = useState<LangCode>('fa');
  const [editingCategory, setEditingCategory] = useState<CategoryFormData | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin-article-categories'],
    queryFn: () => articleCategoriesApi.list(),
  });

  const categories = useMemo(() => {
    return Array.isArray(data?.results) ? data.results : Array.isArray(data) ? data : [];
  }, [data]);

  const filteredCategories = useMemo(() => {
    return categories.filter((c: Record<string, unknown>) => {
      const title = String(c.title || '').toLowerCase();
      const slug = String(c.slug || '').toLowerCase();
      const matchesSearch = title.includes(search.toLowerCase()) || slug.includes(search.toLowerCase());
      if (!matchesSearch) return false;
      if (activeFilter === 'active') return c.is_active === true;
      if (activeFilter === 'inactive') return c.is_active === false;
      return true;
    });
  }, [categories, search, activeFilter]);

  const saveMutation = useMutation({
    mutationFn: async (formData: CategoryFormData) => {
      const payload: Record<string, unknown> = {
        title: formData.translations.fa.title.trim(),
        slug: formData.translations.fa.slug.trim(),
        description: formData.translations.fa.description,
        meta_title: formData.translations.fa.meta_title,
        meta_description: formData.translations.fa.meta_description,
        parent: formData.parent,
        is_active: formData.is_active,
        translations: {
          fa: {
            title: formData.translations.fa.title.trim(),
            ...(formData.translations.fa.slug.trim() ? { slug: formData.translations.fa.slug.trim() } : {}),
            description: formData.translations.fa.description,
            meta_title: formData.translations.fa.meta_title,
            meta_description: formData.translations.fa.meta_description,
          },
          ...(formData.translations.en.title.trim()
            ? {
                en: {
                  title: formData.translations.en.title.trim(),
                  ...(formData.translations.en.slug.trim() ? { slug: formData.translations.en.slug.trim() } : {}),
                  description: formData.translations.en.description,
                  meta_title: formData.translations.en.meta_title,
                  meta_description: formData.translations.en.meta_description,
                },
              }
            : {}),
          ...(formData.translations.ar.title.trim()
            ? {
                ar: {
                  title: formData.translations.ar.title.trim(),
                  ...(formData.translations.ar.slug.trim() ? { slug: formData.translations.ar.slug.trim() } : {}),
                  description: formData.translations.ar.description,
                  meta_title: formData.translations.ar.meta_title,
                  meta_description: formData.translations.ar.meta_description,
                },
              }
            : {}),
        },
      };

      if (formData.id) {
        return articleCategoriesApi.update(formData.id, payload);
      } else {
        return articleCategoriesApi.create(payload);
      }
    },
    onSuccess: () => {
      toast.success(editingCategory?.id ? t('admin.category_updated') : t('admin.category_created'));
      setIsDialogOpen(false);
      setEditingCategory(null);
      queryClient.invalidateQueries({ queryKey: ['admin-article-categories'] });
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    },
    onError: () => {
      toast.error(t('admin.category_save_failed'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => articleCategoriesApi.delete(id),
    onSuccess: () => {
      toast.success(t('admin.category_deleted'));
      setDeleteTargetId(null);
      queryClient.invalidateQueries({ queryKey: ['admin-article-categories'] });
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    },
    onError: () => {
      toast.error(t('admin.category_save_failed'));
    },
  });

  const handleOpenCreate = () => {
    setEditingCategory({
      parent: null,
      is_active: true,
      translations: emptyTranslations(),
    });
    setActiveLang('fa');
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (c: Record<string, unknown>) => {
    const rawTranslations = (c.translations as Record<string, Record<string, string>>) || {};
    const tr = emptyTranslations();

    // Hydrate FA
    tr.fa = {
      title: (rawTranslations.fa?.title as string) || (c.title as string) || '',
      slug: (rawTranslations.fa?.slug as string) || (c.slug as string) || '',
      description: (rawTranslations.fa?.description as string) || (c.description as string) || '',
      meta_title: (rawTranslations.fa?.meta_title as string) || (c.meta_title as string) || '',
      meta_description: (rawTranslations.fa?.meta_description as string) || (c.meta_description as string) || '',
    };

    // Hydrate EN
    if (rawTranslations.en) {
      tr.en = {
        title: rawTranslations.en.title || '',
        slug: rawTranslations.en.slug || '',
        description: rawTranslations.en.description || '',
        meta_title: rawTranslations.en.meta_title || '',
        meta_description: rawTranslations.en.meta_description || '',
      };
    }

    // Hydrate AR
    if (rawTranslations.ar) {
      tr.ar = {
        title: rawTranslations.ar.title || '',
        slug: rawTranslations.ar.slug || '',
        description: rawTranslations.ar.description || '',
        meta_title: rawTranslations.ar.meta_title || '',
        meta_description: rawTranslations.ar.meta_description || '',
      };
    }

    setEditingCategory({
      id: c.id as string,
      parent: (c.parent as string | null) || null,
      is_active: c.is_active !== false,
      translations: tr,
    });
    setActiveLang('fa');
    setIsDialogOpen(true);
  };

  const updateTranslationField = (lang: LangCode, field: keyof CategoryTranslationForm, value: string) => {
    if (!editingCategory) return;
    setEditingCategory({
      ...editingCategory,
      translations: {
        ...editingCategory.translations,
        [lang]: {
          ...editingCategory.translations[lang],
          [field]: value,
        },
      },
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;
    if (!editingCategory.translations.fa.title.trim()) {
      toast.error(t('admin.required_field'));
      return;
    }
    saveMutation.mutate(editingCategory);
  };

  const completion = useMemo(() => {
    if (!editingCategory) return { fa: false, en: false, ar: false };
    return {
      fa: !!editingCategory.translations.fa.title.trim(),
      en: !!editingCategory.translations.en.title.trim(),
      ar: !!editingCategory.translations.ar.title.trim(),
    };
  }, [editingCategory]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.categories')}
        description={t('admin.article_categories') || 'مدیریت و دسته‌بندی مقالات و محتوای آموزشی'}
      >
        <Button onClick={handleOpenCreate} className="gap-2">
          <Plus className="h-4 w-4" />
          {t('admin.create_category')}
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
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Select value={activeFilter} onValueChange={(v: 'all' | 'active' | 'inactive' | null) => v && setActiveFilter(v)}>
            <SelectTrigger className="w-full sm:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('common.all')}</SelectItem>
              <SelectItem value="active">{t('admin.active')}</SelectItem>
              <SelectItem value="inactive">{t('admin.inactive')}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <PageLoading />
      ) : filteredCategories.length === 0 ? (
        <EmptyState
          title={t('admin.no_categories')}
          message={search ? (t('admin.no_results_found') || 'نتیجه‌ای یافت نشد') : (t('admin.no_categories_desc') || 'هنوز دسته‌بندی ایجاد نشده است.')}
          action={
            !search
              ? {
                  label: t('admin.create_category'),
                  onClick: handleOpenCreate,
                }
              : undefined
          }
        />
      ) : (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-medium">
              {t('admin.all_categories')} ({filteredCategories.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/30 text-start">
                    <th className="py-3 px-4 font-semibold">{t('admin.title_label')}</th>
                    <th className="py-3 px-4 font-semibold">{t('admin.slug')}</th>
                    <th className="py-3 px-4 font-semibold">{t('admin.languages') || 'زبان‌ها'}</th>
                    <th className="py-3 px-4 font-semibold">{t('admin.status')}</th>
                    <th className="py-3 px-4 font-semibold text-end">{t('admin.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredCategories.map((item: Record<string, unknown>) => {
                    const trMap = (item.translations as Record<string, Record<string, string>>) || {};
                    const hasFa = true;
                    const hasEn = !!trMap.en?.title;
                    const hasAr = !!trMap.ar?.title;

                    return (
                      <tr key={item.id as string} className="hover:bg-muted/40 transition-colors">
                        <td className="py-3 px-4 font-medium">
                          <div className="flex items-center gap-2">
                            <span>{item.title as string}</span>
                            {Boolean(item.parent) && (
                              <span className="text-xs text-muted-foreground font-normal">
                                ({t('admin.child_category') || 'زیرمجموعه'})
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-muted-foreground">
                          {item.slug as string}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            <Badge variant={hasFa ? 'default' : 'secondary'} className="text-[10px] px-1.5 py-0 h-4">
                              FA
                            </Badge>
                            <Badge variant={hasEn ? 'default' : 'outline'} className="text-[10px] px-1.5 py-0 h-4">
                              EN
                            </Badge>
                            <Badge variant={hasAr ? 'default' : 'outline'} className="text-[10px] px-1.5 py-0 h-4">
                              AR
                            </Badge>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant={item.is_active ? 'default' : 'secondary'}>
                            {t(item.is_active ? 'admin.active' : 'admin.inactive')}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-end">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleOpenEdit(item)}
                              className="h-8 w-8 p-0"
                              title={t('admin.edit')}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeleteTargetId(item.id as string)}
                              className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                              title={t('admin.delete')}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Multilingual Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5 text-primary" />
              {editingCategory?.id ? t('admin.edit_category') : t('admin.create_category')}
            </DialogTitle>
          </DialogHeader>

          {editingCategory && (
            <form onSubmit={handleSave} className="space-y-5">
              <Tabs value={activeLang} onValueChange={(v) => setActiveLang(v as LangCode)} className="w-full">
                <TabsList className="grid w-full grid-cols-3 mb-4">
                  {LANGUAGES.map((lang) => (
                    <TabsTrigger key={lang.code} value={lang.code} className="flex items-center gap-2">
                      <span>{lang.label}</span>
                      <Badge
                        variant={completion[lang.code] ? 'default' : 'secondary'}
                        className="text-[10px] px-1.5 py-0 h-4"
                      >
                        {completion[lang.code] ? t('common.complete') || 'کامل' : t('common.missing') || 'بدون ترجمه'}
                      </Badge>
                    </TabsTrigger>
                  ))}
                </TabsList>

                {LANGUAGES.map((lang) => {
                  const loc = editingCategory.translations[lang.code];
                  const isFa = lang.code === 'fa';
                  return (
                    <TabsContent key={lang.code} value={lang.code} className="space-y-4 mt-0">
                      <div>
                        <label className="text-sm font-medium mb-1 block">
                          {t('admin.title_label')} ({lang.label}) {isFa ? '*' : ''}
                        </label>
                        <Input
                          value={loc.title}
                          onChange={(e) => updateTranslationField(lang.code, 'title', e.target.value)}
                          dir={lang.dir}
                          placeholder={isFa ? 'نام دسته‌بندی...' : `Category name in ${lang.label}...`}
                          required={isFa}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-1 block">
                          {t('admin.slug')} ({lang.label})
                        </label>
                        <Input
                          value={loc.slug}
                          onChange={(e) => updateTranslationField(lang.code, 'slug', e.target.value)}
                          dir="ltr"
                          placeholder="category-slug"
                        />
                        <p className="text-xs text-muted-foreground mt-1">{t('admin.slug_hint')}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-1 block">
                          {t('admin.description')} ({lang.label})
                        </label>
                        <Textarea
                          value={loc.description}
                          onChange={(e) => updateTranslationField(lang.code, 'description', e.target.value)}
                          dir={lang.dir}
                          rows={3}
                          placeholder={isFa ? 'توضیحات دسته‌بندی...' : `Description in ${lang.label}...`}
                        />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-border">
                        <div>
                          <label className="text-sm font-medium mb-1 block">
                            {t('admin.seo_title')} ({lang.label})
                          </label>
                          <Input
                            value={loc.meta_title}
                            onChange={(e) => updateTranslationField(lang.code, 'meta_title', e.target.value)}
                            dir={lang.dir}
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium mb-1 block">
                            {t('admin.seo_description')} ({lang.label})
                          </label>
                          <Input
                            value={loc.meta_description}
                            onChange={(e) => updateTranslationField(lang.code, 'meta_description', e.target.value)}
                            dir={lang.dir}
                          />
                        </div>
                      </div>
                    </TabsContent>
                  );
                })}
              </Tabs>

              {/* Shared Metadata */}
              <div className="pt-4 border-t border-border space-y-4">
                <div>
                  <label className="text-sm font-medium mb-1 block">{t('admin.parent_category') || 'دسته‌بندی والد'}</label>
                  <Select
                    value={editingCategory.parent || 'none'}
                    onValueChange={(val: string | null) =>
                      setEditingCategory({
                        ...editingCategory,
                        parent: val === 'none' ? null : val,
                      })
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder={t('admin.select_parent') || 'انتخاب دسته‌بندی والد (اختیاری)'} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">{t('admin.none') || 'بدون والد (سطح اول)'}</SelectItem>
                      {categories
                        .filter((c: Record<string, unknown>) => c.id !== editingCategory.id)
                        .map((c: Record<string, unknown>) => (
                          <SelectItem key={c.id as string} value={c.id as string}>
                            {c.title as string}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">{t('admin.is_active')}</label>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={editingCategory.is_active}
                    onClick={() =>
                      setEditingCategory({
                        ...editingCategory,
                        is_active: !editingCategory.is_active,
                      })
                    }
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                      editingCategory.is_active ? 'bg-primary' : 'bg-input'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                        editingCategory.is_active ? 'translate-x-4' : 'translate-x-0.5'
                      }`}
                      style={{
                        transform: editingCategory.is_active ? 'translateX(1rem)' : 'translateX(0.125rem)',
                      }}
                    />
                  </button>
                </div>
              </div>

              <DialogFooter className="gap-2 sm:gap-0">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  {t('common.cancel')}
                </Button>
                <Button type="submit" disabled={saveMutation.isPending}>
                  {saveMutation.isPending ? t('common.saving') : t('common.save')}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={!!deleteTargetId}
        onOpenChange={(open) => !open && setDeleteTargetId(null)}
        title={t('admin.confirm_delete')}
        description={t('admin.confirm_delete_category') || 'آیا از حذف این دسته‌بندی اطمینان دارید؟ این عملیات قابل بازگشت نیست.'}
        confirmText={t('admin.delete')}
        cancelText={t('common.cancel')}
        onConfirm={() => {
          if (deleteTargetId) {
            deleteMutation.mutate(deleteTargetId);
          }
        }}
        variant="destructive"
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
