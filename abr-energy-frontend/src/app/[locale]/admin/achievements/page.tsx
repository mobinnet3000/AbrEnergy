'use client';

import React, { useEffect, useState } from 'react';
import { Award, Plus, Pencil, Trash2, Loader2, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { useLocale } from '@/i18n';
import { useAuthStore } from '@/stores/auth-store';
import { canManageCalculatorCatalog } from '@/lib/admin-permissions';
import { adminAchievementsApi, type AchievementItem } from '@/api/calculator';

const EMPTY_FORM = {
  code: '',
  title_fa: '',
  title_en: '',
  title_ar: '',
  description_fa: '',
  description_en: '',
  description_ar: '',
  icon: 'award',
  category: 'calculator',
  points: 25,
  display_order: 1,
  is_active: true,
};

export default function AdminAchievementsPage() {
  const { t, isRTL } = useLocale();
  const user = useAuthStore((s) => s.user);
  const [items, setItems] = useState<AchievementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const allowed = canManageCalculatorCatalog(user?.role);

  const loadItems = async () => {
    setLoading(true);
    try {
      const data = await adminAchievementsApi.list();
      const list = Array.isArray(data) ? data : data.results || [];
      setItems(list);
    } catch {
      toast.error(t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    async function init() {
      if (!allowed) {
        if (active) setLoading(false);
        return;
      }
      try {
        const data = await adminAchievementsApi.list();
        const list = Array.isArray(data) ? data : data.results || [];
        if (active) setItems(list);
      } catch {
        if (active) toast.error(t('common.error'));
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowed]);

  if (!allowed) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">
        {t('admin.no_permission')}
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim() || !form.title_fa.trim()) {
      toast.error(t('common.error'));
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await adminAchievementsApi.update(editingId, form);
      } else {
        await adminAchievementsApi.create(form);
      }
      toast.success(t('common.saved'));
      setEditingId(null);
      setForm(EMPTY_FORM);
      await loadItems();
    } catch {
      toast.error(t('common.error'));
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (item: AchievementItem) => {
    setEditingId(item.id);
    setForm({
      code: item.code,
      title_fa: item.title_fa,
      title_en: item.title_en || '',
      title_ar: item.title_ar || '',
      description_fa: item.description_fa || '',
      description_en: item.description_en || '',
      description_ar: item.description_ar || '',
      icon: item.icon || 'award',
      category: item.category || 'calculator',
      points: item.points,
      display_order: item.display_order,
      is_active: item.is_active ?? true,
    });
  };

  const handleToggleActive = async (item: AchievementItem) => {
    try {
      await adminAchievementsApi.update(item.id, { is_active: !item.is_active });
      await loadItems();
    } catch {
      toast.error(t('common.error'));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await adminAchievementsApi.remove(id);
      toast.success(t('common.deleted'));
      await loadItems();
    } catch {
      toast.error(t('common.error'));
    }
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Award className="h-6 w-6 text-primary" />
          <div>
            <h1 className="font-heading text-xl font-bold text-foreground">
              {t('admin.nav_achievements')}
            </h1>
            <p className="text-xs text-muted-foreground">
              {t('gamification.admin_subtitle')}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
        {t('gamification.admin_rules_notice')}
      </div>

      {/* Create / Edit Form */}
      <form onSubmit={handleSubmit} className="card-engineering p-5 space-y-4">
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="space-y-1">
            <Label className="text-xs">{t('admin.col_code')}</Label>
            <Input
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              disabled={Boolean(editingId)}
              placeholder="first_calculation"
              dir="ltr"
              className="h-9 font-mono text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">{t('admin.title_fa')}</Label>
            <Input
              value={form.title_fa}
              onChange={(e) => setForm({ ...form, title_fa: e.target.value })}
              className="h-9 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">{t('admin.label_title_en')}</Label>
            <Input
              value={form.title_en}
              onChange={(e) => setForm({ ...form, title_en: e.target.value })}
              dir="ltr"
              className="h-9 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">{t('admin.label_title_ar')}</Label>
            <Input
              value={form.title_ar}
              onChange={(e) => setForm({ ...form, title_ar: e.target.value })}
              className="h-9 text-xs"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1">
            <Label className="text-xs">{t('admin.label_desc_fa')}</Label>
            <Input
              value={form.description_fa}
              onChange={(e) => setForm({ ...form, description_fa: e.target.value })}
              className="h-9 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">{t('admin.label_desc_en')}</Label>
            <Input
              value={form.description_en}
              onChange={(e) => setForm({ ...form, description_en: e.target.value })}
              dir="ltr"
              className="h-9 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">{t('admin.label_desc_ar')}</Label>
            <Input
              value={form.description_ar}
              onChange={(e) => setForm({ ...form, description_ar: e.target.value })}
              className="h-9 text-xs"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-4 items-end">
          <div className="space-y-1">
            <Label className="text-xs">{t('admin.label_icon')}</Label>
            <Input
              value={form.icon}
              onChange={(e) => setForm({ ...form, icon: e.target.value })}
              dir="ltr"
              className="h-9 font-mono text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">{t('admin.label_points')}</Label>
            <Input
              type="number"
              min={0}
              value={form.points}
              onChange={(e) => setForm({ ...form, points: Number(e.target.value) || 0 })}
              dir="ltr"
              className="h-9 font-mono text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">{t('admin.label_display_order')}</Label>
            <Input
              type="number"
              value={form.display_order}
              onChange={(e) => setForm({ ...form, display_order: Number(e.target.value) || 0 })}
              dir="ltr"
              className="h-9 font-mono text-xs"
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={saving} size="sm" className="gap-1.5">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              {editingId ? t('common.save') : t('common.create')}
            </Button>
            {editingId && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setEditingId(null);
                  setForm(EMPTY_FORM);
                }}
              >
                {t('common.cancel')}
              </Button>
            )}
          </div>
        </div>
      </form>

      {/* List */}
      <div className="card-engineering overflow-x-auto">
        {loading ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          <table className="w-full text-xs">
            <thead className="border-b border-border bg-muted/40 text-muted-foreground">
              <tr>
                <th className="p-3 text-start">{t('admin.col_code')}</th>
                <th className="p-3 text-start">{t('admin.col_title_localized')}</th>
                <th className="p-3 text-start">{t('admin.col_points')}</th>
                <th className="p-3 text-start">{t('admin.col_order')}</th>
                <th className="p-3 text-start">{t('admin.col_active')}</th>
                <th className="p-3 text-end">{t('admin.col_actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="p-3 font-mono text-primary">{item.code}</td>
                  <td className="p-3">
                    <div className="font-semibold text-foreground">{item.title_fa}</div>
                    <div className="text-[11px] text-muted-foreground">{item.title_en}</div>
                  </td>
                  <td className="p-3 font-mono">{item.points}</td>
                  <td className="p-3 font-mono">{item.display_order}</td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(item)}
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        item.is_active ? 'bg-emerald-500/15 text-emerald-600' : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {item.is_active ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                      {item.is_active ? t('admin.active') : t('admin.inactive')}
                    </button>
                  </td>
                  <td className="p-3 text-end">
                    <div className="inline-flex gap-1">
                      <Button type="button" size="icon" variant="ghost" onClick={() => handleEdit(item)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button type="button" size="icon" variant="ghost" onClick={() => handleDelete(item.id)}>
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
