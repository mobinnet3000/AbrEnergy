'use client';

import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminCalculatorApi, SolarPanelItem } from '@/api/calculator';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import {
  Sun,
  Plus,
  Edit,
  Trash2,
  Search,
  CheckCircle2,
  XCircle,
  Star,
  Info,
} from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { canManageCalculatorCatalog } from '@/lib/admin-permissions';
import { useLocale } from '@/i18n';
import { AdminTranslationStatusBadges } from '@/components/calculator/AdminTranslationStatusBadge';

export default function AdminSolarPanelsPage() {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const canEdit = canManageCalculatorCatalog(user?.role);

  // Filters & State
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [defaultFilter, setDefaultFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 20;

  // Modal State
  const [panelDialogOpen, setPanelDialogOpen] = useState(false);
  const [editingPanel, setEditingPanel] = useState<SolarPanelItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SolarPanelItem | null>(null);

  // Form Fields
  const [formName, setFormName] = useState('');
  const [formNameEn, setFormNameEn] = useState('');
  const [formNameAr, setFormNameAr] = useState('');
  const [formModelName, setFormModelName] = useState('');
  const [formBrand, setFormBrand] = useState('AbarEnergy');
  const [formRatedPower, setFormRatedPower] = useState('620');
  const [formEfficiency, setFormEfficiency] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formIsActive, setFormIsActive] = useState(true);
  const [formIsDefault, setFormIsDefault] = useState(false);
  const [formOrder, setFormOrder] = useState('0');

  const panelsQueryParams = useMemo(() => {
    const params: Record<string, string | number | boolean> = {
      page,
      page_size: pageSize,
    };
    const q = debouncedSearch.trim();
    if (q) params.search = q;
    if (statusFilter === 'ACTIVE') params.is_active = 'true';
    else if (statusFilter === 'INACTIVE') params.is_active = 'false';
    if (defaultFilter === 'DEFAULT') params.is_default = 'true';
    return params;
  }, [page, pageSize, debouncedSearch, statusFilter, defaultFilter]);

  // Query panels
  const {
    data: panelsData,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['admin-panels', panelsQueryParams],
    queryFn: () => adminCalculatorApi.listPanels(panelsQueryParams),
  });

  const isServerPaginated = Boolean(
    panelsData && !Array.isArray(panelsData) && typeof panelsData.count === 'number'
  );

  const rawPanels: SolarPanelItem[] = useMemo(() => {
    if (!panelsData) return [];
    if (Array.isArray(panelsData.results)) return panelsData.results;
    if (Array.isArray(panelsData)) return panelsData;
    return [];
  }, [panelsData]);

  // Filtered panels (server-driven when DRF paginated envelope is returned; client fallback for mocked arrays)
  const filteredPanels = useMemo(() => {
    if (isServerPaginated) return rawPanels;
    return rawPanels.filter((panel) => {
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const matchName = panel.name?.toLowerCase().includes(q);
        const matchModel = panel.model_name?.toLowerCase().includes(q);
        const matchBrand = panel.brand?.toLowerCase().includes(q);
        if (!matchName && !matchModel && !matchBrand) return false;
      }
      if (statusFilter === 'ACTIVE' && !panel.is_active) return false;
      if (statusFilter === 'INACTIVE' && panel.is_active) return false;
      if (defaultFilter === 'DEFAULT' && !panel.is_default) return false;
      return true;
    });
  }, [isServerPaginated, rawPanels, search, statusFilter, defaultFilter]);

  const totalPanelsCount = isServerPaginated ? Number(panelsData.count) || 0 : filteredPanels.length;
  const totalPages = Math.max(1, Math.ceil(totalPanelsCount / pageSize));

  // Mutations
  const createPanelMutation = useMutation({
    mutationFn: (data: Partial<SolarPanelItem>) => adminCalculatorApi.createPanel(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-panels'] });
      queryClient.invalidateQueries({ queryKey: ['calculator-panels'] });
      toast.success('پنل خورشیدی جدید با موفقیت ایجاد شد.');
      setPanelDialogOpen(false);
    },
    onError: (err: unknown) => {
      const errRes = (err as { response?: { data?: { errors?: { rated_power_w?: string[] }; detail?: string } } })?.response?.data;
      const msg = errRes?.errors?.rated_power_w?.[0] ||
        errRes?.detail ||
        'خطا در ایجاد پنل خورشیدی.';
      toast.error(msg);
    },
  });

  const updatePanelMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<SolarPanelItem> }) =>
      adminCalculatorApi.updatePanel(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-panels'] });
      queryClient.invalidateQueries({ queryKey: ['calculator-panels'] });
      toast.success('مشخصات پنل خورشیدی به‌روزرسانی شد.');
      setPanelDialogOpen(false);
      setEditingPanel(null);
    },
    onError: (err: unknown) => {
      const errRes = (err as { response?: { data?: { errors?: { rated_power_w?: string[] }; detail?: string } } })?.response?.data;
      const msg = errRes?.errors?.rated_power_w?.[0] ||
        errRes?.detail ||
        'خطا در ویرایش پنل خورشیدی.';
      toast.error(msg);
    },
  });

  const deletePanelMutation = useMutation({
    mutationFn: (id: string) => adminCalculatorApi.deletePanel(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-panels'] });
      queryClient.invalidateQueries({ queryKey: ['calculator-panels'] });
      toast.success('پنل خورشیدی با موفقیت حذف گردید.');
      setDeleteTarget(null);
    },
    onError: (err: unknown) => {
      const errRes = (err as { response?: { data?: { detail?: string } } })?.response?.data;
      toast.error(errRes?.detail || 'خطا در حذف پنل خورشیدی.');
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: (id: string) => adminCalculatorApi.togglePanelActive(id),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['admin-panels'] });
      queryClient.invalidateQueries({ queryKey: ['calculator-panels'] });
      toast.success(data.message || 'وضعیت فعال/غیرفعال پنل تغییر یافت.');
    },
    onError: () => toast.error('خطا در تغییر وضعیت پنل.'),
  });

  const setDefaultMutation = useMutation({
    mutationFn: (id: string) => adminCalculatorApi.setPanelDefault(id),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['admin-panels'] });
      queryClient.invalidateQueries({ queryKey: ['calculator-panels'] });
      toast.success(data.message || 'پنل پیش‌فرض با موفقیت تغییر یافت.');
    },
    onError: () => toast.error('خطا در تنظیم پنل پیش‌فرض.'),
  });

  // Modal open helpers
  const handleOpenCreate = () => {
    setEditingPanel(null);
    setFormName('');
    setFormNameEn('');
    setFormNameAr('');
    setFormModelName('');
    setFormBrand('AbarEnergy');
    setFormRatedPower('620');
    setFormEfficiency('21.8');
    setFormDescription('');
    setFormIsActive(true);
    setFormIsDefault(false);
    setFormOrder('0');
    setPanelDialogOpen(true);
  };

  const handleOpenEdit = (panel: SolarPanelItem) => {
    setEditingPanel(panel);
    setFormName(panel.name);
    setFormNameEn(panel.name_en || '');
    setFormNameAr(panel.name_ar || '');
    setFormModelName(panel.model_name);
    setFormBrand(panel.brand || 'AbarEnergy');
    setFormRatedPower(panel.rated_power_w?.toString() || '620');
    setFormEfficiency(panel.efficiency_pct?.toString() || '');
    setFormDescription(panel.description || '');
    setFormIsActive(panel.is_active);
    setFormIsDefault(panel.is_default);
    setFormOrder(panel.display_order?.toString() || '0');
    setPanelDialogOpen(true);
  };

  // Form Submit
  const handleSavePanel = () => {
    if (!formName.trim()) {
      toast.error('نام پنل خورشیدی الزامی است.');
      return;
    }
    const power = parseFloat(formRatedPower);
    if (isNaN(power) || power <= 0) {
      toast.error('توان نامی پنل باید عددی بزرگتر از صفر باشد.');
      return;
    }

    const payload: Partial<SolarPanelItem> = {
      name: formName.trim(),
      name_en: formNameEn.trim(),
      name_ar: formNameAr.trim(),
      model_name: formModelName.trim() || 'AE-STD',
      brand: formBrand.trim() || 'AbarEnergy',
      rated_power_w: power,
      efficiency_pct: formEfficiency ? parseFloat(formEfficiency) : null,
      description: formDescription.trim(),
      is_active: formIsActive,
      is_default: formIsDefault,
      display_order: parseInt(formOrder, 10) || 0,
    };

    if (editingPanel) {
      updatePanelMutation.mutate({ id: editingPanel.id, data: payload });
    } else {
      createPanelMutation.mutate(payload);
    }
  };

  if (isLoading) return <PageLoading />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.solar_panels_title') || 'مدیریت پنل‌های خورشیدی'}
        description={t('admin.solar_panels_desc') || 'مدیریت پنل‌های مرجع محاسبه‌گر، توان نامی و پنل پیش‌فرض AbarEnergy'}
      >
        {canEdit && (
          <Button
            onClick={handleOpenCreate}
            className="gap-2 bg-primary text-primary-foreground hover:bg-brand-strong"
          >
            <Plus className="h-4 w-4" />
            افزودن پنل جدید
          </Button>
        )}
      </PageHeader>

      {/* Info Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-primary/20 bg-brand-soft/60 p-4 text-xs text-foreground">
        <Info className="h-5 w-5 text-primary shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold text-primary">تنظیمات مرجع محاسبه‌گر سیستم خورشیدی (Phase 16)</p>
          <p className="text-muted-foreground text-[11px] leading-relaxed">
            پنلی که به عنوان <span className="font-bold text-foreground">پیش‌فرض</span> مشخص شود، در تمام محاسبات تخمین تعداد پنل با فرمول <code className="font-mono font-bold" dir="ltr">Panel Count = ceil(P / Panel Rated Power)</code> به کار می‌رود. پنل مرجع استاندارد AbarEnergy با توان ۶۲۰ وات پیکربندی شده است.
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
            <div className="sm:col-span-6 relative">
              <Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="جست‌وجو بر اساس نام مدل، کد یا برند..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="pr-9 text-xs"
              />
            </div>

            <div className="sm:col-span-3">
              <Select
                value={statusFilter}
                onValueChange={(val) => {
                  setStatusFilter(val || 'ALL');
                  setPage(1);
                }}
              >
                <SelectTrigger className="text-xs">
                  <SelectValue placeholder="وضعیت فعال/غیرفعال" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">همه وضعیت‌ها</SelectItem>
                  <SelectItem value="ACTIVE">فقط فعال</SelectItem>
                  <SelectItem value="INACTIVE">فقط غیرفعال</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="sm:col-span-3">
              <Select
                value={defaultFilter}
                onValueChange={(val) => {
                  setDefaultFilter(val || 'ALL');
                  setPage(1);
                }}
              >
                <SelectTrigger className="text-xs">
                  <SelectValue placeholder="وضعیت پیش‌فرض" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">همه پنل‌ها</SelectItem>
                  <SelectItem value="DEFAULT">فقط پنل پیش‌فرض</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Error State */}
      {isError && (
        <Card className="border-destructive/40 bg-destructive/5">
          <CardContent className="flex items-center justify-between gap-3 py-4 text-xs text-destructive">
            <span>خطا در دریافت فهرست پنل‌های خورشیدی از سرور.</span>
            <Button size="sm" variant="outline" onClick={() => refetch()}>
              تلاش مجدد
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Panels Table */}
      {filteredPanels.length === 0 ? (
        <EmptyState
          title="هیچ پنل خورشیدی یافت نشد"
          message="با تغییر فیلترها یا افزودن پنل جدید شروع کنید."
          action={
            canEdit
              ? {
                  label: 'افزودن اولین پنل',
                  onClick: handleOpenCreate,
                }
              : undefined
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredPanels.map((panel) => (
            <Card
              key={panel.id}
              className={`relative overflow-hidden transition-all border ${
                panel.is_default
                  ? 'border-primary ring-1 ring-primary/30 shadow-sm bg-gradient-to-b from-brand-soft/30 to-background'
                  : 'border-border hover:border-primary/40'
              }`}
            >
              {panel.is_default && (
                <div className="absolute top-0 end-0 bg-primary px-3 py-0.5 text-[10px] font-bold text-primary-foreground rounded-es-lg flex items-center gap-1">
                  <Star className="h-3 w-3 fill-primary-foreground" />
                  پیش‌فرض محاسبه‌گر
                </div>
              )}

              <CardHeader className="pb-3 pt-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-primary">
                      <Sun className="h-4 w-4" />
                    </div>
                    <div>
                      <span className="font-mono text-xs font-bold text-primary uppercase" dir="ltr">
                        {panel.model_name}
                      </span>
                      <p className="text-[11px] text-muted-foreground">{panel.brand}</p>
                    </div>
                  </div>
                  <Badge variant={panel.is_active ? 'default' : 'secondary'} className="text-[10px]">
                    {panel.is_active ? 'فعال' : 'غیرفعال'}
                  </Badge>
                </div>
                <CardTitle className="text-sm font-bold text-foreground mt-2 line-clamp-1">
                  {panel.name}
                </CardTitle>
                {(panel.name_en || panel.name_ar) && (
                  <div className="space-y-0.5 mt-1">
                    {panel.name_en && (
                      <p className="font-mono text-[11px] text-muted-foreground line-clamp-1" dir="ltr">
                        {panel.name_en}
                      </p>
                    )}
                    {panel.name_ar && (
                      <p className="text-[11px] text-muted-foreground line-clamp-1" dir="rtl">
                        {panel.name_ar}
                      </p>
                    )}
                  </div>
                )}
                <div className="pt-1.5">
                  <AdminTranslationStatusBadges
                    name={panel.name}
                    nameEn={panel.name_en}
                    nameAr={panel.name_ar}
                    modelName={panel.model_name}
                  />
                </div>
                {panel.description && (
                  <CardDescription className="text-xs line-clamp-2 mt-1">
                    {panel.description}
                  </CardDescription>
                )}
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-2 rounded-lg bg-surface-subtle p-3 text-center border border-border/60">
                  <div>
                    <span className="text-[10px] text-muted-foreground block">توان نامی (Rated Power)</span>
                    <span className="font-mono text-base font-bold text-foreground tabular-nums-tech" dir="ltr">
                      {panel.rated_power_w} W
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground block">راندمان ماژول</span>
                    <span className="font-mono text-base font-bold text-emerald-600 dark:text-emerald-400 tabular-nums-tech" dir="ltr">
                      {panel.efficiency_pct ? `${panel.efficiency_pct}%` : '—'}
                    </span>
                  </div>
                </div>

                {canEdit && (
                  <div className="flex items-center justify-between gap-1 border-t border-border/50 pt-3">
                    <div className="flex items-center gap-1">
                      {!panel.is_default && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDefaultMutation.mutate(panel.id)}
                          disabled={setDefaultMutation.isPending}
                          className="h-8 text-xs text-primary hover:bg-brand-soft px-2.5 gap-1"
                          title="تنظیم به عنوان پنل پیش‌فرض محاسبه‌گر"
                        >
                          <Star className="h-3.5 w-3.5" />
                          تعیین پیش‌فرض
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleActiveMutation.mutate(panel.id)}
                        disabled={toggleActiveMutation.isPending}
                        className="h-8 text-xs text-muted-foreground hover:text-foreground px-2"
                        title={panel.is_active ? 'غیرفعال کردن' : 'فعال کردن'}
                      >
                        {panel.is_active ? <XCircle className="h-3.5 w-3.5 text-amber-500" /> : <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
                      </Button>
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenEdit(panel)}
                        className="h-8 px-2.5 text-xs gap-1"
                      >
                        <Edit className="h-3.5 w-3.5" />
                        ویرایش
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteTarget(panel)}
                        className="h-8 px-2 text-destructive hover:bg-destructive/10"
                        title="حذف پنل"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div
          className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3 text-xs"
          data-testid="panels-pagination"
        >
          <span className="text-muted-foreground">
            صفحه {page} از {totalPages} (مجموع {totalPanelsCount} پنل)
          </span>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1 || isFetching}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              قبلی
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages || isFetching}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              بعدی
            </Button>
          </div>
        </div>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={panelDialogOpen} onOpenChange={setPanelDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              {editingPanel ? 'ویرایش مشخصات پنل خورشیدی' : 'افزودن پنل خورشیدی جدید'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3.5 py-2 text-xs">
            <div>
              <Label className="text-xs mb-1 block">نام مدل / عنوان فارسی *</Label>
              <Input
                placeholder="مثال: پنل خورشیدی ۶۲۰ وات مونوکریستال AbarEnergy"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <Label className="text-xs mb-1 block">نام انگلیسی (English)</Label>
                <Input
                  placeholder="e.g. Monocrystalline 620W Panel"
                  value={formNameEn}
                  onChange={(e) => setFormNameEn(e.target.value)}
                  className="text-xs"
                  dir="ltr"
                />
              </div>
              <div>
                <Label className="text-xs mb-1 block">نام عربی (اختیاری)</Label>
                <Input
                  placeholder="مثال: لوح شمسي أحادي البلورة 620 واط"
                  value={formNameAr}
                  onChange={(e) => setFormNameAr(e.target.value)}
                  className="text-xs"
                  dir="rtl"
                />
              </div>
            </div>

            <AdminTranslationStatusBadges
              name={formName}
              nameEn={formNameEn}
              nameAr={formNameAr}
              modelName={formModelName}
              showFallbackPreview
            />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs mb-1 block">کد مدل / SKU *</Label>
                <Input
                  placeholder="مثال: AE-620M"
                  value={formModelName}
                  onChange={(e) => setFormModelName(e.target.value)}
                  className="font-mono text-xs"
                  dir="ltr"
                />
              </div>
              <div>
                <Label className="text-xs mb-1 block">برند سازنده</Label>
                <Input
                  placeholder="AbarEnergy"
                  value={formBrand}
                  onChange={(e) => setFormBrand(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs mb-1 block">توان نامی (وات) *</Label>
                <Input
                  type="number"
                  min="1"
                  step="5"
                  placeholder="620"
                  value={formRatedPower}
                  onChange={(e) => setFormRatedPower(e.target.value)}
                  className="font-mono text-xs"
                  dir="ltr"
                />
                <span className="text-[10px] text-muted-foreground mt-0.5 block">
                  الزامی، بزرگتر از صفر
                </span>
              </div>
              <div>
                <Label className="text-xs mb-1 block">راندمان ماژول (%)</Label>
                <Input
                  type="number"
                  min="5"
                  max="35"
                  step="0.1"
                  placeholder="21.8"
                  value={formEfficiency}
                  onChange={(e) => setFormEfficiency(e.target.value)}
                  className="font-mono text-xs"
                  dir="ltr"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs mb-1 block">توضیحات فنی و کاربرد</Label>
              <Textarea
                rows={2}
                placeholder="توضیحات فناوری سلول، ضریب حرارتی و مناسبت نیروگاه..."
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                className="text-xs resize-none"
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border p-3 bg-surface-subtle/50">
              <div>
                <span className="font-semibold text-foreground text-xs block">پنل پیش‌فرض محاسبه‌گر</span>
                <span className="text-[10px] text-muted-foreground">استفاده به عنوان مبنای تخمین تعداد پنل</span>
              </div>
              <input
                type="checkbox"
                checked={formIsDefault}
                onChange={(e) => setFormIsDefault(e.target.checked)}
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border p-3 bg-surface-subtle/50">
              <div>
                <span className="font-semibold text-foreground text-xs block">وضعیت فعال در سیستم</span>
                <span className="text-[10px] text-muted-foreground">نمایش در لیست انتخاب محاسبه‌گر</span>
              </div>
              <input
                type="checkbox"
                checked={formIsActive}
                onChange={(e) => setFormIsActive(e.target.checked)}
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPanelDialogOpen(false)}
            >
              انصراف
            </Button>
            <Button
              size="sm"
              onClick={handleSavePanel}
              disabled={createPanelMutation.isPending || updatePanelMutation.isPending}
              className="bg-primary text-primary-foreground hover:bg-brand-strong"
            >
              {editingPanel ? 'ذخیره تغییرات' : 'ثبت پنل خورشیدی'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="حذف پنل خورشیدی"
        description={`آیا از حذف پنل '${deleteTarget?.name}' اطمینان دارید؟ این عملیات غیرقابل بازگشت است.`}
        confirmText="حذف قطعی"
        cancelText="انصراف"
        variant="destructive"
        onConfirm={() => {
          if (deleteTarget) deletePanelMutation.mutate(deleteTarget.id);
        }}
      />
    </div>
  );
}
