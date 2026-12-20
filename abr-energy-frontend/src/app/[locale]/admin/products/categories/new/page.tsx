'use client';
import { useState, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/shared';
import { RichTextEditor } from '@/components/shared/rich-text-editor';
import { MediaUpload } from '@/components/shared/media-upload';
import { ChooseMediaButton } from '@/components/shared/media-picker-dialog';
import { useCreateAdminProductCategory, useUpdateAdminProductCategory, useAdminProductCategories } from '@/hooks/use-api';
import { useDirtyNavigationGuard } from '@/hooks/use-dirty-navigation-guard';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { flattenNormalizedError, normalizeApiError, summarizeNormalizedError } from '@/lib/api-errors';
import { useLocale } from '@/i18n';
import type { ProductCategoryWritePayload } from '@/types';

import { LocalizedLink, localizeHref } from '@/i18n/localized-link';
const ROBOT_OPTIONS = [
  { value: 'index_follow', label: 'Index, Follow' },
  { value: 'noindex_follow', label: 'No Index, Follow' },
  { value: 'index_nofollow', label: 'Index, No Follow' },
  { value: 'noindex_nofollow', label: 'No Index, No Follow' },
];

interface CategoryTranslationFields {
  title: string;
  slug: string;
  description: string;
  content: string;
}

type CategoryTranslationMap = Record<'fa' | 'en' | 'ar', CategoryTranslationFields>;

const LANGUAGES = [
  { code: 'fa', label: 'فارسی', dir: 'rtl' },
  { code: 'en', label: 'English', dir: 'ltr' },
  { code: 'ar', label: 'العربية', dir: 'rtl' },
] as const;
type LangCode = (typeof LANGUAGES)[number]['code'];

interface FormState {
  title: string;
  slug: string;
  description: string;
  content: string;
  translations: CategoryTranslationMap;
  parent: string;
  sort_order: number;
  is_active: boolean;
  is_featured: boolean;
  cover_id: string;
  cover_url: string;
  seo_title: string;
  seo_description: string;
  canonical_url: string;
  robots: string;
  og_title: string;
  og_description: string;
  og_image_id: string;
  og_image_url: string;
}

const emptyTranslations: CategoryTranslationMap = {
  fa: { title: '', slug: '', description: '', content: '' },
  en: { title: '', slug: '', description: '', content: '' },
  ar: { title: '', slug: '', description: '', content: '' },
};

const emptyForm: FormState = {
  title: '', slug: '', description: '', content: '',
  translations: emptyTranslations,
  parent: '', sort_order: 0,
  is_active: true, is_featured: false, cover_id: '', cover_url: '',
  seo_title: '', seo_description: '', canonical_url: '', robots: 'index_follow',
  og_title: '', og_description: '', og_image_id: '', og_image_url: '',
};

export default function NewCategoryPage() {
  const {t, locale } = useLocale();
  const router = useRouter();
  const search = useSearchParams();
  const createMut = useCreateAdminProductCategory();
  const updateMut = useUpdateAdminProductCategory();
  const { data: parentData } = useAdminProductCategories({ page_size: '100' });

  const parents: Array<{ id: string; title: string; parent: string | null }> = useMemo(() => {
    const list = Array.isArray(parentData?.results) ? parentData.results : Array.isArray(parentData) ? parentData : [];
    return list.filter((r: { parent: string | null }) => !r.parent);
  }, [parentData]);

  const [form, setForm] = useState<FormState>(() => ({
    ...emptyForm,
    parent: search.get('parent') || '',
  }));
  const [dirty, setDirty] = useState(false);
  const [activeLang, setActiveLang] = useState<LangCode>('fa');

  const set = <K extends keyof FormState>(key: K, val: FormState[K]) => {
    setForm((p) => {
      const patch: Partial<FormState> = { [key]: val };
      if (key === 'title' || key === 'slug' || key === 'description' || key === 'content') {
        patch.translations = {
          ...p.translations,
          fa: { ...p.translations.fa, [key]: val as string },
        };
      }
      return { ...p, ...patch };
    });
    setDirty(true);
  };

  const setTransField = (lang: LangCode, field: keyof CategoryTranslationFields, value: string) => {
    setForm((p) => {
      const updatedLang = { ...p.translations[lang], [field]: value };
      const updatedTr = { ...p.translations, [lang]: updatedLang };
      const patch: Partial<FormState> = { translations: updatedTr };
      if (lang === 'fa') {
        (patch as Record<string, unknown>)[field] = value;
      }
      return { ...p, ...patch };
    });
    setDirty(true);
  };

  const completion = useMemo(() => {
    const tr = form.translations;
    return {
      fa: !!(tr?.fa?.title && tr.fa.title.trim()),
      en: !!(tr?.en?.title && tr.en.title.trim()),
      ar: !!(tr?.ar?.title && tr.ar.title.trim()),
    };
  }, [form.translations]);

  // Phase 8.5 (BUG-06) — normalized save-error summary (inline + toast).
  // Separate state: error branches never touch the form, so failed saves
  // keep the form dirty by construction.
  const [saveErrors, setSaveErrors] = useState<string[]>([]);

  // Phase 8.3 — dirty navigation guard over the EXISTING `dirty` latch:
  // beforeunload (only while dirty) + confirmation for Back-link and Cancel.
  // Save-success navigation runs directly (the created entity is persisted).
  const guard = useDirtyNavigationGuard({ isDirty: dirty });
  const backHref = localizeHref('/admin/products/categories', locale);

  // Phase 9.1 — Save & Continue: after the first successful continue the
  // editor keeps operating on the persisted category (real server id), so
  // later saves update that entity instead of creating duplicates.
  const [createdId, setCreatedId] = useState<string | null>(null);
  const isPending = createMut.isPending || updateMut.isPending;

  const buildPayload = (): ProductCategoryWritePayload => {
    const translationsPayload: ProductCategoryWritePayload['translations'] = {};
    for (const locale of ['fa', 'en', 'ar'] as const) {
      const loc = form.translations?.[locale];
      const title = (loc?.title ?? (locale === 'fa' ? form.title : '')).trim();
      const slug = (loc?.slug ?? (locale === 'fa' ? form.slug : '')).trim();
      const desc = loc?.description ?? (locale === 'fa' ? form.description : '');
      const content = loc?.content ?? (locale === 'fa' ? form.content : '');
      if (locale === 'fa' || title || slug || desc || content) {
        translationsPayload[locale] = {
          title: title || (locale === 'fa' ? form.title.trim() : ''),
          ...(slug ? { slug } : {}),
          description: desc,
          content: content,
        };
      }
    }
    return {
      translations: translationsPayload,
      slug: form.slug || form.title.trim(),
      parent: form.parent || null,
      sort_order: form.sort_order,
      is_active: form.is_active,
      is_featured: form.is_featured,
      cover: form.cover_id || null,
      seo_title: form.seo_title,
      seo_description: form.seo_description,
      canonical_url: form.canonical_url,
      robots: form.robots,
      og_title: form.og_title,
      og_description: form.og_description,
      og_image: form.og_image_id || null,
    };
  };

  // Phase 8.5 (BUG-06): one shared normalization path. Nested backend
  // errors surface with field context instead of a bare generic toast.
  const handleSaveError = (err: unknown) => {
    const normalized = normalizeApiError(err);
    if (normalized.kind === 'permission') {
      toast.error(t('admin.permission_denied'));
      setSaveErrors(flattenNormalizedError(normalized));
      return;
    }
    if (normalized.kind === 'network' || normalized.kind === 'server') {
      toast.error(t('admin.server_connection_failed'));
      setSaveErrors([]);
      return;
    }
    const details = flattenNormalizedError(normalized).slice(0, 8);
    setSaveErrors(details);
    toast.error(summarizeNormalizedError(normalized) ?? t('admin.category_save_failed'));
  };

  const submitWithMode = (mode: 'save' | 'continue') => {
    if (!form.title.trim()) {
      toast.error(t('admin.required_field'));
      return;
    }
    setSaveErrors([]);
    // Already persisted via an earlier Save & Continue: every later save
    // (save or continue) updates the same entity — never a duplicate.
    if (createdId) {
      updateMut.mutate(
        { id: createdId, data: buildPayload() },
        {
          onSuccess: () => {
            toast.success(t('admin.category_updated'));
            setDirty(false);
            if (mode === 'save') router.push(localizeHref('/admin/products/categories', locale));
          },
          onError: handleSaveError,
        },
      );
      return;
    }
    createMut.mutate(buildPayload(), {
      onSuccess: (created: unknown) => {
        const id = (created as { id?: string } | null | undefined)?.id;
        if (mode === 'continue' && id) {
          setCreatedId(id);
          setDirty(false);
          toast.success(t('admin.category_created'));
          return;
        }
        toast.success(t('admin.category_created'));
        router.push(localizeHref('/admin/products/categories', locale));
      },
      onError: handleSaveError,
    });
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitWithMode('save');
  };

  return (
    <div>
      <LocalizedLink
        href="/admin/products/categories"
        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-6"
        onClick={(e) => guard.guardLinkClick(e, backHref, () => router.push(backHref))}
      >
        <ArrowLeft className="h-4 w-4 ms-0 me-2" />{t('admin.back_to_categories')}
      </LocalizedLink>
      <PageHeader title={t('admin.create_category')} description={t('admin.main_info')} />

      {/* Phase 8.5 (BUG-06) — normalized save errors with field context.
          Plain text list (never color-only, `role="alert"`); rendering it
          never touches the form, so failed saves stay dirty for retry. */}
      {saveErrors.length > 0 && (
        <div
          id="cms-form-errors"
          role="alert"
          className="mb-6 rounded-lg border border-destructive/40 bg-destructive/5 p-3"
        >
          <p className="text-sm font-semibold">{t('admin.form_errors_present')}</p>
          <ul className="mt-1 space-y-1 text-sm text-destructive">
            {saveErrors.map((message, i) => (
              <li key={i}>{message}</li>
            ))}
          </ul>
        </div>
      )}

      <form onSubmit={onSubmit}>
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-6 items-start">
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle>{t('admin.main_info')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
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
                  const loc = form.translations?.[lang.code] ?? {
                    title: lang.code === 'fa' ? form.title : '',
                    slug: lang.code === 'fa' ? form.slug : '',
                    description: lang.code === 'fa' ? form.description : '',
                    content: lang.code === 'fa' ? form.content : '',
                  };
                  const isFa = lang.code === 'fa';
                  return (
                    <TabsContent key={lang.code} value={lang.code} className="space-y-4 mt-0">
                      <div>
                        <label className="text-sm font-medium mb-1 block">
                          {t('admin.title_label')} ({lang.label}) {isFa ? '*' : ''}
                        </label>
                        <Input
                          value={loc.title}
                          onChange={(e) => setTransField(lang.code, 'title', e.target.value)}
                          dir={lang.dir}
                          placeholder={isFa ? 'نام دسته‌بندی...' : `Category title in ${lang.label}...`}
                          aria-invalid={isFa && saveErrors.length > 0}
                          aria-describedby={isFa && saveErrors.length > 0 ? 'cms-form-errors' : undefined}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-1 block">
                          {t('admin.slug')} ({lang.label})
                        </label>
                        <Input
                          value={loc.slug}
                          onChange={(e) => setTransField(lang.code, 'slug', e.target.value)}
                          dir="ltr"
                          placeholder="category-slug"
                        />
                        <p className="text-xs text-muted-foreground mt-1">{t('admin.slug_hint')}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-1 block">
                          {t('admin.short_description')} ({lang.label})
                        </label>
                        <Textarea
                          value={loc.description}
                          onChange={(e) => setTransField(lang.code, 'description', e.target.value)}
                          dir={lang.dir}
                          rows={2}
                          placeholder={isFa ? 'توضیح کوتاه...' : `Short description in ${lang.label}...`}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-1 block">
                          {t('admin.content')} ({lang.label})
                        </label>
                        <RichTextEditor
                          content={loc.content}
                          onChange={(html) => setTransField(lang.code, 'content', html)}
                          dir={lang.dir}
                          placeholder={`Content in ${lang.label}...`}
                        />
                      </div>
                    </TabsContent>
                  );
                })}
              </Tabs>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>{t('admin.seo_section')}</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-1 block">{t('admin.seo_title')}</label>
                <Input value={form.seo_title} onChange={(e) => set('seo_title', e.target.value)} dir="auto" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">{t('admin.seo_description')}</label>
                <Textarea value={form.seo_description} onChange={(e) => set('seo_description', e.target.value)} dir="auto" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">{t('admin.canonical_url')}</label>
                <Input value={form.canonical_url} onChange={(e) => set('canonical_url', e.target.value)} dir="ltr" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">{t('admin.robots')}</label>
                <Select value={form.robots} onValueChange={(v: string | null) => v && set('robots', v)}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ROBOT_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">{t('admin.og_title')}</label>
                <Input value={form.og_title} onChange={(e) => set('og_title', e.target.value)} dir="auto" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">{t('admin.og_description')}</label>
                <Textarea value={form.og_description} onChange={(e) => set('og_description', e.target.value)} dir="auto" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">{t('admin.og_image')}</label>
                <div className="flex items-start gap-2 flex-wrap">
                  <MediaUpload
                    key={form.og_image_url}
                    onUpload={(url, fid) => { set('og_image_url', url); set('og_image_id', fid || ''); }}
                    currentImage={form.og_image_url}
                    label={t('admin.og_image')}
                  />
                  <ChooseMediaButton
                    mode="image"
                    onSelect={(picked) => {
                      const first = picked[0];
                      if (!first) return;
                      set('og_image_url', first.url);
                      set('og_image_id', first.id);
                    }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        <aside className="space-y-6">
          <Card>
            <CardHeader><CardTitle>{t('admin.status')}</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">{t('admin.is_active')}</label>
                <button type="button" role="switch" aria-checked={form.is_active}
                  onClick={() => set('is_active', !form.is_active)}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${form.is_active ? 'bg-primary' : 'bg-input'}`}>
                  <span className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${form.is_active ? 'translate-x-4 rtl:-translate-x-4' : 'translate-x-0.5 rtl:-translate-x-0.5'}`} />
                </button>
              </div>
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">{t('admin.is_featured')}</label>
                <button type="button" role="switch" aria-checked={form.is_featured}
                  onClick={() => set('is_featured', !form.is_featured)}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${form.is_featured ? 'bg-primary' : 'bg-input'}`}>
                  <span className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${form.is_featured ? 'translate-x-4 rtl:-translate-x-4' : 'translate-x-0.5 rtl:-translate-x-0.5'}`} />
                </button>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">{t('admin.sort_order')}</label>
                <Input type="number" value={form.sort_order} onChange={(e) => set('sort_order', Number(e.target.value))} min={0} />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">{t('admin.parent_category')}</label>
                <Select value={form.parent || 'none'} onValueChange={(v: string | null) => set('parent', v === 'none' ? '' : (v || ''))}>
                  <SelectTrigger className="w-full"><SelectValue placeholder={t('admin.parent_category')} /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{t('admin.no_parent')}</SelectItem>
                    {parents.map((p) => <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>{t('admin.cover')}</CardTitle></CardHeader>
            <CardContent>
              <div className="flex items-start gap-2 flex-wrap">
                <MediaUpload
                  key={form.cover_url}
                  onUpload={(url, fid) => { set('cover_url', url); set('cover_id', fid || ''); }}
                  currentImage={form.cover_url}
                  label={t('admin.cover')}
                />
                <ChooseMediaButton
                  mode="image"
                  onSelect={(picked) => {
                    const first = picked[0];
                    if (!first) return;
                    set('cover_url', first.url);
                    set('cover_id', first.id);
                  }}
                />
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
      <div className="sticky bottom-0 bg-background/95 backdrop-blur border-t py-4 mt-6 -mx-4 md:-mx-8 px-4 md:px-8 flex justify-end gap-3 z-10">
        <Button type="button" variant="outline" onClick={() => guard.requestNavigation(backHref, () => router.push(backHref))}>{t('common.cancel')}</Button>
        <Button type="button" variant="outline" disabled={isPending} onClick={() => submitWithMode('continue')}>
          {isPending && <Loader2 className="h-4 w-4 animate-spin me-1" />}
          {t('admin.save_continue')}
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader2 className="h-4 w-4 animate-spin me-1" />}
          {t('admin.save')}
        </Button>
      </div>
      </form>

      {/* Phase 8.3 — single dirty-navigation confirmation (Stay/Leave). */}
      <ConfirmDialog
        open={guard.dialogOpen}
        onOpenChange={guard.handleDialogOpenChange}
        title={t('admin.unsaved_changes_title')}
        description={t('admin.unsaved_changes')}
        confirmText={t('admin.unsaved_changes_leave')}
        cancelText={t('admin.unsaved_changes_stay')}
        onConfirm={guard.confirmLeave}
        variant="default"
      />
    </div>
  );
}
