'use client';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { tagsApi } from '@/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RichTextEditor } from '@/components/shared/rich-text-editor';
import { MediaUpload } from '@/components/shared/media-upload';
import { ChooseMediaButton } from '@/components/shared/media-picker-dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import axiosInstance from '@/api/axios';
import { Loader2, ArrowLeft } from 'lucide-react';
import { useDirtyNavigationGuard } from '@/hooks/use-dirty-navigation-guard';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EntityCategorySelect } from '@/components/admin/entity-category-select';
import { buildArticlePayload } from '@/lib/cms-form-contracts';
import { contentSaveErrorMessage } from '@/lib/cms-error-toast';
import { useLocale } from '@/i18n';

import { LocalizedLink, localizeHref } from '@/i18n/localized-link';
const LANGUAGES = [
  { code: 'fa', label: 'فارسی' },
  { code: 'ar', label: 'العربية' },
  { code: 'en', label: 'English' },
];

const emptyTrans = { title: '', slug: '', short_description: '', content: '' };

const emptyArticleSnapshot = {
  translations: {
    fa: { ...emptyTrans },
    ar: { ...emptyTrans },
    en: { ...emptyTrans },
  },
  status: 'draft',
  category: '',
  tags: '',
  publishDate: '',
  coverImage: '',
  coverImageId: '',
  featured: false,
};

export default function NewArticlePage() {
  const {t, locale } = useLocale();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [translations, setTranslations] = useState({
    fa: { ...emptyTrans },
    ar: { ...emptyTrans },
    en: { ...emptyTrans },
  });
  const [status, setStatus] = useState('draft');
  const [category, setCategory] = useState('');
  const [tags, setTags] = useState('');
  const [publishDate, setPublishDate] = useState('');
  const [coverImage, setCoverImage] = useState('');
  // Phase 9.5 — additive MediaFile reference for the cover (legacy URL-only
  // rows keep rendering via `coverImage`; the id is sent as `cover_image`).
  const [coverImageId, setCoverImageId] = useState('');
  const [featured, setFeatured] = useState(false);

  const { data: availableTagsData } = useQuery({
    queryKey: ['admin-tags-list'],
    queryFn: () => tagsApi.list(),
  });
  const availableTagsList: Array<{ id: string; title: string }> = useMemo(() => {
    if (!availableTagsData) return [];
    if (Array.isArray(availableTagsData.results)) return availableTagsData.results;
    if (Array.isArray(availableTagsData)) return availableTagsData;
    return [];
  }, [availableTagsData]);

  // Phase 9.2 — dirty navigation guard over the EXISTING form state (no new
  // dirty system): `isDirty` is the initial-vs-current comparison owned by
  // this form. Save-success navigation runs directly (the created entity is
  // persisted); failed saves never touch the form, so edits stay dirty by
  // construction. No preview/new-tab flow exists on this page (unaffected).
  const snapshot = useMemo(
    () => ({ translations, status, category, tags, publishDate, coverImage, coverImageId, featured }),
    [translations, status, category, tags, publishDate, coverImage, coverImageId, featured],
  );
  const isDirty = useMemo(
    () => JSON.stringify(snapshot) !== JSON.stringify(emptyArticleSnapshot),
    [snapshot],
  );
  const guard = useDirtyNavigationGuard({ isDirty });
  const backHref = localizeHref('/admin/articles', locale);

  const handleTransChange = (lang: string, field: string, value: string) => {
    setTranslations((prev) => ({ ...prev, [lang]: { ...prev[lang as keyof typeof prev], [field]: value } }));
  };

  const completion = {
    fa: !!(translations.fa.title && translations.fa.slug && translations.fa.short_description && translations.fa.content),
    ar: !!(translations.ar.title && translations.ar.slug && translations.ar.short_description && translations.ar.content),
    en: !!(translations.en.title && translations.en.slug && translations.en.short_description && translations.en.content),
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await axiosInstance.post('/admin/articles/', buildArticlePayload({
        translations,
        status,
        category,
        tags,
        publish_date: publishDate,
        cover_image: coverImageId,
        is_featured: featured,
      }));
      toast.success(t('admin.article_created'));
      router.push(localizeHref('/admin/articles', locale));
    } catch (error) {
      toast.error(contentSaveErrorMessage(t('admin.article_save_failed'), error));
    } finally {
      setSubmitting(false);
    }
  };

  const renderLangTab = (code: string) => (
    <TabsContent key={code} value={code} className="space-y-4">
      <div>
        <label className="text-sm font-medium mb-1 block">{t('admin.title_label')}</label>
        <input
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          value={(translations as Record<string, Record<string, string>>)[code].title}
          onChange={(e) => handleTransChange(code, 'title', e.target.value)}
          placeholder="Article title"
        />
      </div>
      <div>
        <label className="text-sm font-medium mb-1 block">{t('admin.slug')}</label>
        <input
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          value={(translations as Record<string, Record<string, string>>)[code].slug}
          onChange={(e) => handleTransChange(code, 'slug', e.target.value)}
          placeholder="article-slug"
        />
      </div>
      <div>
        <label className="text-sm font-medium mb-1 block">{t('admin.short_description')}</label>
        <textarea
          className="flex h-20 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          value={(translations as Record<string, Record<string, string>>)[code].short_description}
          onChange={(e) => handleTransChange(code, 'short_description', e.target.value)}
          placeholder="Brief description"
        />
      </div>
      <div>
        <label className="text-sm font-medium mb-1 block">{t('admin.content')}</label>
        <RichTextEditor
          content={(translations as Record<string, Record<string, string>>)[code].content}
          onChange={(html) => handleTransChange(code, 'content', html)}
          dir={code === 'en' ? 'ltr' : 'rtl'}
          placeholder="Write article content..."
        />
      </div>
    </TabsContent>
  );

  return (
    <div>
      <LocalizedLink
        href="/admin/articles"
        onClick={(e) => guard.guardLinkClick(e, backHref, () => router.push(backHref))}
        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-6"
      >
        <ArrowLeft className="h-4 w-4 ms-0 me-2" /> {t('admin.back_to_articles')}
      </LocalizedLink>
      <h1 className="text-3xl font-bold mb-8">{t('admin.create_article')}</h1>

      <form onSubmit={onSubmit} className="space-y-6">
        {/* Translations */}
        <Card>
          <CardHeader>
            <CardTitle>{t('admin.translations')}</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="fa">
              <TabsList className="mb-4">
                {LANGUAGES.map((l) => (
                  <TabsTrigger key={l.code} value={l.code} className="gap-2">
                    {l.label}
                    <Badge variant={completion[l.code as keyof typeof completion] ? 'default' : 'outline'} className="text-xs px-1.5">
                      {completion[l.code as keyof typeof completion] ? '✅' : '⚠️'}
                    </Badge>
                  </TabsTrigger>
                ))}
              </TabsList>
              {LANGUAGES.map((l) => renderLangTab(l.code))}
            </Tabs>
          </CardContent>
        </Card>

        {/* Settings */}
        <Card>
          <CardHeader><CardTitle>{t('admin.settings')}</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">{t('admin.status')}</label>
                <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="draft">{t('admin.draft')}</option>
                  <option value="published">{t('admin.published')}</option>
                  <option value="scheduled">{t('admin.scheduled')}</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">{t('admin.category')}</label>
                <EntityCategorySelect kind="article" value={category} onChange={setCategory} />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">{t('admin.tags')} (با کاما)</label>
                  <LocalizedLink href="/admin/tags" target="_blank" className="text-xs text-primary hover:underline">
                    {t('admin.tags')} ({t('admin.settings')})
                  </LocalizedLink>
                </div>
                <input
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="solar, energy"
                />
                {availableTagsList.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1 pt-1">
                    <span className="text-[11px] text-muted-foreground me-1">{t('admin.tags')}:</span>
                    {availableTagsList.slice(0, 10).map((tg) => (
                      <button
                        key={tg.id}
                        type="button"
                        onClick={() => {
                          const current = tags.split(',').map((s) => s.trim()).filter(Boolean);
                          if (!current.includes(tg.title)) {
                            setTags(current.length > 0 ? `${current.join(', ')}, ${tg.title}` : tg.title);
                          }
                        }}
                        className="text-[11px] px-2 py-0.5 rounded-full border border-dashed border-primary/40 text-primary hover:bg-primary/10 transition-colors"
                      >
                        + {tg.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">{t('admin.publish_date')}</label>
                <input type="date" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={publishDate} onChange={(e) => setPublishDate(e.target.value)} />
              </div>
              <div>
                <div className="flex items-start gap-2 flex-wrap">
                  <MediaUpload
                    key={coverImage}
                    onUpload={(url, fid) => { setCoverImage(url); setCoverImageId(fid || ''); }}
                    currentImage={coverImage}
                    label={t('admin.cover_image')}
                  />
                  <ChooseMediaButton
                    mode="image"
                    onSelect={(picked) => {
                      const first = picked[0];
                      if (!first) return;
                      setCoverImage(first.url);
                      setCoverImageId(first.id);
                    }}
                  />
                </div>
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="h-4 w-4" />
                  {t('admin.featured_article')}
                </label>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-4">
          <Button type="submit" disabled={submitting}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin me-2" /> : null}
            {t('admin.create_article')}
          </Button>
          <LocalizedLink
            href="/admin/articles"
            onClick={(e) => guard.guardLinkClick(e, backHref, () => router.push(backHref))}
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent"
          >
            {t('common.cancel')}
          </LocalizedLink>
        </div>
      </form>

      {/* Phase 9.2 (8.3 mechanism) — single dirty-navigation confirmation. */}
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
