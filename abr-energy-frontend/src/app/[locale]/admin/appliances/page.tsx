'use client';

import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  adminCalculatorApi,
  ApplianceItem,
  ApplianceVariantItem,
  ApplianceCategoryItem,
} from '@/api/calculator';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
  Plus,
  Edit,
  Trash2,
  Search,
  Zap,
  Clock,
  Layers,
  CheckCircle2,
  XCircle,
  ChevronRight,
} from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { canManageCalculatorCatalog } from '@/lib/admin-permissions';
import { AdminTranslationStatusBadges } from '@/components/calculator/AdminTranslationStatusBadge';

export default function AdminAppliancesPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const canEdit = canManageCalculatorCatalog(user?.role);

  // Filters & State
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [completenessFilter, setCompletenessFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 20;

  // Appliance Modal State
  const [applianceDialogOpen, setApplianceDialogOpen] = useState(false);
  const [editingAppliance, setEditingAppliance] = useState<ApplianceItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ApplianceItem | null>(null);

  // Variant Modal State
  const [variantDialogOpen, setVariantDialogOpen] = useState(false);
  const [activeApplianceForVariants, setActiveApplianceForVariants] = useState<ApplianceItem | null>(null);
  const [editingVariant, setEditingVariant] = useState<ApplianceVariantItem | null>(null);
  const [deleteVariantTarget, setDeleteVariantTarget] = useState<ApplianceVariantItem | null>(null);

  // Appliance Form Fields
  const [formName, setFormName] = useState('');
  const [formNameEn, setFormNameEn] = useState('');
  const [formNameAr, setFormNameAr] = useState('');
  const [formCategory, setFormCategory] = useState<string>('NONE');
  const [formSubcategory, setFormSubcategory] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formPower, setFormPower] = useState('');
  const [formHours, setFormHours] = useState('');
  const [formMinHours, setFormMinHours] = useState('');
  const [formMaxHours, setFormMaxHours] = useState('');
  const [formDefaultQuantity, setFormDefaultQuantity] = useState('1');
  const [formIcon, setFormIcon] = useState('');
  const [formModel, setFormModel] = useState('');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formOrder, setFormOrder] = useState('0');
  const [formIsActive, setFormIsActive] = useState(true);

  // Variant Form Fields
  const [varName, setVarName] = useState('');
  const [varNameEn, setVarNameEn] = useState('');
  const [varNameAr, setVarNameAr] = useState('');
  const [varModel, setVarModel] = useState('');
  const [varPower, setVarPower] = useState('');
  const [varHours, setVarHours] = useState('');
  const [varDefaultQuantity, setVarDefaultQuantity] = useState('1');
  const [varIsActive, setVarIsActive] = useState(true);

  const appliancesQueryParams = useMemo(() => {
    const params: Record<string, string | number | boolean> = {
      page,
      page_size: pageSize,
    };
    const q = debouncedSearch.trim();
    if (q) params.search = q;
    if (categoryFilter !== 'ALL') params.category = categoryFilter;
    if (statusFilter === 'ACTIVE') params.is_active = 'true';
    else if (statusFilter === 'INACTIVE') params.is_active = 'false';
    if (completenessFilter === 'COMPLETE') params.is_complete = 'true';
    else if (completenessFilter === 'INCOMPLETE') params.is_complete = 'false';
    return params;
  }, [page, pageSize, debouncedSearch, categoryFilter, statusFilter, completenessFilter]);

  // Queries
  const {
    data: appliancesData,
    isLoading: appliancesLoading,
    isFetching: appliancesFetching,
    isError: appliancesIsError,
    refetch: refetchAppliances,
  } = useQuery({
    queryKey: ['admin-appliances', appliancesQueryParams],
    queryFn: () => adminCalculatorApi.listAppliances(appliancesQueryParams),
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['admin-appliance-categories'],
    queryFn: () => adminCalculatorApi.listCategories({ page_size: 100 }),
  });

  const categories: ApplianceCategoryItem[] = useMemo(() => {
    if (!categoriesData) return [];
    if (Array.isArray(categoriesData.results)) return categoriesData.results;
    if (Array.isArray(categoriesData)) return categoriesData;
    return [];
  }, [categoriesData]);

  const isServerPaginated = Boolean(
    appliancesData && !Array.isArray(appliancesData) && typeof appliancesData.count === 'number'
  );

  const rawAppliances: ApplianceItem[] = useMemo(() => {
    if (!appliancesData) return [];
    if (Array.isArray(appliancesData.results)) return appliancesData.results;
    if (Array.isArray(appliancesData)) return appliancesData;
    return [];
  }, [appliancesData]);

  // Filtered List (server-driven when DRF paginated envelope is returned; client fallback for mocked arrays)
  const filteredAppliances = useMemo(() => {
    if (isServerPaginated) return rawAppliances;
    return rawAppliances.filter((item) => {
      // Search
      const q = search.trim().toLowerCase();
      if (q) {
        const matchesName = item.name.toLowerCase().includes(q);
        const matchesEn = item.name_en?.toLowerCase().includes(q);
        const matchesSub = item.subcategory?.toLowerCase().includes(q);
        if (!matchesName && !matchesEn && !matchesSub) return false;
      }
      // Category
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) {
        return false;
      }
      // Status
      if (statusFilter === 'ACTIVE' && !item.is_active) return false;
      if (statusFilter === 'INACTIVE' && item.is_active) return false;
      // Completeness
      if (completenessFilter === 'COMPLETE' && !item.is_complete) return false;
      if (completenessFilter === 'INCOMPLETE' && item.is_complete) return false;

      return true;
    });
  }, [isServerPaginated, rawAppliances, search, categoryFilter, statusFilter, completenessFilter]);

  const totalAppliancesCount = isServerPaginated
    ? Number(appliancesData.count) || 0
    : filteredAppliances.length;
  const totalPages = Math.max(1, Math.ceil(totalAppliancesCount / pageSize));

  const currentApplianceForVariants = useMemo(() => {
    if (!activeApplianceForVariants) return null;
    return rawAppliances.find((a) => a.id === activeApplianceForVariants.id) ?? activeApplianceForVariants;
  }, [rawAppliances, activeApplianceForVariants]);

  // Mutations
  const saveApplianceMutation = useMutation({
    mutationFn: async (payload: Partial<ApplianceItem>) => {
      if (editingAppliance) {
        return adminCalculatorApi.updateAppliance(editingAppliance.id, payload);
      }
      return adminCalculatorApi.createAppliance(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-appliances'] });
      toast.success(editingAppliance ? 'دستگاه با موفقیت ویرایش شد.' : 'دستگاه جدید ایجاد شد.');
      setApplianceDialogOpen(false);
      resetApplianceForm();
    },
    onError: (err: unknown) => {
      const axiosError = err as { response?: { data?: { errors?: unknown } } & { data?: unknown }; message?: string };
      const detail = axiosError?.response?.data?.errors || axiosError?.response?.data || axiosError?.message || 'Error';
      toast.error(`خطا در ذخیره: ${typeof detail === 'object' ? JSON.stringify(detail) : String(detail)}`);
    },
  });

  const toggleApplianceActiveMutation = useMutation({
    mutationFn: (id: string) => adminCalculatorApi.toggleApplianceActive(id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-appliances'] });
      toast.success(res.message);
    },
    onError: () => toast.error('خطا در تغییر وضعیت دستگاه.'),
  });

  const deleteApplianceMutation = useMutation({
    mutationFn: (id: string) => adminCalculatorApi.deleteAppliance(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-appliances'] });
      toast.success('دستگاه با موفقیت حذف گردید.');
      setDeleteTarget(null);
    },
    onError: (err: unknown) => {
      const errRes = (err as { response?: { data?: { detail?: string } } })?.response?.data;
      toast.error(errRes?.detail || 'خطا در حذف دستگاه.');
    },
  });

  // Variant Mutations
  const saveVariantMutation = useMutation({
    mutationFn: async () => {
      if (!activeApplianceForVariants) return;
      const payload: Partial<ApplianceVariantItem> = {
        name: varName.trim(),
        name_en: varNameEn.trim(),
        name_ar: varNameAr.trim(),
        model_identifier: varModel.trim() || undefined,
        power_w: varPower ? parseFloat(varPower) : null,
        default_daily_hours: varHours ? parseFloat(varHours) : null,
        default_quantity: varDefaultQuantity ? parseInt(varDefaultQuantity, 10) : 1,
        is_active: varIsActive,
      };

      if (editingVariant) {
        return adminCalculatorApi.updateVariant(editingVariant.id, payload);
      }
      return adminCalculatorApi.addVariant(activeApplianceForVariants.id, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-appliances'] });
      toast.success(editingVariant ? 'گونه ویرایش شد.' : 'گونه جدید با موفقیت افزوده شد.');
      resetVariantForm();
    },
    onError: (err: unknown) => {
      const axiosError = err as { response?: { data?: { errors?: unknown } } & { data?: unknown }; message?: string };
      const detail = axiosError?.response?.data?.errors || axiosError?.response?.data || axiosError?.message || 'Error';
      toast.error(`خطا در ثبت گونه: ${typeof detail === 'object' ? JSON.stringify(detail) : String(detail)}`);
    },
  });

  const deleteVariantMutation = useMutation({
    mutationFn: (id: string) => adminCalculatorApi.deleteVariant(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-appliances'] });
      toast.success('گونه دستگاه حذف شد.');
      setDeleteVariantTarget(null);
    },
    onError: (err: unknown) => {
      const errRes = (err as { response?: { data?: { detail?: string } } })?.response?.data;
      toast.error(errRes?.detail || 'خطا در حذف گونه.');
    },
  });

  const resetApplianceForm = () => {
    setEditingAppliance(null);
    setFormName('');
    setFormNameEn('');
    setFormNameAr('');
    setFormCategory('NONE');
    setFormSubcategory('');
    setFormDescription('');
    setFormPower('');
    setFormHours('');
    setFormMinHours('');
    setFormMaxHours('');
    setFormDefaultQuantity('1');
    setFormIcon('');
    setFormModel('');
    setFormImageUrl('');
    setFormOrder('0');
    setFormIsActive(true);
  };

  const handleOpenCreateAppliance = () => {
    resetApplianceForm();
    setApplianceDialogOpen(true);
  };

  const handleOpenEditAppliance = (app: ApplianceItem) => {
    setEditingAppliance(app);
    setFormName(app.name);
    setFormNameEn(app.name_en || '');
    setFormNameAr(app.name_ar || '');
    setFormCategory(app.category || 'NONE');
    setFormSubcategory(app.subcategory || '');
    setFormDescription(app.description || '');
    setFormPower(app.default_power_w !== null ? String(app.default_power_w) : '');
    setFormHours(app.default_daily_hours !== null ? String(app.default_daily_hours) : '');
    setFormMinHours(app.min_daily_hours !== null && app.min_daily_hours !== undefined ? String(app.min_daily_hours) : '');
    setFormMaxHours(app.max_daily_hours !== null && app.max_daily_hours !== undefined ? String(app.max_daily_hours) : '');
    setFormDefaultQuantity(app.default_quantity ? String(app.default_quantity) : '1');
    setFormIcon(app.icon || '');
    setFormModel(app.model_or_variant || '');
    setFormImageUrl(app.image_url || '');
    setFormOrder(String(app.display_order));
    setFormIsActive(app.is_active);
    setApplianceDialogOpen(true);
  };

  const handleSubmitAppliance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      toast.error('وارد کردن نام فارسی دستگاه الزامی است.');
      return;
    }
    const power = formPower.trim() ? parseFloat(formPower) : null;
    const hours = formHours.trim() ? parseFloat(formHours) : null;
    const minHours = formMinHours.trim() ? parseFloat(formMinHours) : null;
    const maxHours = formMaxHours.trim() ? parseFloat(formMaxHours) : null;
    const qty = formDefaultQuantity.trim() ? parseInt(formDefaultQuantity, 10) : 1;

    if (power !== null && (isNaN(power) || power < 0)) {
      toast.error('توان مصرفی باید عددی نامنفی باشد.');
      return;
    }
    if (hours !== null && (isNaN(hours) || hours < 0 || hours > 24)) {
      toast.error('ساعات کارکرد روزانه باید بین ۰ تا ۲۴ ساعت باشد.');
      return;
    }
    if (minHours !== null && maxHours !== null && minHours > maxHours) {
      toast.error('حداقل ساعات کارکرد نمی‌تواند از حداکثر بیشتر باشد.');
      return;
    }
    if (isNaN(qty) || qty < 1) {
      toast.error('تعداد پیش‌فرض باید حداقل ۱ باشد.');
      return;
    }

    const payload: Partial<ApplianceItem> = {
      name: formName.trim(),
      name_en: formNameEn.trim(),
      name_ar: formNameAr.trim(),
      category: formCategory === 'NONE' ? null : formCategory,
      subcategory: formSubcategory.trim() || undefined,
      description: formDescription.trim(),
      default_power_w: power,
      default_daily_hours: hours,
      min_daily_hours: minHours,
      max_daily_hours: maxHours,
      default_quantity: qty,
      icon: formIcon.trim() || undefined,
      model_or_variant: formModel.trim() || undefined,
      image_url: formImageUrl.trim() || undefined,
      display_order: parseInt(formOrder, 10) || 0,
      is_active: formIsActive,
    };

    saveApplianceMutation.mutate(payload);
  };

  const resetVariantForm = () => {
    setEditingVariant(null);
    setVarName('');
    setVarNameEn('');
    setVarNameAr('');
    setVarModel('');
    setVarPower('');
    setVarHours('');
    setVarDefaultQuantity('1');
    setVarIsActive(true);
  };

  const handleOpenManageVariants = (app: ApplianceItem) => {
    setActiveApplianceForVariants(app);
    resetVariantForm();
    setVariantDialogOpen(true);
  };

  const handleEditVariantClick = (v: ApplianceVariantItem) => {
    setEditingVariant(v);
    setVarName(v.name);
    setVarNameEn(v.name_en || '');
    setVarNameAr(v.name_ar || '');
    setVarModel(v.model_identifier || '');
    setVarPower(v.power_w !== null ? String(v.power_w) : '');
    setVarHours(v.default_daily_hours !== null ? String(v.default_daily_hours) : '');
    setVarDefaultQuantity(v.default_quantity ? String(v.default_quantity) : '1');
    setVarIsActive(v.is_active);
  };

  if (appliancesLoading) return <PageLoading />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="کاتالوگ مصرف‌کننده‌های برقی"
        description="پایگاه داده معتبر توان الکتریکی، ساعات کارکرد روزانه و گونه‌های تجهیزات جهت محاسبه مهندسی نیروگاه خورشیدی."
      >
        {canEdit && (
          <Button onClick={handleOpenCreateAppliance} className="gap-2">
            <Plus className="h-4 w-4" />
            افزودن دستگاه جدید
          </Button>
        )}
      </PageHeader>

      {/* Filter and Search Bar */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="جستجو بر اساس نام یا گونه..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="pr-9"
              />
            </div>

            <Select
              value={categoryFilter}
              onValueChange={(val) => {
                setCategoryFilter(val || 'ALL');
                setPage(1);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="دسته‌بندی" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">همه دسته‌بندی‌ها</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={statusFilter}
              onValueChange={(val) => {
                setStatusFilter(val || 'ALL');
                setPage(1);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="وضعیت انتشار" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">همه وضعیت‌ها</SelectItem>
                <SelectItem value="ACTIVE">فقط فعال</SelectItem>
                <SelectItem value="INACTIVE">غیرفعال</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={completenessFilter}
              onValueChange={(val) => {
                setCompletenessFilter(val || 'ALL');
                setPage(1);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="کامل بودن اطلاعات" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">همه موارد</SelectItem>
                <SelectItem value="COMPLETE">دارای مقادیر پیش‌فرض (کامل)</SelectItem>
                <SelectItem value="INCOMPLETE">نیازمند پیکربندی توان/ساعت</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Error State */}
      {appliancesIsError && (
        <Card className="border-destructive/40 bg-destructive/5">
          <CardContent className="flex items-center justify-between gap-3 py-4 text-xs text-destructive">
            <span>خطا در دریافت کاتالوگ مصرف‌کننده‌ها از سرور.</span>
            <Button size="sm" variant="outline" onClick={() => refetchAppliances()}>
              تلاش مجدد
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Appliances List Table/Cards */}
      {filteredAppliances.length === 0 ? (
        <EmptyState
          title="هیچ مصرف‌کننده‌ای یافت نشد"
          message="با تغییر فیلترها یا افزودن دستگاه جدید کاتالوگ را تکمیل نمایید."
          action={
            canEdit
              ? {
                  label: 'افزودن دستگاه',
                  onClick: handleOpenCreateAppliance,
                }
              : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredAppliances.map((app) => (
            <Card key={app.id} className="relative flex flex-col justify-between overflow-hidden transition-all hover:border-primary/50">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-base font-bold text-foreground">
                      {app.name}
                    </CardTitle>
                    {app.name_en && (
                      <p className="font-mono text-xs text-muted-foreground" dir="ltr">
                        {app.name_en}
                      </p>
                    )}
                    {app.name_ar && (
                      <p className="text-xs text-muted-foreground" dir="rtl">
                        {app.name_ar}
                      </p>
                    )}
                    <div className="pt-1">
                      <AdminTranslationStatusBadges
                        name={app.name}
                        nameEn={app.name_en}
                        nameAr={app.name_ar}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Badge variant={app.is_active ? 'default' : 'secondary'} className="text-[10px]">
                      {app.is_active ? 'فعال' : 'غیرفعال'}
                    </Badge>
                    {app.is_complete ? (
                      <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-600 text-[10px] dark:text-emerald-400">
                        تکمیل
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="border-amber-500/30 bg-amber-500/10 text-amber-600 text-[10px] dark:text-amber-400">
                        ناقص
                      </Badge>
                    )}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-3 pb-4">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="rounded bg-muted px-2 py-0.5 font-medium">
                    {app.effective_category}
                  </span>
                  {app.subcategory && (
                    <>
                      <span>•</span>
                      <span>{app.subcategory}</span>
                    </>
                  )}
                </div>

                {/* Technical Ratings */}
                <div className="grid grid-cols-2 gap-2 rounded-lg border border-border/50 bg-muted/30 p-2.5 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Zap className="h-3.5 w-3.5 text-amber-500" />
                      <span>توان پیش‌فرض:</span>
                    </div>
                    <p className="font-mono font-bold text-foreground" dir="ltr">
                      {app.default_power_w !== null ? `${app.default_power_w} W` : 'تنظیم‌نشده'}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Clock className="h-3.5 w-3.5 text-blue-500" />
                      <span>ساعات کارکرد:</span>
                    </div>
                    <p className="font-mono font-bold text-foreground" dir="ltr">
                      {app.default_daily_hours !== null ? `${app.default_daily_hours} h/day` : 'تنظیم‌نشده'}
                    </p>
                  </div>
                </div>

                {/* Variants Badge & Link */}
                <div className="flex items-center justify-between border-t border-border/40 pt-2 text-xs">
                  <button
                    type="button"
                    onClick={() => handleOpenManageVariants(app)}
                    className="flex items-center gap-1.5 font-medium text-primary hover:underline"
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>{app.variants?.length || 0} گونه / مدل</span>
                    <ChevronRight className="h-3 w-3" />
                  </button>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    اولویت: {app.display_order}
                  </span>
                </div>

                {/* Action Buttons */}
                {canEdit && (
                  <div className="flex items-center justify-end gap-1.5 border-t border-border/40 pt-3">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => toggleApplianceActiveMutation.mutate(app.id)}
                      title={app.is_active ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
                    >
                      {app.is_active ? <XCircle className="h-4 w-4 text-amber-500" /> : <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleOpenEditAppliance(app)}
                      className="gap-1 text-xs"
                    >
                      <Edit className="h-3.5 w-3.5" />
                      ویرایش
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setDeleteTarget(app)}
                      className="text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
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
          data-testid="appliances-pagination"
        >
          <span className="text-muted-foreground">
            صفحه {page} از {totalPages} (مجموع {totalAppliancesCount} دستگاه)
          </span>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1 || appliancesFetching}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              قبلی
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages || appliancesFetching}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              بعدی
            </Button>
          </div>
        </div>
      )}

      {/* Appliance Create / Edit Modal */}
      <Dialog open={applianceDialogOpen} onOpenChange={setApplianceDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingAppliance ? `ویرایش مصرف‌کننده: ${editingAppliance.name}` : 'افزودن مصرف‌کننده جدید به کاتالوگ'}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmitAppliance} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="app-name">نام فارسی دستگاه *</Label>
                <Input
                  id="app-name"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="مثال: یخچال معمولی"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="app-name-en">نام انگلیسی (لاتین)</Label>
                <Input
                  id="app-name-en"
                  value={formNameEn}
                  onChange={(e) => setFormNameEn(e.target.value)}
                  placeholder="e.g. Standard Refrigerator"
                  dir="ltr"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="app-name-ar">نام عربی (اختیاری)</Label>
                <Input
                  id="app-name-ar"
                  value={formNameAr}
                  onChange={(e) => setFormNameAr(e.target.value)}
                  placeholder="مثال: ثلاجة عادية"
                  dir="rtl"
                />
              </div>
            </div>

            <AdminTranslationStatusBadges
              name={formName}
              nameEn={formNameEn}
              nameAr={formNameAr}
              showFallbackPreview
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>دسته‌بندی</Label>
                <Select value={formCategory} onValueChange={(val) => setFormCategory(val || 'NONE')}>
                  <SelectTrigger>
                    <SelectValue placeholder="انتخاب دسته‌بندی" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">بدون دسته‌بندی (متفرقه)</SelectItem>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="app-subcat">زیردسته (اختیاری)</Label>
                <Input
                  id="app-subcat"
                  value={formSubcategory}
                  onChange={(e) => setFormSubcategory(e.target.value)}
                  placeholder="مثال: خانگی، سرمایشی"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="app-power">توان نامی پیش‌فرض (وات)</Label>
                <Input
                  id="app-power"
                  type="number"
                  step="0.1"
                  min="0"
                  value={formPower}
                  onChange={(e) => setFormPower(e.target.value)}
                  placeholder="مثال: 150"
                  dir="ltr"
                />
                <span className="text-[11px] text-muted-foreground">
                  در صورت خالی ماندن، دستگاه به عنوان نیازمند پیکربندی علامت می‌خورد.
                </span>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="app-hours">میانگین ساعات کارکرد در روز (h/day)</Label>
                <Input
                  id="app-hours"
                  type="number"
                  step="0.1"
                  min="0"
                  max="24"
                  value={formHours}
                  onChange={(e) => setFormHours(e.target.value)}
                  placeholder="مثال: 8.0"
                  dir="ltr"
                />
                <span className="text-[11px] text-muted-foreground">
                  بین ۰.۰۱ تا ۲۴.۰۰ ساعت در روز.
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="app-min-hours">حداقل ساعت پیشنهادی (اختیاری)</Label>
                <Input
                  id="app-min-hours"
                  type="number"
                  step="0.1"
                  min="0"
                  max="24"
                  value={formMinHours}
                  onChange={(e) => setFormMinHours(e.target.value)}
                  placeholder="0.0"
                  dir="ltr"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="app-max-hours">حداکثر ساعت پیشنهادی (اختیاری)</Label>
                <Input
                  id="app-max-hours"
                  type="number"
                  step="0.1"
                  min="0"
                  max="24"
                  value={formMaxHours}
                  onChange={(e) => setFormMaxHours(e.target.value)}
                  placeholder="24.0"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="app-qty">تعداد پیش‌فرض</Label>
                <Input
                  id="app-qty"
                  type="number"
                  min="1"
                  value={formDefaultQuantity}
                  onChange={(e) => setFormDefaultQuantity(e.target.value)}
                  placeholder="1"
                  dir="ltr"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="app-icon">شناسه آیکون / وکتور ایزومتریک</Label>
                <Input
                  id="app-icon"
                  value={formIcon}
                  onChange={(e) => setFormIcon(e.target.value)}
                  placeholder="lighting, refrigerator, tv, ac, cooler..."
                  dir="ltr"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="app-model">شناسه مدل یا تیپ (اختیاری)</Label>
                <Input
                  id="app-model"
                  value={formModel}
                  onChange={(e) => setFormModel(e.target.value)}
                  placeholder="مثال: 8000 BTU یا LED 43"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="app-order">ترتیب نمایش در ماشین‌حساب</Label>
                <Input
                  id="app-order"
                  type="number"
                  value={formOrder}
                  onChange={(e) => setFormOrder(e.target.value)}
                  dir="ltr"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="app-image">آدرس تصویر دستگاه (جهت نمایش گرافیکی شماتیک آینده)</Label>
              <Input
                id="app-image"
                value={formImageUrl}
                onChange={(e) => setFormImageUrl(e.target.value)}
                placeholder="https://... یا مسیر رسانه"
                dir="ltr"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="app-desc">توضیحات و یادداشت فنی</Label>
              <Textarea
                id="app-desc"
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="توضیحات کاربری..."
                rows={2}
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <input
                type="checkbox"
                id="app-active"
                checked={formIsActive}
                onChange={(e) => setFormIsActive(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-primary"
              />
              <Label htmlFor="app-active" className="cursor-pointer text-sm">
                فعال و قابل انتخاب در ماشین‌حساب خورشیدی
              </Label>
            </div>

            <DialogFooter className="gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => setApplianceDialogOpen(false)}>
                انصراف
              </Button>
              <Button type="submit" disabled={saveApplianceMutation.isPending}>
                {saveApplianceMutation.isPending ? 'در حال ذخیره...' : 'ذخیره مشخصات'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Appliance Variants Modal */}
      <Dialog open={variantDialogOpen} onOpenChange={setVariantDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              مدیریت گونه‌ها و مدل‌های دستگاه: {currentApplianceForVariants?.name}
            </DialogTitle>
          </DialogHeader>

          {currentApplianceForVariants && (
            <div className="space-y-6">
              {/* Existing Variants Table */}
              <div className="rounded-lg border border-border">
                <div className="bg-muted/40 p-3 text-xs font-semibold text-muted-foreground">
                  گونه‌های تعریف‌شده ({currentApplianceForVariants.variants?.length || 0})
                </div>
                {(!currentApplianceForVariants.variants || currentApplianceForVariants.variants.length === 0) ? (
                  <div className="p-4 text-center text-xs text-muted-foreground">
                    هیچ گونه یا مدلی برای این دستگاه تعریف نشده است. فرم زیر را برای افزودن گونه پر نمایید.
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {currentApplianceForVariants.variants.map((v) => (
                      <div key={v.id} className="flex items-center justify-between p-3 text-xs">
                        <div>
                          <p className="font-bold text-foreground">{v.name}</p>
                          {(v.name_en || v.name_ar) && (
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                              {v.name_en && <span dir="ltr">EN: {v.name_en}</span>}
                              {v.name_ar && <span dir="rtl">AR: {v.name_ar}</span>}
                            </div>
                          )}
                          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                            {v.model_identifier && <span>کد: {v.model_identifier}</span>}
                            <span>•</span>
                            <span className="font-mono">{v.power_w !== null ? `${v.power_w} W` : '-'}</span>
                            <span>•</span>
                            <span className="font-mono">{v.default_daily_hours !== null ? `${v.default_daily_hours} h/day` : '-'}</span>
                          </div>
                          <div className="mt-1">
                            <AdminTranslationStatusBadges
                              name={v.name}
                              nameEn={v.name_en}
                              nameAr={v.name_ar}
                            />
                          </div>
                        </div>

                        {canEdit && (
                          <div className="flex items-center gap-1.5">
                            <Badge variant={v.is_active ? 'default' : 'secondary'} className="text-[10px]">
                              {v.is_active ? 'فعال' : 'غیرفعال'}
                            </Badge>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleEditVariantClick(v)}
                            >
                              <Edit className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive hover:bg-destructive/10"
                              onClick={() => setDeleteVariantTarget(v)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Add / Edit Variant Form */}
              {canEdit && (
                <div className="rounded-lg border border-border p-4 bg-muted/20 space-y-3">
                  <h4 className="text-sm font-bold text-foreground">
                    {editingVariant ? `ویرایش گونه: ${editingVariant.name}` : 'افزودن گونه / مدل جدید'}
                  </h4>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <Label className="text-xs">نام گونه (فارسی) *</Label>
                      <Input
                        value={varName}
                        onChange={(e) => setVarName(e.target.value)}
                        placeholder="مثال: لامپ ۴۰ وات رشته‌ای"
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">نام گونه (انگلیسی)</Label>
                      <Input
                        value={varNameEn}
                        onChange={(e) => setVarNameEn(e.target.value)}
                        placeholder="e.g. 40W Bulb"
                        className="h-8 text-xs"
                        dir="ltr"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">نام گونه (عربی)</Label>
                      <Input
                        value={varNameAr}
                        onChange={(e) => setVarNameAr(e.target.value)}
                        placeholder="مثال: مصباح 40 واط"
                        className="h-8 text-xs"
                        dir="rtl"
                      />
                    </div>
                  </div>

                  <AdminTranslationStatusBadges
                    name={varName}
                    nameEn={varNameEn}
                    nameAr={varNameAr}
                    showFallbackPreview
                  />

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-xs">شناسه مدل / تیپ</Label>
                      <Input
                        value={varModel}
                        onChange={(e) => setVarModel(e.target.value)}
                        placeholder="e.g. 40W"
                        className="h-8 text-xs font-mono"
                        dir="ltr"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">توان مصرفی (وات) *</Label>
                      <Input
                        type="number"
                        step="0.1"
                        min="0"
                        value={varPower}
                        onChange={(e) => setVarPower(e.target.value)}
                        placeholder="40"
                        className="h-8 text-xs font-mono"
                        dir="ltr"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <Label className="text-xs">میانگین ساعات کارکرد (h/day)</Label>
                      <Input
                        type="number"
                        step="0.1"
                        min="0"
                        max="24"
                        value={varHours}
                        onChange={(e) => setVarHours(e.target.value)}
                        placeholder="6.0"
                        className="h-8 text-xs font-mono"
                        dir="ltr"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">تعداد پیش‌فرض</Label>
                      <Input
                        type="number"
                        min="1"
                        value={varDefaultQuantity}
                        onChange={(e) => setVarDefaultQuantity(e.target.value)}
                        placeholder="1"
                        className="h-8 text-xs font-mono"
                        dir="ltr"
                      />
                    </div>
                    <div className="flex items-center gap-2 pt-5">
                      <input
                        type="checkbox"
                        id="var-active"
                        checked={varIsActive}
                        onChange={(e) => setVarIsActive(e.target.checked)}
                        className="h-4 w-4 rounded border-gray-300 text-primary"
                      />
                      <Label htmlFor="var-active" className="cursor-pointer text-xs">
                        گونه فعال است
                      </Label>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    {editingVariant && (
                      <Button size="sm" variant="ghost" onClick={resetVariantForm} className="text-xs">
                        انصراف از ویرایش
                      </Button>
                    )}
                    <Button
                      size="sm"
                      onClick={() => {
                        if (!varName.trim()) {
                          toast.error('وارد کردن نام گونه الزامی است.');
                          return;
                        }
                        saveVariantMutation.mutate();
                      }}
                      disabled={saveVariantMutation.isPending}
                      className="text-xs"
                    >
                      {editingVariant ? 'به‌روزرسانی گونه' : 'ثبت گونه جدید'}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setVariantDialogOpen(false)}>
              بستن
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Appliance Confirm Dialog */}
      <ConfirmDialog
        open={!!deleteTarget}
        title="حذف دستگاه از کاتالوگ"
        description={`آیا از حذف دستگاه "${deleteTarget?.name}" و کلیه گونه‌های وابسته به آن اطمینان دارید؟ این عمل غیرقابل بازگشت است.`}
        confirmText="حذف قطعی"
        cancelText="انصراف"
        variant="destructive"
        onConfirm={() => deleteTarget && deleteApplianceMutation.mutate(deleteTarget.id)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      />

      {/* Delete Variant Confirm Dialog */}
      <ConfirmDialog
        open={!!deleteVariantTarget}
        title="حذف گونه دستگاه"
        description={`آیا از حذف گونه "${deleteVariantTarget?.name}" اطمینان دارید؟`}
        confirmText="حذف گونه"
        cancelText="انصراف"
        variant="destructive"
        onConfirm={() => deleteVariantTarget && deleteVariantMutation.mutate(deleteVariantTarget.id)}
        onOpenChange={(open) => !open && setDeleteVariantTarget(null)}
      />
    </div>
  );
}
