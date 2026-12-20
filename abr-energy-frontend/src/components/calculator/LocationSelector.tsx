'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, MapPin, Search, Sun, X } from 'lucide-react';
import type { CityItem, ProvinceItem } from '@/api/calculator';
import type { Locale } from '@/i18n/config';

export const SOLAR_ZONE_PALETTE: Record<string, string> = {
  zone_1: '#2EC4B6',
  ray: '#2EC4B6',
  zone_2: '#3AB6FF',
  flare: '#3AB6FF',
  zone_3: '#FF006E',
  taban: '#FF006E',
  zone_4: '#FB5607',
  khorshidi: '#FB5607',
};

export function resolveZoneAccentColor(city?: CityItem | null): string {
  if (!city) return '#065F46';
  const code = (city.zone_code || '').toLowerCase().trim();
  if (code && SOLAR_ZONE_PALETTE[code]) return SOLAR_ZONE_PALETTE[code];
  const nameEn = (city.zone_name_en || '').toLowerCase().trim();
  if (nameEn && SOLAR_ZONE_PALETTE[nameEn]) return SOLAR_ZONE_PALETTE[nameEn];
  if (city.zone_color && /^#[0-9a-f]{3,8}$/i.test(city.zone_color)) {
    return city.zone_color;
  }
  return '#065F46';
}

interface SearchableOption {
  id: string;
  label: string;
  searchText: string;
  accentColor?: string;
  badgeText?: string;
}

interface SearchableComboboxProps {
  id: string;
  label: string;
  placeholder: string;
  searchPlaceholder: string;
  emptyText: string;
  options: SearchableOption[];
  value: string;
  disabled?: boolean;
  isRTL: boolean;
  activeAccentColor?: string;
  onSelect: (id: string) => void;
}

function SearchableCombobox({
  id,
  label,
  placeholder,
  searchPlaceholder,
  emptyText,
  options,
  value,
  disabled = false,
  isRTL,
  activeAccentColor,
  onSelect,
}: SearchableComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightedIdx, setHighlightedIdx] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.id === value) ?? null,
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.searchText.includes(q));
  }, [options, query]);

  const safeHighlightedIdx = Math.min(
    highlightedIdx,
    Math.max(filteredOptions.length - 1, 0)
  );

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 10);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const activeEl = listRef.current.querySelector(`[data-option-index="${safeHighlightedIdx}"]`);
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [safeHighlightedIdx, open]);

  const handleChoose = (optionId: string) => {
    onSelect(optionId);
    setOpen(false);
    setQuery('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!open) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIdx((prev) =>
        filteredOptions.length ? Math.min(prev + 1, filteredOptions.length - 1) : 0
      );
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx((prev) => Math.max(prev - 1, 0));
      return;
    }
    if (e.key === 'Home') {
      e.preventDefault();
      setHighlightedIdx(0);
      return;
    }
    if (e.key === 'End') {
      e.preventDefault();
      setHighlightedIdx(Math.max(filteredOptions.length - 1, 0));
      return;
    }
    if (e.key === 'Enter' && filteredOptions[safeHighlightedIdx]) {
      e.preventDefault();
      handleChoose(filteredOptions[safeHighlightedIdx].id);
    }
  };

  const accent = activeAccentColor || selectedOption?.accentColor;
  const triggerStyle: React.CSSProperties | undefined =
    selectedOption && accent
      ? {
          borderColor: accent,
          boxShadow: `0 0 0 1px ${accent}33, 0 4px 14px -4px ${accent}38`,
        }
      : undefined;

  return (
    <div ref={containerRef} className="relative" onKeyDown={handleKeyDown}>
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-foreground">
        {label}
      </label>

      <button
        id={id}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-listbox`}
        aria-label={label}
        disabled={disabled}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        style={triggerStyle}
        className={`flex h-10 w-full items-center justify-between gap-2 rounded-lg border bg-background px-3 text-xs transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
          disabled
            ? 'cursor-not-allowed opacity-55 border-border'
            : 'cursor-pointer border-input hover:border-primary/60'
        }`}
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          {selectedOption && accent && (
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: accent }}
              aria-hidden="true"
            />
          )}
          <span className={selectedOption ? 'font-semibold text-foreground truncate' : 'text-muted-foreground truncate'}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>

        <span className="flex items-center gap-1.5 shrink-0">
          {selectedOption?.badgeText && (
            <span
              className="hidden sm:inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium border"
              style={
                accent
                  ? {
                      borderColor: `${accent}66`,
                      backgroundColor: `${accent}14`,
                      color: 'var(--foreground)',
                    }
                  : undefined
              }
            >
              {selectedOption.badgeText}
            </span>
          )}
          <ChevronDown
            className={`h-4 w-4 text-muted-foreground transition-transform duration-150 ${
              open ? 'rotate-180' : ''
            }`}
          />
        </span>
      </button>

      {open && (
        <div
          dir={isRTL ? 'rtl' : 'ltr'}
          className="absolute start-0 end-0 top-full z-50 mt-1.5 rounded-xl border border-border bg-popover text-popover-foreground shadow-xl ring-1 ring-black/5"
        >
          <div className="border-b border-border p-2">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute start-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setHighlightedIdx(0);
                }}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="h-8 w-full rounded-md border border-input bg-background ps-8 pe-7 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setHighlightedIdx(0);
                  }}
                  aria-label="Clear search"
                  className="absolute end-2 rounded p-0.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          <ul
            ref={listRef}
            id={`${id}-listbox`}
            role="listbox"
            className="max-h-64 overflow-y-auto overscroll-contain p-1.5 space-y-0.5"
          >
            {filteredOptions.length === 0 ? (
              <li className="px-3 py-6 text-center text-xs text-muted-foreground">
                {emptyText}
              </li>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = opt.id === value;
                const isHighlighted = idx === safeHighlightedIdx;
                const optAccent = opt.accentColor || '#065F46';
                return (
                  <li
                    key={opt.id}
                    role="option"
                    aria-selected={isSelected}
                    data-option-index={idx}
                    onMouseEnter={() => setHighlightedIdx(idx)}
                    onClick={() => handleChoose(opt.id)}
                    style={
                      isSelected
                        ? {
                            borderColor: optAccent,
                            backgroundColor: `${optAccent}1A`,
                            boxShadow: `0 0 0 1px ${optAccent}44`,
                          }
                        : undefined
                    }
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs transition-colors ${
                      isSelected
                        ? 'font-semibold text-foreground'
                        : isHighlighted
                          ? 'border-transparent bg-accent/10 text-foreground'
                          : 'border-transparent text-foreground hover:bg-muted/70'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2 truncate">
                      {opt.accentColor && (
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: opt.accentColor }}
                        />
                      )}
                      <span className="truncate">{opt.label}</span>
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {opt.badgeText && (
                        <span className="text-[10px] text-muted-foreground">
                          {opt.badgeText}
                        </span>
                      )}
                      {isSelected && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
                    </span>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

interface LocationSelectorProps {
  locale: Locale;
  isRTL: boolean;
  provinces: ProvinceItem[];
  cities: CityItem[];
  selectedProvinceId: string;
  selectedCityId: string;
  selectedCityData: CityItem | null;
  provincePlaceholder: string;
  cityPlaceholder: string;
  selectProvinceFirstText: string;
  onProvinceChange: (provinceId: string) => void;
  onCityChange: (cityId: string) => void;
}

export function LocationSelector({
  locale,
  isRTL,
  provinces,
  cities,
  selectedProvinceId,
  selectedCityId,
  selectedCityData,
  provincePlaceholder,
  cityPlaceholder,
  selectProvinceFirstText,
  onProvinceChange,
  onCityChange,
}: LocationSelectorProps) {
  const provinceOptions = useMemo<SearchableOption[]>(
    () =>
      provinces.map((p) => {
        const displayName = locale === 'en' ? p.name_en || p.name : p.name;
        return {
          id: p.id,
          label: displayName,
          searchText: `${p.name} ${p.name_en || ''} ${p.slug || ''}`.toLowerCase(),
        };
      }),
    [provinces, locale]
  );

  const cityOptions = useMemo<SearchableOption[]>(
    () =>
      cities.map((c) => {
        const displayName = locale === 'en' ? c.name_en || c.name : c.name;
        const zoneAccent = resolveZoneAccentColor(c);
        const zoneLabel =
          locale === 'en'
            ? c.zone_name_en || c.zone_display_name || undefined
            : locale === 'ar'
              ? c.zone_name_ar || c.zone_display_name || undefined
              : c.zone_name || c.zone_display_name || undefined;
        return {
          id: c.id,
          label: displayName,
          searchText: `${c.name} ${c.name_en || ''} ${c.slug || ''}`.toLowerCase(),
          accentColor: zoneAccent,
          badgeText: zoneLabel,
        };
      }),
    [cities, locale]
  );

  const selectedZoneColor = resolveZoneAccentColor(selectedCityData);
  const selectedZoneName = selectedCityData
    ? locale === 'en'
      ? selectedCityData.zone_name_en || selectedCityData.zone_display_name
      : locale === 'ar'
        ? selectedCityData.zone_name_ar || selectedCityData.zone_display_name
        : selectedCityData.zone_name || selectedCityData.zone_display_name
    : null;

  const searchProvincePh =
    locale === 'en'
      ? 'Search province...'
      : locale === 'ar'
        ? 'ابحث عن المحافظة...'
        : 'جستجوی استان...';

  const searchCityPh =
    locale === 'en'
      ? 'Search city...'
      : locale === 'ar'
        ? 'ابحث عن المدينة...'
        : 'جستجوی شهر...';

  const emptyText =
    locale === 'en'
      ? 'No matching results found'
      : locale === 'ar'
        ? 'لم يتم العثور على نتائج مطابقة'
        : 'موردی با این عبارت یافت نشد';

  return (
    <div className="space-y-3 overflow-visible">
      <div className="grid gap-3 sm:grid-cols-2 overflow-visible">
        <SearchableCombobox
          id="calc-province-selector"
          label={provincePlaceholder}
          placeholder={provincePlaceholder}
          searchPlaceholder={searchProvincePh}
          emptyText={emptyText}
          options={provinceOptions}
          value={selectedProvinceId === 'NONE' ? '' : selectedProvinceId}
          isRTL={isRTL}
          onSelect={(pid) => onProvinceChange(pid || 'NONE')}
        />

        <SearchableCombobox
          id="calc-city-selector"
          label={cityPlaceholder}
          placeholder={cities.length ? cityPlaceholder : selectProvinceFirstText}
          searchPlaceholder={searchCityPh}
          emptyText={emptyText}
          options={cityOptions}
          value={selectedCityId === 'NONE' ? '' : selectedCityId}
          disabled={!cities.length}
          isRTL={isRTL}
          activeAccentColor={selectedCityData ? selectedZoneColor : undefined}
          onSelect={(cid) => onCityChange(cid || 'NONE')}
        />
      </div>

      {selectedCityData && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs transition-all"
          style={{
            borderColor: `${selectedZoneColor}66`,
            backgroundColor: `${selectedZoneColor}12`,
            boxShadow: `0 4px 18px -6px ${selectedZoneColor}44`,
          }}
        >
          <div className="flex items-center gap-2 font-medium text-foreground">
            <MapPin className="h-3.5 w-3.5 shrink-0" style={{ color: selectedZoneColor }} />
            <span>
              {locale === 'en'
                ? selectedCityData.name_en || selectedCityData.name
                : selectedCityData.name}
            </span>
          </div>
          {selectedZoneName && (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-background/85 px-2.5 py-0.5 text-[11px] font-semibold border border-border">
              <Sun className="h-3 w-3 shrink-0" style={{ color: selectedZoneColor }} />
              <span>{selectedZoneName}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
