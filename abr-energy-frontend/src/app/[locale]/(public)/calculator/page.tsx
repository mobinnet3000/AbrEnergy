'use client';

import { useState, useEffect } from 'react';
import {
  Sun,
  Calculator,
  Loader2,
  Zap,
  Battery,
  BatteryCharging,
  FileDown,
  Plus,
  Trash2,
  Info,
  CheckCircle2,
  Sparkles,
  Leaf,
  Layers,
  MapPin,
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { InternalPageShell, InternalPageHeader } from '@/components/shared';
import { useLocale } from '@/i18n';
import axiosInstance from '@/api/axios';
import type { ProvinceItem, CityItem, ApplianceItem as CatalogApplianceItem } from '@/api/calculator';

export interface ApplianceItem {
  id: string;
  name: string;
  power_w: number;
  quantity: number;
  usage_hours: number;
}

export interface CalculationResult {
  energy: {
    total_energy_wh: number;
    total_energy_kwh: number;
    unit: string;
    appliances: Array<{
      name: string;
      power_w: number;
      quantity: number;
      usage_hours: number;
      energy_wh: number;
      energy_kwh: number;
    }>;
  };
  solar: {
    formula: string;
    coefficient: number;
    psh: number;
    required_panel_power_w: number;
    required_panel_power_kw: number;
    breakdown: string;
  };
  battery: {
    formula: string;
    coefficient: number;
    battery_type: string;
    nominal_voltage_v: number;
    autonomy_days: number;
    battery_capacity_ah: number;
    battery_energy_wh: number;
    battery_energy_kwh: number;
    breakdown: string;
  };
  assumptions: string[];
  history_id?: string | null;
}

const DEFAULT_APPLIANCES: ApplianceItem[] = [
  { id: '1', name: 'یخچال و فریزر', power_w: 150, quantity: 1, usage_hours: 24 },
  { id: '2', name: 'روشنایی LED', power_w: 15, quantity: 8, usage_hours: 6 },
  { id: '3', name: 'تلویزیون و صوتی', power_w: 80, quantity: 1, usage_hours: 5 },
  { id: '4', name: 'پمپ آب خانگی', power_w: 550, quantity: 1, usage_hours: 1 },
];

function ResultCard({
  icon: Icon,
  value,
  label,
  subvalue,
}: {
  icon: React.ComponentType<{ className?: string }>;
  value: string;
  label: string;
  subvalue?: string;
}) {
  return (
    <div className="card-engineering min-w-0 overflow-hidden p-4 text-center sm:p-5">
      <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-brand-soft text-primary">
        <Icon className="h-4 w-4 shrink-0" />
      </div>
      <p className="truncate font-mono text-base font-bold text-foreground tabular-nums-tech sm:text-xl" dir="ltr">
        {value}
      </p>
      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{label}</p>
      {subvalue && (
        <p className="mt-0.5 text-[11px] font-mono text-emerald-600 dark:text-emerald-400" dir="ltr">
          {subvalue}
        </p>
      )}
    </div>
  );
}

export default function CalculatorPage() {
  const { t } = useLocale();

  const [appliances, setAppliances] = useState<ApplianceItem[]>(DEFAULT_APPLIANCES);
  const [newAppliance, setNewAppliance] = useState({ name: '', power_w: '', quantity: '1', usage_hours: '' });

  // Catalog Foundation Data
  const [catalogAppliances, setCatalogAppliances] = useState<CatalogApplianceItem[]>([]);
  const [provincesList, setProvincesList] = useState<ProvinceItem[]>([]);
  const [citiesList, setCitiesList] = useState<CityItem[]>([]);
  const [selectedProvinceId, setSelectedProvinceId] = useState<string>('NONE');
  const [selectedCityId, setSelectedCityId] = useState<string>('NONE');
  const [selectedCityData, setSelectedCityData] = useState<CityItem | null>(null);

  useEffect(() => {
    let isMounted = true;
    if (typeof axiosInstance?.get === 'function') {
      axiosInstance.get('/calculator/catalog/provinces/').then((res) => {
        if (isMounted && res?.data?.results) setProvincesList(res.data.results);
      }).catch(() => {});

      axiosInstance.get('/calculator/catalog/appliances/').then((res) => {
        if (isMounted && res?.data?.results) setCatalogAppliances(res.data.results);
      }).catch(() => {});
    }
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    let isMounted = true;
    if (selectedProvinceId && selectedProvinceId !== 'NONE' && typeof axiosInstance?.get === 'function') {
      axiosInstance.get('/calculator/catalog/cities/', { params: { province_id: selectedProvinceId } })
        .then((res) => {
          if (isMounted && res?.data?.results) setCitiesList(res.data.results);
        }).catch(() => {});
    }
    return () => { isMounted = false; };
  }, [selectedProvinceId]);

  const [psh, setPsh] = useState<number>(5.0);
  const [autonomyDays, setAutonomyDays] = useState<number>(1.0);
  const [batteryType, setBatteryType] = useState<'lithium' | 'lead_acid'>('lithium');

  const [loading, setLoading] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [result, setResult] = useState<CalculationResult | null>(null);

  // Derived nominal voltage strictly determined by selected chemistry
  const nominalVoltage = batteryType === 'lithium' ? 48 : 12;

  // Real-time load calculations
  const totalWhRealtime = appliances.reduce(
    (sum, app) => sum + (Number(app.power_w) || 0) * (Number(app.quantity) || 1) * (Number(app.usage_hours) || 0),
    0
  );
  const totalKwhRealtime = (totalWhRealtime / 1000).toFixed(2);

  // Appliance Actions
  const handleAddAppliance = () => {
    const name = newAppliance.name.trim() || `${t('calculator.appliance_name')} ${appliances.length + 1}`;
    const power = parseFloat(newAppliance.power_w);
    const qty = parseInt(newAppliance.quantity, 10);
    const hours = parseFloat(newAppliance.usage_hours);

    if (isNaN(power) || power <= 0) {
      toast.error('توان مصرفی باید عددی بزرگتر از صفر باشد.');
      return;
    }
    if (isNaN(qty) || qty < 1) {
      toast.error('تعداد باید حداقل ۱ باشد.');
      return;
    }
    if (isNaN(hours) || hours <= 0 || hours > 24) {
      toast.error('ساعات کارکرد روزانه باید بین ۰.۱ تا ۲۴ ساعت باشد.');
      return;
    }

    const item: ApplianceItem = {
      id: Math.random().toString(36).substring(2, 9),
      name,
      power_w: power,
      quantity: qty,
      usage_hours: hours,
    };

    setAppliances([...appliances, item]);
    setNewAppliance({ name: '', power_w: '', quantity: '1', usage_hours: '' });
  };

  const handleRemoveAppliance = (id: string) => {
    if (appliances.length <= 1) {
      toast.error('حداقل یک مصرف‌کننده باید در جدول وجود داشته باشد.');
      return;
    }
    setAppliances(appliances.filter((a) => a.id !== id));
  };

  const handleUpdateAppliance = (id: string, field: keyof ApplianceItem, val: string | number) => {
    setAppliances((prev) =>
      prev.map((app) => {
        if (app.id !== id) return app;
        return {
          ...app,
          [field]: field === 'name' ? String(val) : Number(val) || 0,
        };
      })
    );
  };

  // Perform Authoritative Calculation via Backend
  const handleCalculate = async () => {
    if (appliances.length === 0) {
      toast.error(t('calculator.no_appliances') || 'حداقل یک وسیله وارد کنید.');
      return;
    }

    // Validate inputs
    for (const app of appliances) {
      if (app.power_w <= 0 || app.quantity < 1 || app.usage_hours <= 0 || app.usage_hours > 24) {
        toast.error('لطفاً مقادیر مصرف‌کننده‌ها را بررسی نمایید (ساعت کارکرد حداکثر ۲۴ ساعت).');
        return;
      }
    }

    if (psh <= 0) {
      toast.error('ساعت اوج تابش (PSH) باید بزرگتر از صفر باشد.');
      return;
    }

    if (autonomyDays <= 0) {
      toast.error('مدت زمان پشتیبانی باتری باید بزرگتر از صفر باشد.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        appliances: appliances.map((a) => ({
          name: a.name,
          power_w: a.power_w,
          quantity: a.quantity,
          usage_hours: a.usage_hours,
        })),
        psh,
        autonomy_days: autonomyDays,
        battery_type: batteryType,
        city: selectedCityData?.name || '',
        save_history: false,
      };

      const res = await axiosInstance.post('/calculator/calculate/', payload);
      setResult(res.data);
      toast.success(t('calculator.results'));
    } catch {
      toast.error(t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  // Download PDF Report
  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      const payload = {
        appliances: appliances.map((a) => ({
          name: a.name,
          power_w: a.power_w,
          quantity: a.quantity,
          usage_hours: a.usage_hours,
        })),
        psh,
        autonomy_days: autonomyDays,
        battery_type: batteryType,
      };

      const response = await axiosInstance.post('/calculator/pdf/', payload, {
        responseType: 'blob',
      });

      const blob = new Blob([response.data], { type: 'application/pdf' });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.setAttribute('download', 'AbarEnergy_Solar_Calculation_Report.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(downloadUrl);

      toast.success('گزارش فنی مهندسی با موفقیت دانلود شد.');
    } catch {
      toast.error('خطا در دریافت گزارش PDF.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <InternalPageShell>
      {/* Header */}
      <section className="relative overflow-hidden bg-surface-subtle/60">
        <div className="container-page max-w-5xl relative z-10">
          <InternalPageHeader
            breadcrumbs={[
              { label: t('common.back_home'), href: '/' },
              { label: t('nav.calculator_offgrid') },
            ]}
            eyebrow={t('calculator.tool_label')}
            title={t('nav.calculator_offgrid')}
            subtitle={t('calculator.subtitle')}
          />
        </div>
      </section>

      {/* Main Engineering Interface */}
      <section className="section-padding">
        <div className="container-page max-w-5xl space-y-8">
          {/* Engineering Notice Banner */}
          <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-900 dark:text-amber-200">
            <Info className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">{t('calculator.engineering_notice')}</p>
              <p className="text-[11px] opacity-90">
                روابط محاسباتی: توان آرایه خورشیدی بر پایه <code className="font-mono" dir="ltr">P = E / (PSH × 0.76)</code> و ظرفیت باتری بر پایه <code className="font-mono" dir="ltr">B = (1.25 × E × D) / V</code> محاسبه می‌گردد.
              </p>
            </div>
          </div>

          <div className="grid items-start gap-8 lg:grid-cols-12 min-w-0 max-w-full">
            {/* Input Form Column (7 cols) */}
            <div className="space-y-6 lg:col-span-7 min-w-0 max-w-full">
              {/* Group 1: Electrical Appliances & Load Entry */}
              <div className="card-engineering p-4 sm:p-6 min-w-0 max-w-full overflow-hidden">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-soft text-primary">
                      <Zap className="h-4 w-4" />
                    </div>
                    <h2 className="font-heading text-base font-bold text-foreground">
                      {t('calculator.appliances_title')}
                    </h2>
                  </div>
                  <div className="rounded-full bg-surface-subtle px-3 py-1 font-mono text-xs font-semibold text-primary">
                    {appliances.length} مورد
                  </div>
                </div>

                {/* Appliances Table */}
                <div className="overflow-x-auto rounded-lg border border-border">
                  <table className="w-full min-w-[520px] text-start text-xs">
                    <thead className="border-b border-border bg-surface-subtle/80 text-muted-foreground font-medium">
                      <tr>
                        <th className="p-2.5 text-start">{t('calculator.appliance_name')}</th>
                        <th className="p-2.5 text-center">{t('calculator.power_w')}</th>
                        <th className="p-2.5 text-center">{t('calculator.quantity')}</th>
                        <th className="p-2.5 text-center">{t('calculator.usage_hours')}</th>
                        <th className="p-2.5 text-center">{t('calculator.appliance_energy')}</th>
                        <th className="p-2.5 text-center w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {appliances.map((app) => {
                        const appEnergyWh = (app.power_w || 0) * (app.quantity || 1) * (app.usage_hours || 0);
                        return (
                          <tr key={app.id} className="hover:bg-surface-subtle/50 transition-colors">
                            <td className="p-2">
                              <Input
                                value={app.name}
                                onChange={(e) => handleUpdateAppliance(app.id, 'name', e.target.value)}
                                className="h-8 text-xs bg-background"
                              />
                            </td>
                            <td className="p-2">
                              <Input
                                type="number"
                                min="1"
                                step="1"
                                value={app.power_w}
                                onChange={(e) => handleUpdateAppliance(app.id, 'power_w', e.target.value)}
                                className="h-8 text-xs font-mono text-center bg-background"
                              />
                            </td>
                            <td className="p-2">
                              <Input
                                type="number"
                                min="1"
                                step="1"
                                value={app.quantity}
                                onChange={(e) => handleUpdateAppliance(app.id, 'quantity', e.target.value)}
                                className="h-8 text-xs font-mono text-center bg-background w-14 mx-auto"
                              />
                            </td>
                            <td className="p-2">
                              <Input
                                type="number"
                                min="0.1"
                                max="24"
                                step="0.5"
                                value={app.usage_hours}
                                onChange={(e) => handleUpdateAppliance(app.id, 'usage_hours', e.target.value)}
                                className="h-8 text-xs font-mono text-center bg-background w-16 mx-auto"
                              />
                            </td>
                            <td className="p-2 text-center font-mono font-semibold tabular-nums-tech text-foreground" dir="ltr">
                              {appEnergyWh.toLocaleString('en-US')}
                            </td>
                            <td className="p-2 text-center">
                              <button
                                type="button"
                                onClick={() => handleRemoveAppliance(app.id)}
                                title={t('calculator.remove_appliance')}
                                className="inline-flex h-7 w-7 items-center justify-center rounded text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Inline New Appliance Adder */}
                <div className="mt-3 rounded-lg border border-dashed border-border bg-surface-subtle/40 p-3">
                  <div className="text-[11px] font-medium text-muted-foreground mb-2">
                    افزودن مصرف‌کننده جدید:
                  </div>

                  {catalogAppliances.length > 0 && (
                    <div className="mb-2">
                      <Select
                        onValueChange={(val) => {
                          for (const app of catalogAppliances) {
                            if (app.id === val) {
                              setNewAppliance({
                                name: app.name,
                                power_w: app.default_power_w !== null ? String(app.default_power_w) : '',
                                quantity: '1',
                                usage_hours: app.default_daily_hours !== null ? String(app.default_daily_hours) : '',
                              });
                              return;
                            }
                            for (const v of (app.variants || [])) {
                              if (v.id === val) {
                                setNewAppliance({
                                  name: `${app.name} (${v.name})`,
                                  power_w: v.power_w !== null ? String(v.power_w) : '',
                                  quantity: '1',
                                  usage_hours: v.default_daily_hours !== null ? String(v.default_daily_hours) : (app.default_daily_hours !== null ? String(app.default_daily_hours) : ''),
                                });
                                return;
                              }
                            }
                          }
                        }}
                      >
                        <SelectTrigger className="h-7 text-[11px] bg-background">
                          <SelectValue placeholder="انتخاب از کاتالوگ مصرف‌کننده‌ها" />
                        </SelectTrigger>
                        <SelectContent className="max-h-60">
                          {catalogAppliances.map((app) => (
                            <SelectItem key={app.id} value={app.id}>
                              {app.name} ({app.default_power_w ? `${app.default_power_w}W` : 'بدون مقدار پیش‌فرض'})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="grid grid-cols-12 gap-2">
                    <div className="col-span-12 sm:col-span-4">
                      <Input
                        placeholder="نام وسیله برقی"
                        value={newAppliance.name}
                        onChange={(e) => setNewAppliance({ ...newAppliance, name: e.target.value })}
                        className="h-8 text-xs bg-background"
                      />
                    </div>
                    <div className="col-span-4 sm:col-span-3">
                      <Input
                        type="number"
                        placeholder="توان (وات)"
                        value={newAppliance.power_w}
                        onChange={(e) => setNewAppliance({ ...newAppliance, power_w: e.target.value })}
                        className="h-8 text-xs font-mono bg-background"
                      />
                    </div>
                    <div className="col-span-3 sm:col-span-2">
                      <Input
                        type="number"
                        min="1"
                        placeholder="تعداد"
                        value={newAppliance.quantity}
                        onChange={(e) => setNewAppliance({ ...newAppliance, quantity: e.target.value })}
                        className="h-8 text-xs font-mono text-center bg-background"
                      />
                    </div>
                    <div className="col-span-5 sm:col-span-2">
                      <Input
                        type="number"
                        min="0.1"
                        max="24"
                        step="0.5"
                        placeholder="ساعت/روز"
                        value={newAppliance.usage_hours}
                        onChange={(e) => setNewAppliance({ ...newAppliance, usage_hours: e.target.value })}
                        className="h-8 text-xs font-mono text-center bg-background"
                      />
                    </div>
                    <div className="col-span-12 sm:col-span-1 flex items-center">
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleAddAppliance}
                        className="h-8 w-full px-2 bg-primary text-primary-foreground hover:bg-brand-strong"
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Realtime Load Summary Footer */}
                <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 rounded-lg bg-brand-soft/80 border border-primary/20 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-primary shrink-0" />
                    <span className="text-xs font-medium text-foreground">{t('calculator.total_daily_energy')}:</span>
                  </div>
                  <div className="text-end">
                    <span className="font-mono text-sm font-bold text-primary tabular-nums-tech" dir="ltr">
                      {totalWhRealtime.toLocaleString('en-US')} Wh/day
                    </span>
                    <span className="ms-2 inline-block font-mono text-xs text-muted-foreground whitespace-nowrap" dir="ltr">
                      ({totalKwhRealtime} kWh/day)
                    </span>
                  </div>
                </div>
              </div>

              {/* Group 2 & 3: Solar & Battery Parameters */}
              <div className="grid gap-6 sm:grid-cols-2">
                {/* Solar Sizing Parameters */}
                <div className="card-engineering p-5">
                  <div className="mb-3 flex items-center gap-2">
                    <Sun className="h-4 w-4 text-amber-500" />
                    <h3 className="font-heading text-sm font-bold text-foreground">
                      {t('calculator.solar_title')}
                    </h3>
                  </div>
                  <div className="space-y-3">
                    {/* Optional Iranian City & Zone Selector */}
                    {provincesList.length > 0 && (
                      <div className="rounded-lg border border-border/60 bg-surface-subtle/50 p-2.5 space-y-2 mb-2">
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-foreground">
                          <MapPin className="h-3.5 w-3.5 text-primary" />
                          <span>انتخاب شهر جهت دریافت PSH مستند:</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <Select
                            value={selectedProvinceId}
                            onValueChange={(val) => {
                              const nextVal = val || 'NONE';
                              setSelectedProvinceId(nextVal);
                              setSelectedCityId('NONE');
                              setSelectedCityData(null);
                              if (nextVal === 'NONE') {
                                setCitiesList([]);
                              }
                            }}
                          >
                            <SelectTrigger className="h-7 text-[11px] bg-background">
                              <SelectValue placeholder="انتخاب استان" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="NONE">انتخاب استان</SelectItem>
                              {provincesList.map((p) => (
                                <SelectItem key={p.id} value={p.id}>
                                  {p.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>

                          <Select
                            value={selectedCityId}
                            onValueChange={(cityId) => {
                              const cid = cityId || 'NONE';
                              setSelectedCityId(cid);
                              const c = citiesList.find((x) => x.id === cid);
                              if (c) {
                                setSelectedCityData(c);
                                setPsh(Number(c.psh));
                              } else {
                                setSelectedCityData(null);
                              }
                            }}
                            disabled={!citiesList.length}
                          >
                            <SelectTrigger className="h-7 text-[11px] bg-background">
                              <SelectValue placeholder={citiesList.length ? 'انتخاب شهر' : 'ابتدا استان'} />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="NONE">انتخاب شهر</SelectItem>
                              {citiesList.map((c) => (
                                <SelectItem key={c.id} value={c.id}>
                                  {c.name} ({c.psh} PSH)
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        {selectedCityData && (
                          <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-border/40">
                            <div className="flex items-center gap-1">
                              {selectedCityData.zone_color && (
                                <span
                                  className="h-2 w-2 rounded-full"
                                  style={{ backgroundColor: selectedCityData.zone_color }}
                                />
                              )}
                              <span>{selectedCityData.zone_name || 'بدون زون رسمی'}</span>
                            </div>
                            {selectedCityData.optimum_tilt && (
                              <span className="font-mono">شیب بهینه: {selectedCityData.optimum_tilt}°</span>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    <div>
                      <Label className="text-xs text-foreground mb-1 block">
                        {t('calculator.psh_label')}
                      </Label>
                      <Input
                        type="number"
                        step="0.1"
                        min="0.1"
                        value={psh}
                        onChange={(e) => setPsh(parseFloat(e.target.value) || 0)}
                        className="h-9 font-mono text-xs bg-background"
                      />
                      <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">
                        {t('calculator.psh_hint')}
                      </p>
                    </div>
                    <div className="rounded-md bg-surface-subtle p-2.5 text-[11px] font-mono text-muted-foreground border border-border">
                      رابطه: <span className="text-primary font-semibold">P = E / (PSH × 0.76)</span>
                    </div>
                  </div>
                </div>

                {/* Battery Parameters */}
                <div className="card-engineering p-5">
                  <div className="mb-3 flex items-center gap-2">
                    <BatteryCharging className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <h3 className="font-heading text-sm font-bold text-foreground">
                      {t('calculator.battery_title')}
                    </h3>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <Label className="text-xs text-foreground mb-1 block">
                        {t('calculator.battery_chemistry')}
                      </Label>
                      <Select
                        value={batteryType}
                        onValueChange={(val) => {
                          if (val === 'lithium' || val === 'lead_acid') {
                            setBatteryType(val);
                          }
                        }}
                      >
                        <SelectTrigger className="h-9 w-full bg-background text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="lithium">باتری لیتیومی (Lithium — 48V)</SelectItem>
                          <SelectItem value="lead_acid">باتری لیداسید (Lead-Acid — 12V)</SelectItem>
                        </SelectContent>
                      </Select>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>{t('calculator.nominal_voltage')}:</span>
                        <span className="font-mono font-bold text-primary">{nominalVoltage} V</span>
                      </div>
                    </div>

                    <div>
                      <Label className="text-xs text-foreground mb-1 block">
                        {t('calculator.autonomy_days')}
                      </Label>
                      <Input
                        type="number"
                        step="0.5"
                        min="0.5"
                        value={autonomyDays}
                        onChange={(e) => setAutonomyDays(parseFloat(e.target.value) || 0)}
                        className="h-9 font-mono text-xs bg-background"
                      />
                      <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">
                        {t('calculator.autonomy_hint')}
                      </p>
                    </div>
                    <div className="rounded-md bg-surface-subtle p-2.5 text-[11px] font-mono text-muted-foreground border border-border">
                      رابطه: <span className="text-primary font-semibold">B = (1.25 × E × D) / V</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Calculate Action Button */}
              <Button
                type="button"
                onClick={handleCalculate}
                disabled={loading}
                className="h-11 w-full bg-primary font-semibold text-primary-foreground hover:bg-brand-strong transition-all"
              >
                {loading ? (
                  <Loader2 className="me-2 h-4 w-4 animate-spin" />
                ) : (
                  <Calculator className="me-2 h-4 w-4" />
                )}
                {t('calculator.calculate')}
              </Button>
            </div>

            {/* Results Presentation Column (5 cols) */}
            <div className="space-y-5 lg:col-span-5 min-w-0 max-w-full">
              {result ? (
                <div className="card-engineering p-5 sm:p-6 space-y-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-heading flex items-center gap-2 text-base font-bold text-foreground">
                      <Sparkles className="h-5 w-5 text-primary" />
                      {t('calculator.results')}
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-semibold text-primary">
                      <CheckCircle2 className="h-3 w-3" /> مهندسی معتبر
                    </span>
                  </div>

                  {/* 4 Primary Engineering Result Cards */}
                  <div className="grid grid-cols-2 gap-3">
                    <ResultCard
                      icon={Sun}
                      value={`${result.solar.required_panel_power_w.toLocaleString('en-US')} W`}
                      subvalue={`(${result.solar.required_panel_power_kw} kW)`}
                      label={t('calculator.panel_capacity')}
                    />
                    <ResultCard
                      icon={Battery}
                      value={`${result.battery.battery_capacity_ah.toLocaleString('en-US')} Ah`}
                      subvalue={`(${result.battery.nominal_voltage_v}V | ${result.battery.battery_energy_kwh} kWh)`}
                      label={t('calculator.battery_capacity')}
                    />
                    <ResultCard
                      icon={Zap}
                      value={`${result.energy.total_energy_wh.toLocaleString('en-US')} Wh/d`}
                      subvalue={`(${result.energy.total_energy_kwh} kWh/day)`}
                      label={t('calculator.total_daily_energy')}
                    />
                    <ResultCard
                      icon={BatteryCharging}
                      value={result.battery.battery_type === 'lithium' ? 'لیتیوم (48V)' : 'لیداسید (12V)'}
                      subvalue={`${result.battery.autonomy_days} روز خودمختاری`}
                      label={t('calculator.battery_chemistry')}
                    />
                  </div>

                  {/* Formula & Engineering Breakdown Section */}
                  <div className="space-y-3 rounded-xl border border-border bg-surface-subtle/70 p-4 text-xs">
                    <h4 className="font-heading font-semibold text-foreground flex items-center gap-1.5">
                      <Info className="h-3.5 w-3.5 text-primary" />
                      {t('calculator.formula_breakdown')}
                    </h4>
                    <div className="space-y-2 font-mono text-[11px] leading-relaxed">
                      <div className="rounded bg-card p-2.5 border border-border">
                        <div className="text-muted-foreground text-[10px] mb-0.5 font-sans">محاسبه توان آرایه خورشیدی (P):</div>
                        <div className="text-primary font-bold">{result.solar.breakdown}</div>
                      </div>
                      <div className="rounded bg-card p-2.5 border border-border">
                        <div className="text-muted-foreground text-[10px] mb-0.5 font-sans">محاسبه ظرفیت بانک باتری (B):</div>
                        <div className="text-primary font-bold">{result.battery.breakdown}</div>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons: PDF Download & Consultation */}
                  <div className="space-y-2.5 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleDownloadPdf}
                      disabled={downloadingPdf}
                      className="h-10 w-full border-primary/30 text-primary hover:bg-brand-soft font-semibold gap-2"
                    >
                      {downloadingPdf ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <FileDown className="h-4 w-4" />
                      )}
                      {t('calculator.download_pdf')}
                    </Button>

                    <Link
                      href="/contact"
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-brand-strong transition-colors"
                    >
                      <Leaf className="h-4 w-4" />
                      {t('calculator.request_consultation')}
                    </Link>
                  </div>
                </div>
              ) : (
                /* Placeholder before calculation */
                <div className="rounded-xl border border-dashed border-border bg-surface-subtle p-8 text-center sm:p-12">
                  <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg border border-primary/20 bg-brand-soft text-primary">
                    <Calculator className="h-6 w-6" />
                  </div>
                  <h3 className="font-heading text-sm font-bold text-foreground mb-1">
                    {t('calculator.placeholder_hint')}
                  </h3>
                  <p className="text-xs leading-relaxed text-muted-foreground max-w-xs mx-auto">
                    لیست تجهیزات، ساعات مصرف و مشخصات تابش را تنظیم نموده و بر روی دکمه محاسبه کلیک کنید.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </InternalPageShell>
  );
}
