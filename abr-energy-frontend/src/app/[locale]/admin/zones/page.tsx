'use client';

import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  adminCalculatorApi,
  SolarZoneItem,
  CityItem,
  ProvinceItem,
  CityImportStats,
} from '@/api/calculator';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useLocale } from '@/i18n';
import {
  OFFICIAL_PSH_ZONES,
  getLocalizedZoneName,
  getOfficialZoneColor,
} from '@/lib/psh-zones';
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
import { PageHeader, PageLoading } from '@/components/shared';
import { toast } from 'sonner';
import {
  Sun,
  MapPin,
  Search,
  Plus,
  Edit,
  Trash2,
  FileSpreadsheet,
  CheckCircle2,
  RotateCcw,
  CheckSquare,
  Square,
} from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { canManageZoning } from '@/lib/admin-permissions';

export default function AdminZonesPage() {
  const { t, locale, dir, isRTL } = useLocale();
  const tf = (key: string, params: Record<string, string | number> = {}) => {
    let text = t(key);
    for (const [k, v] of Object.entries(params)) {
      text = text.replace(`{${k}}`, String(v));
    }
    return text;
  };
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const canEdit = canManageZoning(user?.role);

  // Active Tab: 'cities' | 'zones' | 'import'
  const [activeTab, setActiveTab] = useState<'cities' | 'zones' | 'import'>('cities');

  // Cities Filters & State
  const [searchCity, setSearchCity] = useState('');
  const debouncedSearchCity = useDebouncedValue(searchCity, 300);
  const [provinceFilter, setProvinceFilter] = useState('ALL');
  const [zoneFilter, setZoneFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 25;

  // Selection for Bulk Assign
  const [selectedCityIds, setSelectedCityIds] = useState<string[]>([]);
  const [bulkZoneId, setBulkZoneId] = useState<string>('NONE');

  // Zone Modal State
  const [zoneDialogOpen, setZoneDialogOpen] = useState(false);
  const [editingZone, setEditingZone] = useState<SolarZoneItem | null>(null);
  const [deleteZoneTarget, setDeleteZoneTarget] = useState<SolarZoneItem | null>(null);

  // Zone Form Fields
  const [zCode, setZCode] = useState('');
  const [zName, setZName] = useState('');
  const [zDisplayName, setZDisplayName] = useState('');
  const [zPsh, setZPsh] = useState('6.00');
  const [zColor, setZColor] = useState(OFFICIAL_PSH_ZONES.zone_1.color);
  const [zMinPsh, setZMinPsh] = useState('');
  const [zMaxPsh, setZMaxPsh] = useState('');
  const [zDesc, setZDesc] = useState('');
  const [zOrder, setZOrder] = useState('0');
  const [zIsActive, setZIsActive] = useState(true);

  // City Edit Modal State
  const [cityDialogOpen, setCityDialogOpen] = useState(false);
  const [editingCity, setEditingCity] = useState<CityItem | null>(null);
  const [cName, setCName] = useState('');
  const [cNameEn, setCNameEn] = useState('');
  const [cPsh, setCPsh] = useState('');
  const [cZoneId, setCZoneId] = useState<string>('NONE');
  const [cTemp, setCTemp] = useState('');
  const [cTilt, setCTilt] = useState('');

  // Import State
  const [importStats, setImportStats] = useState<CityImportStats | null>(null);
  const [autoAssignOnImport, setAutoAssignOnImport] = useState(false);

  // Queries
  const { data: provincesData } = useQuery({
    queryKey: ['admin-provinces'],
    queryFn: () => adminCalculatorApi.listProvinces(),
  });

  const { data: zonesData } = useQuery({
    queryKey: ['admin-zones'],
    queryFn: () => adminCalculatorApi.listZones({ page_size: 100 }),
  });

  const citiesQueryParams = useMemo(() => {
    const params: Record<string, string | number | boolean> = {
      page,
      page_size: pageSize,
    };
    const q = debouncedSearchCity.trim();
    if (q) params.search = q;
    if (provinceFilter !== 'ALL') params.province = provinceFilter;
    if (zoneFilter === 'UNASSIGNED') {
      params.unassigned_zone = 'true';
    } else if (zoneFilter !== 'ALL') {
      params.zone = zoneFilter;
    }
    return params;
  }, [page, pageSize, debouncedSearchCity, provinceFilter, zoneFilter]);

  const {
    data: citiesData,
    isLoading: citiesLoading,
    isFetching: citiesFetching,
    isError: citiesIsError,
    refetch: refetchCities,
  } = useQuery({
    queryKey: ['admin-cities', citiesQueryParams],
    queryFn: () => adminCalculatorApi.listCities(citiesQueryParams),
  });

  const provinces: ProvinceItem[] = useMemo(() => {
    if (!provincesData) return [];
    if (Array.isArray(provincesData)) return provincesData;
    const paginated = provincesData as { results?: ProvinceItem[] };
    if (Array.isArray(paginated.results)) return paginated.results;
    return [];
  }, [provincesData]);

  const zones: SolarZoneItem[] = useMemo(() => {
    if (!zonesData) return [];
    if (Array.isArray(zonesData)) return zonesData;
    const paginated = zonesData as { results?: SolarZoneItem[] };
    if (Array.isArray(paginated.results)) return paginated.results;
    return [];
  }, [zonesData]);

  const isServerPaginated = Boolean(
    citiesData && !Array.isArray(citiesData) && typeof (citiesData as { count?: unknown }).count === 'number'
  );

  const rawCities: CityItem[] = useMemo(() => {
    if (!citiesData) return [];
    if (Array.isArray(citiesData)) return citiesData;
    const paginated = citiesData as { results?: CityItem[] };
    if (Array.isArray(paginated.results)) return paginated.results;
    return [];
  }, [citiesData]);

  // Filtered Cities (server-driven when DRF paginated envelope is returned; client fallback for raw arrays)
  const filteredCities = useMemo(() => {
    if (isServerPaginated) return rawCities;
    return rawCities.filter((city) => {
      const q = searchCity.trim().toLowerCase();
      if (q) {
        const matchesName = city.name.toLowerCase().includes(q);
        const matchesNameEn = city.name_en?.toLowerCase().includes(q);
        const matchesProv = city.province_name?.toLowerCase().includes(q);
        if (!matchesName && !matchesNameEn && !matchesProv) return false;
      }
      if (provinceFilter !== 'ALL' && city.province !== provinceFilter) {
        return false;
      }
      if (zoneFilter === 'UNASSIGNED') {
        if (city.zone) return false;
      } else if (zoneFilter !== 'ALL' && city.zone !== zoneFilter) {
        return false;
      }
      return true;
    });
  }, [isServerPaginated, rawCities, searchCity, provinceFilter, zoneFilter]);

  const totalCitiesCount = useMemo(() => {
    if (isServerPaginated) {
      return Number((citiesData as { count: number }).count) || 0;
    }
    return filteredCities.length;
  }, [isServerPaginated, citiesData, filteredCities.length]);

  const totalAllCitiesCount = useMemo(() => {
    const provTotal = provinces.reduce((sum, p) => sum + (Number(p.cities_count) || 0), 0);
    return provTotal > 0 ? provTotal : totalCitiesCount;
  }, [provinces, totalCitiesCount]);

  // Paginated Cities
  const paginatedCities = useMemo(() => {
    if (isServerPaginated) return filteredCities;
    const start = (page - 1) * pageSize;
    return filteredCities.slice(start, start + pageSize);
  }, [isServerPaginated, filteredCities, page, pageSize]);

  const totalPages = Math.max(1, Math.ceil(totalCitiesCount / pageSize));

  // Mutations
  const saveZoneMutation = useMutation({
    mutationFn: async () => {
      const payload: Partial<SolarZoneItem> = {
        code: zCode.trim(),
        name: zName.trim(),
        display_name: zDisplayName.trim(),
        psh_value: parseFloat(zPsh),
        color: zColor.trim(),
        min_psh: zMinPsh ? parseFloat(zMinPsh) : null,
        max_psh: zMaxPsh ? parseFloat(zMaxPsh) : null,
        description: zDesc.trim(),
        display_order: parseInt(zOrder, 10) || 0,
        is_active: zIsActive,
      };

      if (editingZone) {
        return adminCalculatorApi.updateZone(editingZone.id, payload);
      }
      return adminCalculatorApi.createZone(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-zones'] });
      queryClient.invalidateQueries({ queryKey: ['admin-cities'] });
      toast.success(
        editingZone ? t('admin_zones.toast_zone_updated') : t('admin_zones.toast_zone_created')
      );
      setZoneDialogOpen(false);
      resetZoneForm();
    },
    onError: (err: unknown) => {
      const axiosError = err as { response?: { data?: { errors?: unknown } } & { data?: unknown }; message?: string };
      const detail = axiosError?.response?.data?.errors || axiosError?.response?.data || axiosError?.message || 'Error';
      toast.error(
        tf('admin_zones.toast_zone_save_error', {
          detail: typeof detail === 'object' ? JSON.stringify(detail) : String(detail),
        })
      );
    },
  });

  const deleteZoneMutation = useMutation({
    mutationFn: (id: string) => adminCalculatorApi.deleteZone(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-zones'] });
      queryClient.invalidateQueries({ queryKey: ['admin-cities'] });
      toast.success(t('admin_zones.toast_zone_deleted'));
      setDeleteZoneTarget(null);
    },
    onError: () => toast.error(t('admin_zones.toast_zone_delete_error')),
  });

  const updateCityMutation = useMutation({
    mutationFn: async () => {
      if (!editingCity) return;
      const payload: Partial<CityItem> = {
        name: cName.trim(),
        name_en: cNameEn.trim() || undefined,
        psh: parseFloat(cPsh),
        zone: cZoneId === 'NONE' ? null : cZoneId,
        average_temperature: cTemp ? parseFloat(cTemp) : null,
        optimum_tilt: cTilt ? parseInt(cTilt, 10) : null,
      };
      return adminCalculatorApi.updateCity(editingCity.id, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-cities'] });
      toast.success(t('admin_zones.toast_city_updated'));
      setCityDialogOpen(false);
      setEditingCity(null);
    },
    onError: (err: unknown) => {
      const axiosError = err as { response?: { data?: { errors?: unknown } } & { data?: unknown }; message?: string };
      const detail = axiosError?.response?.data?.errors || axiosError?.response?.data || axiosError?.message || 'Error';
      toast.error(
        tf('admin_zones.toast_city_save_error', {
          detail: typeof detail === 'object' ? JSON.stringify(detail) : String(detail),
        })
      );
    },
  });

  const bulkAssignMutation = useMutation({
    mutationFn: async () => {
      const zoneId = bulkZoneId === 'NONE' ? null : bulkZoneId;
      return adminCalculatorApi.bulkAssignZone(selectedCityIds, zoneId);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-cities'] });
      queryClient.invalidateQueries({ queryKey: ['admin-zones'] });
      toast.success(res.message);
      setSelectedCityIds([]);
    },
    onError: () => toast.error(t('admin_zones.toast_bulk_assign_error')),
  });

  const runImportMutation = useMutation({
    mutationFn: () => adminCalculatorApi.triggerExcelImport({ assign_zones: autoAssignOnImport }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-cities'] });
      queryClient.invalidateQueries({ queryKey: ['admin-provinces'] });
      queryClient.invalidateQueries({ queryKey: ['admin-zones'] });
      setImportStats(res.stats);
      toast.success(res.message);
    },
    onError: (err: unknown) => {
      const axiosError = err as { response?: { data?: { detail?: unknown } } & { data?: unknown }; message?: string };
      const detail = axiosError?.response?.data?.detail || axiosError?.response?.data || axiosError?.message || 'Error';
      toast.error(
        tf('admin_zones.toast_import_error', {
          detail: typeof detail === 'object' ? JSON.stringify(detail) : String(detail),
        })
      );
    },
  });

  const resetZoneForm = () => {
    setEditingZone(null);
    setZCode('');
    setZName('');
    setZDisplayName('');
    setZPsh('6.00');
    setZColor(OFFICIAL_PSH_ZONES.zone_1.color);
    setZMinPsh('');
    setZMaxPsh('');
    setZDesc('');
    setZOrder('0');
    setZIsActive(true);
  };

  const handleOpenEditZone = (z: SolarZoneItem) => {
    setEditingZone(z);
    setZCode(z.code);
    setZName(z.name);
    setZDisplayName(z.display_name);
    setZPsh(String(z.psh_value));
    setZColor(z.color);
    setZMinPsh(z.min_psh !== null && z.min_psh !== undefined ? String(z.min_psh) : '');
    setZMaxPsh(z.max_psh !== null && z.max_psh !== undefined ? String(z.max_psh) : '');
    setZDesc(z.description || '');
    setZOrder(String(z.display_order));
    setZIsActive(z.is_active);
    setZoneDialogOpen(true);
  };

  const handleOpenEditCity = (c: CityItem) => {
    setEditingCity(c);
    setCName(c.name);
    setCNameEn(c.name_en || '');
    setCPsh(String(c.psh));
    setCZoneId(c.zone || 'NONE');
    setCTemp(c.average_temperature !== null && c.average_temperature !== undefined ? String(c.average_temperature) : '');
    setCTilt(c.optimum_tilt !== null && c.optimum_tilt !== undefined ? String(c.optimum_tilt) : '');
    setCityDialogOpen(true);
  };

  const toggleSelectCity = (id: string) => {
    setSelectedCityIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAllVisible = () => {
    const visibleIds = paginatedCities.map((c) => c.id);
    const allSelected = visibleIds.every((id) => selectedCityIds.includes(id));
    if (allSelected) {
      setSelectedCityIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedCityIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  if (citiesLoading) return <PageLoading />;

  return (
    <div className="space-y-6" dir={dir}>
      <PageHeader
        title={t('admin_zones.page_title')}
        description={t('admin_zones.page_description')}
      />

      {/* Navigation Tabs */}
      <div className="flex border-b border-border">
        <button
          type="button"
          onClick={() => setActiveTab('cities')}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
            activeTab === 'cities'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <MapPin className="h-4 w-4" />
          <span>{tf('admin_zones.tab_cities', { count: totalAllCitiesCount })}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('zones')}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
            activeTab === 'zones'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <Sun className="h-4 w-4" />
          <span>{tf('admin_zones.tab_zones', { count: zones.length })}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('import')}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
            activeTab === 'import'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <FileSpreadsheet className="h-4 w-4" />
          <span>{t('admin_zones.tab_import')}</span>
        </button>
      </div>

      {/* TAB 1: CITIES LIST & MANAGEMENT */}
      {activeTab === 'cities' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <Card>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="relative">
                  <Search
                    className={`absolute top-2.5 h-4 w-4 text-muted-foreground ${
                      isRTL ? 'right-3' : 'left-3'
                    }`}
                  />
                  <Input
                    placeholder={t('admin_zones.search_placeholder')}
                    value={searchCity}
                    onChange={(e) => {
                      setSearchCity(e.target.value);
                      setPage(1);
                    }}
                    className={isRTL ? 'pr-9' : 'pl-9'}
                  />
                </div>

                <Select
                  value={provinceFilter}
                  onValueChange={(val) => {
                    setProvinceFilter(val || 'ALL');
                    setPage(1);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t('admin_zones.province_placeholder')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">{t('admin_zones.all_provinces')}</SelectItem>
                    {provinces.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {locale === 'en' && p.name_en ? p.name_en : p.name} ({p.cities_count || 0})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select
                  value={zoneFilter}
                  onValueChange={(val) => {
                    setZoneFilter(val || 'ALL');
                    setPage(1);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t('admin_zones.zone_placeholder')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">{t('admin_zones.all_zones')}</SelectItem>
                    <SelectItem value="UNASSIGNED">{t('admin_zones.unassigned_zone')}</SelectItem>
                    {zones.map((z) => (
                      <SelectItem key={z.id} value={z.id}>
                        {getLocalizedZoneName(z, locale) || z.name} - {z.psh_value} PSH
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    {tf('admin_zones.showing_cities', {
                      shown: paginatedCities.length,
                      total: totalCitiesCount,
                    })}
                  </span>
                  {selectedCityIds.length > 0 && (
                    <Badge variant="outline" className="border-primary text-primary">
                      {tf('admin_zones.selected_cities_badge', { count: selectedCityIds.length })}
                    </Badge>
                  )}
                </div>
              </div>

              {/* Bulk Assign Bar */}
              {canEdit && selectedCityIds.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-primary/30 bg-primary/5 p-3 text-xs">
                  <span className="font-semibold text-foreground">
                    {tf('admin_zones.bulk_assign_label', { count: selectedCityIds.length })}
                  </span>
                  <Select value={bulkZoneId} onValueChange={(val) => setBulkZoneId(val || 'NONE')}>
                    <SelectTrigger className="h-8 w-48 text-xs bg-background">
                      <SelectValue placeholder={t('admin_zones.select_zone_placeholder')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NONE">{t('admin_zones.clear_zone_option')}</SelectItem>
                      {zones.map((z) => (
                        <SelectItem key={z.id} value={z.id}>
                          {getLocalizedZoneName(z, locale) || z.name} ({z.psh_value} PSH)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    size="sm"
                    onClick={() => bulkAssignMutation.mutate()}
                    disabled={bulkAssignMutation.isPending}
                    className="h-8 text-xs"
                  >
                    {t('admin_zones.apply_assignment')}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setSelectedCityIds([])}
                    className="h-8 text-xs text-muted-foreground"
                  >
                    {t('admin_zones.clear_selection')}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Error Banner */}
          {citiesIsError && (
            <Card className="border-destructive/40 bg-destructive/5">
              <CardContent className="flex items-center justify-between gap-3 py-4 text-xs text-destructive">
                <span>{t('admin_zones.cities_fetch_error')}</span>
                <Button size="sm" variant="outline" onClick={() => refetchCities()}>
                  {t('admin_zones.retry')}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Cities Table */}
          <Card>
            <div className="overflow-x-auto">
              <table className={`w-full text-xs ${isRTL ? 'text-right' : 'text-left'}`}>
                <thead className="border-b border-border bg-muted/40 font-semibold text-muted-foreground">
                  <tr>
                    {canEdit && (
                      <th className="p-3 w-10 text-center">
                        <button
                          type="button"
                          onClick={toggleSelectAllVisible}
                          className="text-muted-foreground hover:text-foreground"
                          title={t('admin_zones.select_all_rows')}
                        >
                          {paginatedCities.length > 0 &&
                          paginatedCities.every((c) => selectedCityIds.includes(c.id)) ? (
                            <CheckSquare className="h-4 w-4 text-primary" />
                          ) : (
                            <Square className="h-4 w-4" />
                          )}
                        </button>
                      </th>
                    )}
                    <th className="p-3">{t('admin_zones.col_city')}</th>
                    <th className="p-3">{t('admin_zones.col_province')}</th>
                    <th className="p-3 text-center">{t('admin_zones.col_psh')}</th>
                    <th className="p-3 text-center">{t('admin_zones.col_tilt')}</th>
                    <th className="p-3 text-center">{t('admin_zones.col_temp')}</th>
                    <th className="p-3">{t('admin_zones.col_zone')}</th>
                    <th className="p-3 font-mono" dir="ltr">{t('admin_zones.col_coords')}</th>
                    {canEdit && (
                      <th className={`p-3 ${isRTL ? 'text-left' : 'text-right'}`}>
                        {t('admin_zones.col_actions')}
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {paginatedCities.length === 0 ? (
                    <tr>
                      <td colSpan={canEdit ? 9 : 8} className="p-8 text-center text-muted-foreground">
                        {t('admin_zones.empty_cities')}
                      </td>
                    </tr>
                  ) : (
                    paginatedCities.map((city) => (
                      <tr
                        key={city.id}
                        className={`transition-colors hover:bg-muted/30 ${
                          selectedCityIds.includes(city.id) ? 'bg-primary/5' : ''
                        }`}
                      >
                        {canEdit && (
                          <td className="p-3 text-center">
                            <input
                              type="checkbox"
                              checked={selectedCityIds.includes(city.id)}
                              onChange={() => toggleSelectCity(city.id)}
                              className="h-4 w-4 rounded border-gray-300 text-primary"
                            />
                          </td>
                        )}
                        <td className="p-3 font-bold text-foreground">
                          {locale === 'en' && city.name_en ? city.name_en : city.name}
                          {city.name_en && locale !== 'en' && (
                            <span className="block font-mono text-[10px] text-muted-foreground" dir="ltr">
                              {city.name_en}
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-muted-foreground">{city.province_name}</td>
                        <td className="p-3 text-center font-mono font-bold text-foreground tabular-nums-tech" dir="ltr">
                          <span className="rounded bg-muted px-2 py-0.5">{city.psh}</span>
                        </td>
                        <td className="p-3 text-center font-mono text-muted-foreground" dir="ltr">
                          {city.optimum_tilt !== null && city.optimum_tilt !== undefined ? `${city.optimum_tilt}°` : '-'}
                        </td>
                        <td className="p-3 text-center font-mono text-muted-foreground" dir="ltr">
                          {city.average_temperature !== null && city.average_temperature !== undefined ? `${city.average_temperature} °C` : '-'}
                        </td>
                        <td className="p-3">
                          {city.zone ? (
                            <div className="flex items-center gap-1.5">
                              <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: getOfficialZoneColor(city.zone_code, city.zone_color) }}
                              />
                              <span className="font-medium text-foreground">
                                {getLocalizedZoneName(city, locale) || city.zone_name}
                              </span>
                            </div>
                          ) : (
                            <Badge variant="outline" className="border-dashed text-[10px] text-muted-foreground">
                              {t('admin_zones.unassigned_badge')}
                            </Badge>
                          )}
                        </td>
                        <td className="p-3 font-mono text-[11px] text-muted-foreground" dir="ltr">
                          {city.latitude ? `${city.latitude}, ${city.longitude}` : '-'}
                        </td>
                        {canEdit && (
                          <td className={`p-3 ${isRTL ? 'text-left' : 'text-right'}`}>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleOpenEditCity(city)}
                              className="h-7 text-xs"
                            >
                              <Edit className="h-3.5 w-3.5" />
                            </Button>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-border p-4 text-xs" data-testid="cities-pagination">
                <span className="text-muted-foreground">
                  {tf('admin_zones.pagination_summary', {
                    page,
                    totalPages,
                    total: totalCitiesCount,
                  })}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page <= 1 || citiesFetching}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    {t('admin_zones.prev')}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page >= totalPages || citiesFetching}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    {t('admin_zones.next')}
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* TAB 2: SOLAR RADIATION ZONES */}
      {activeTab === 'zones' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {t('admin_zones.zones_intro')}
            </p>
            {canEdit && (
              <Button onClick={() => { resetZoneForm(); setZoneDialogOpen(true); }} className="gap-2">
                <Plus className="h-4 w-4" />
                {t('admin_zones.create_zone')}
              </Button>
            )}
          </div>

          {zones.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-sm text-muted-foreground">
                {t('admin_zones.empty_zones')}
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              {zones.map((zone) => {
                const zoneColor = getOfficialZoneColor(zone.code, zone.color);
                const localizedName = getLocalizedZoneName(zone, locale) || zone.name;
                return (
                  <Card key={zone.id} className="relative overflow-hidden transition-all hover:border-primary/50">
                    <div
                      className="h-2 w-full"
                      style={{ backgroundColor: zoneColor }}
                    />
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <CardTitle className="text-base font-bold text-foreground">
                            {localizedName}
                          </CardTitle>
                          <p className="text-xs text-muted-foreground">{zone.display_name}</p>
                        </div>
                        <Badge
                          variant="outline"
                          className="font-mono text-xs font-bold text-foreground gap-1.5"
                          style={{ backgroundColor: `${zoneColor}18`, borderColor: `${zoneColor}55` }}
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: zoneColor }}
                          />
                          {zone.psh_value} PSH
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3 text-xs">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-muted-foreground">
                          <span>{t('admin_zones.connected_cities')}</span>
                          <span className="font-bold text-foreground">
                            {tf('admin_zones.cities_unit', { count: zone.cities_count || 0 })}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-muted-foreground">
                          <span>{t('admin_zones.psh_range')}</span>
                          <span className="font-mono" dir="ltr">
                            {zone.min_psh ?? '-'} ~ {zone.max_psh ?? '-'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-muted-foreground">
                          <span>{t('admin_zones.hex_color')}</span>
                          <span className="font-mono" dir="ltr">{zoneColor}</span>
                        </div>
                      </div>

                      {zone.description && (
                        <p className="rounded bg-muted/40 p-2 text-[11px] text-muted-foreground">
                          {zone.description}
                        </p>
                      )}

                      {canEdit && (
                        <div className="flex items-center justify-end gap-1.5 border-t border-border/40 pt-3">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleOpenEditZone(zone)}
                            className="text-xs gap-1"
                          >
                            <Edit className="h-3.5 w-3.5" />
                            {t('admin_zones.edit')}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDeleteZoneTarget(zone)}
                            className="text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: EXCEL IMPORT & VERIFICATION TOOL */}
      {activeTab === 'import' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <FileSpreadsheet className="h-5 w-5 text-emerald-500" />
                <span>{t('admin_zones.import_title')}</span>
              </CardTitle>
              <CardDescription>
                {t('admin_zones.import_description')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg border border-border bg-muted/30 p-4 text-xs space-y-2">
                <p className="font-semibold text-foreground">{t('admin_zones.import_server_path')}</p>
                <p className="font-mono text-muted-foreground" dir="ltr">
                  E:\Ilia Jamali\prog\abar\calculator\Iran-Cities - PSH.xlsx
                </p>
                <div className="flex items-center gap-2 pt-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  <span>{t('admin_zones.import_file_summary')}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="auto-assign-check"
                  checked={autoAssignOnImport}
                  onChange={(e) => setAutoAssignOnImport(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-primary"
                />
                <Label htmlFor="auto-assign-check" className="cursor-pointer text-xs">
                  {t('admin_zones.auto_assign_label')}
                </Label>
              </div>

              {canEdit ? (
                <div className="pt-2">
                  <Button
                    onClick={() => runImportMutation.mutate()}
                    disabled={runImportMutation.isPending}
                    className="gap-2"
                  >
                    <RotateCcw className={`h-4 w-4 ${runImportMutation.isPending ? 'animate-spin' : ''}`} />
                    {runImportMutation.isPending
                      ? t('admin_zones.import_running')
                      : t('admin_zones.import_run_btn')}
                  </Button>
                </div>
              ) : (
                <p className="text-xs text-amber-500">
                  {t('admin_zones.import_no_permission')}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Import Results Card */}
          {importStats && (
            <Card className="border-emerald-500/40 bg-emerald-500/5">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5" />
                  <span>{t('admin_zones.import_report_title')}</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 font-mono" dir="ltr">
                  <div className="rounded border bg-background p-3 text-center">
                    <p className="text-[11px] text-muted-foreground">{t('admin_zones.stat_scanned')}</p>
                    <p className="text-lg font-bold text-foreground">{importStats.total_rows_scanned}</p>
                  </div>
                  <div className="rounded border bg-background p-3 text-center">
                    <p className="text-[11px] text-muted-foreground">{t('admin_zones.stat_created')}</p>
                    <p className="text-lg font-bold text-emerald-600">{importStats.cities_created}</p>
                  </div>
                  <div className="rounded border bg-background p-3 text-center">
                    <p className="text-[11px] text-muted-foreground">{t('admin_zones.stat_updated')}</p>
                    <p className="text-lg font-bold text-blue-600">{importStats.cities_updated}</p>
                  </div>
                  <div className="rounded border bg-background p-3 text-center">
                    <p className="text-[11px] text-muted-foreground">{t('admin_zones.stat_rejected')}</p>
                    <p className={`text-lg font-bold ${importStats.rejected_count > 0 ? 'text-destructive' : 'text-emerald-600'}`}>
                      {importStats.rejected_count}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-muted-foreground pt-2">
                  <span>{tf('admin_zones.report_total_cities', { count: importStats.total_cities })}</span>
                  <span>{tf('admin_zones.report_total_provinces', { count: importStats.total_provinces })}</span>
                </div>

                {importStats.rejected_rows && importStats.rejected_rows.length > 0 && (
                  <div className="mt-4 rounded border border-destructive/30 bg-destructive/10 p-3">
                    <p className="font-bold text-destructive">{t('admin_zones.rejected_rows_title')}</p>
                    <pre className="mt-2 text-[10px] text-destructive overflow-x-auto">
                      {JSON.stringify(importStats.rejected_rows, null, 2)}
                    </pre>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Zone Create / Edit Modal */}
      <Dialog open={zoneDialogOpen} onOpenChange={setZoneDialogOpen}>
        <DialogContent className="max-w-lg" dir={dir}>
          <DialogHeader>
            <DialogTitle>
              {editingZone
                ? tf('admin_zones.modal_edit_zone', {
                    name: getLocalizedZoneName(editingZone, locale) || editingZone.name,
                  })
                : t('admin_zones.modal_create_zone')}
            </DialogTitle>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!zCode.trim() || !zName.trim() || !zDisplayName.trim()) {
                toast.error(t('admin_zones.validation_zone_required'));
                return;
              }
              const psh = parseFloat(zPsh);
              if (isNaN(psh) || psh <= 0 || psh > 12) {
                toast.error(t('admin_zones.validation_psh_range'));
                return;
              }
              saveZoneMutation.mutate();
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>{t('admin_zones.zone_code_label')}</Label>
                <Input
                  value={zCode}
                  onChange={(e) => setZCode(e.target.value)}
                  placeholder="e.g. zone_5"
                  className="font-mono text-xs"
                  dir="ltr"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t('admin_zones.zone_name_label')}</Label>
                <Input
                  value={zName}
                  onChange={(e) => setZName(e.target.value)}
                  placeholder={t('admin_zones.zone_name_placeholder')}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>{t('admin_zones.zone_display_name_label')}</Label>
              <Input
                value={zDisplayName}
                onChange={(e) => setZDisplayName(e.target.value)}
                placeholder={t('admin_zones.zone_display_name_placeholder')}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>{t('admin_zones.zone_psh_label')}</Label>
                <Input
                  type="number"
                  step="0.05"
                  min="0.1"
                  max="12"
                  value={zPsh}
                  onChange={(e) => setZPsh(e.target.value)}
                  className="font-mono text-xs"
                  dir="ltr"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t('admin_zones.zone_color_label')}</Label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={zColor}
                    onChange={(e) => setZColor(e.target.value)}
                    className="h-8 w-10 cursor-pointer rounded border p-0"
                  />
                  <Input
                    value={zColor}
                    onChange={(e) => setZColor(e.target.value)}
                    className="font-mono text-xs"
                    dir="ltr"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>{t('admin_zones.zone_min_psh_label')}</Label>
                <Input
                  type="number"
                  step="0.05"
                  value={zMinPsh}
                  onChange={(e) => setZMinPsh(e.target.value)}
                  className="font-mono text-xs"
                  dir="ltr"
                  placeholder="5.5"
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t('admin_zones.zone_max_psh_label')}</Label>
                <Input
                  type="number"
                  step="0.05"
                  value={zMaxPsh}
                  onChange={(e) => setZMaxPsh(e.target.value)}
                  className="font-mono text-xs"
                  dir="ltr"
                  placeholder="6.2"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>{t('admin_zones.zone_desc_label')}</Label>
              <Textarea
                value={zDesc}
                onChange={(e) => setZDesc(e.target.value)}
                placeholder={t('admin_zones.zone_desc_placeholder')}
                rows={2}
              />
            </div>

            <DialogFooter className="gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => setZoneDialogOpen(false)}>
                {t('admin_zones.cancel')}
              </Button>
              <Button type="submit" disabled={saveZoneMutation.isPending}>
                {saveZoneMutation.isPending ? t('admin_zones.saving') : t('admin_zones.save_zone')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* City Edit Modal */}
      <Dialog open={cityDialogOpen} onOpenChange={setCityDialogOpen}>
        <DialogContent className="max-w-md" dir={dir}>
          <DialogHeader>
            <DialogTitle>
              {tf('admin_zones.modal_edit_city', {
                city: editingCity?.name || '',
                province: editingCity?.province_name || '',
              })}
            </DialogTitle>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!cName.trim() || !cPsh.trim()) {
                toast.error(t('admin_zones.validation_city_required'));
                return;
              }
              const psh = parseFloat(cPsh);
              if (isNaN(psh) || psh <= 0 || psh > 12) {
                toast.error(t('admin_zones.validation_psh_invalid'));
                return;
              }
              updateCityMutation.mutate();
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label>{t('admin_zones.city_name_label')}</Label>
              <Input
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>{t('admin_zones.city_psh_label')}</Label>
              <Input
                type="number"
                step="0.01"
                min="0.1"
                max="12"
                value={cPsh}
                onChange={(e) => setCPsh(e.target.value)}
                className="font-mono text-xs"
                dir="ltr"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>{t('admin_zones.city_zone_label')}</Label>
              <Select value={cZoneId} onValueChange={(val) => setCZoneId(val || 'NONE')}>
                <SelectTrigger>
                  <SelectValue placeholder={t('admin_zones.select_zone_placeholder')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">{t('admin_zones.unassigned_zone')}</SelectItem>
                  {zones.map((z) => (
                    <SelectItem key={z.id} value={z.id}>
                      {(getLocalizedZoneName(z, locale) || z.name)} - {z.display_name} ({z.psh_value} PSH)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>{t('admin_zones.city_temp_label')}</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={cTemp}
                  onChange={(e) => setCTemp(e.target.value)}
                  className="font-mono text-xs"
                  dir="ltr"
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t('admin_zones.city_tilt_label')}</Label>
                <Input
                  type="number"
                  value={cTilt}
                  onChange={(e) => setCTilt(e.target.value)}
                  className="font-mono text-xs"
                  dir="ltr"
                />
              </div>
            </div>

            <DialogFooter className="gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => setCityDialogOpen(false)}>
                {t('admin_zones.cancel')}
              </Button>
              <Button type="submit" disabled={updateCityMutation.isPending}>
                {updateCityMutation.isPending ? t('admin_zones.saving') : t('admin_zones.save_changes')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Zone Confirm Dialog */}
      <ConfirmDialog
        open={!!deleteZoneTarget}
        title={t('admin_zones.delete_zone_title')}
        description={tf('admin_zones.delete_zone_confirm', {
          name: deleteZoneTarget ? getLocalizedZoneName(deleteZoneTarget, locale) || deleteZoneTarget.name : '',
        })}
        confirmText={t('admin_zones.delete_zone_btn')}
        cancelText={t('admin_zones.cancel')}
        variant="destructive"
        onConfirm={() => deleteZoneTarget && deleteZoneMutation.mutate(deleteZoneTarget.id)}
        onOpenChange={(open) => !open && setDeleteZoneTarget(null)}
      />
    </div>
  );
}
