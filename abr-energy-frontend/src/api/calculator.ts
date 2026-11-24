import axiosInstance from './axios';

export interface ApplianceCategoryItem {
  id: string;
  name: string;
  name_en?: string;
  slug: string;
  icon?: string;
  image?: string | null;
  display_order: number;
  is_active: boolean;
  appliances_count?: number;
}

export interface ApplianceVariantItem {
  id: string;
  appliance: string;
  appliance_name?: string;
  name: string;
  name_en?: string;
  model_identifier?: string;
  power_w: number | null;
  default_daily_hours: number | null;
  min_daily_hours?: number | null;
  max_daily_hours?: number | null;
  image?: string | null;
  image_url?: string;
  is_active: boolean;
  display_order: number;
  is_complete: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ApplianceItem {
  id: string;
  category?: string | null;
  category_detail?: ApplianceCategoryItem | null;
  category_name?: string;
  subcategory?: string;
  effective_category: string;
  name: string;
  name_en?: string;
  description?: string;
  image?: string | null;
  image_url?: string;
  default_power_w: number | null;
  default_daily_hours: number | null;
  min_daily_hours?: number | null;
  max_daily_hours?: number | null;
  model_or_variant?: string;
  is_active: boolean;
  display_order: number;
  is_complete: boolean;
  variants: ApplianceVariantItem[];
  created_at?: string;
  updated_at?: string;
}

export interface SolarZoneItem {
  id: string;
  code: string;
  name: string;
  display_name: string;
  psh_value: number;
  color: string;
  min_psh?: number | null;
  max_psh?: number | null;
  description?: string;
  source_info?: string;
  is_active: boolean;
  display_order: number;
  cities_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface ProvinceItem {
  id: string;
  name: string;
  name_en?: string;
  slug: string;
  is_active: boolean;
  cities_count?: number;
}

export interface CityItem {
  id: string;
  province: string;
  province_name?: string;
  name: string;
  name_en?: string;
  slug?: string;
  latitude?: string;
  longitude?: string;
  psh: number;
  average_temperature?: number | null;
  optimum_tilt?: number | null;
  zone?: string | null;
  zone_name?: string | null;
  zone_display_name?: string | null;
  zone_color?: string | null;
  zone_psh?: number | null;
  source_info?: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CityImportStats {
  source_file: string;
  total_rows_scanned: number;
  provinces_created: number;
  provinces_existing: number;
  cities_created: number;
  cities_updated: number;
  rejected_rows: Array<{
    row: number;
    reason: string;
    data: Record<string, unknown>;
  }>;
  rejected_count: number;
  total_provinces: number;
  total_cities: number;
}

// ==============================================================================
// Admin API Methods
// ==============================================================================

export const adminCalculatorApi = {
  // Appliances
  listAppliances: async (params?: Record<string, string | number | boolean>) => {
    const res = await axiosInstance.get('/calculator/admin/appliances/', { params });
    return res.data;
  },
  getAppliance: async (id: string): Promise<ApplianceItem> => {
    const res = await axiosInstance.get(`/calculator/admin/appliances/${id}/`);
    return res.data;
  },
  createAppliance: async (data: Partial<ApplianceItem>): Promise<ApplianceItem> => {
    const res = await axiosInstance.post('/calculator/admin/appliances/', data);
    return res.data;
  },
  updateAppliance: async (id: string, data: Partial<ApplianceItem>): Promise<ApplianceItem> => {
    const res = await axiosInstance.patch(`/calculator/admin/appliances/${id}/`, data);
    return res.data;
  },
  deleteAppliance: async (id: string): Promise<void> => {
    await axiosInstance.delete(`/calculator/admin/appliances/${id}/`);
  },
  toggleApplianceActive: async (id: string): Promise<{ id: string; is_active: boolean; message: string }> => {
    const res = await axiosInstance.post(`/calculator/admin/appliances/${id}/toggle-active/`);
    return res.data;
  },

  // Appliance Variants
  addVariant: async (applianceId: string, data: Partial<ApplianceVariantItem>): Promise<ApplianceVariantItem> => {
    const res = await axiosInstance.post(`/calculator/admin/appliances/${applianceId}/variants/`, data);
    return res.data;
  },
  updateVariant: async (id: string, data: Partial<ApplianceVariantItem>): Promise<ApplianceVariantItem> => {
    const res = await axiosInstance.patch(`/calculator/admin/variants/${id}/`, data);
    return res.data;
  },
  deleteVariant: async (id: string): Promise<void> => {
    await axiosInstance.delete(`/calculator/admin/variants/${id}/`);
  },
  toggleVariantActive: async (id: string): Promise<{ id: string; is_active: boolean; message: string }> => {
    const res = await axiosInstance.post(`/calculator/admin/variants/${id}/toggle-active/`);
    return res.data;
  },

  // Categories
  listCategories: async (params?: Record<string, string | number | boolean>) => {
    const res = await axiosInstance.get('/calculator/admin/categories/', { params });
    return res.data;
  },
  createCategory: async (data: Partial<ApplianceCategoryItem>): Promise<ApplianceCategoryItem> => {
    const res = await axiosInstance.post('/calculator/admin/categories/', data);
    return res.data;
  },
  updateCategory: async (id: string, data: Partial<ApplianceCategoryItem>): Promise<ApplianceCategoryItem> => {
    const res = await axiosInstance.patch(`/calculator/admin/categories/${id}/`, data);
    return res.data;
  },
  deleteCategory: async (id: string): Promise<void> => {
    await axiosInstance.delete(`/calculator/admin/categories/${id}/`);
  },

  // Solar Radiation Zones
  listZones: async (params?: Record<string, string | number | boolean>) => {
    const res = await axiosInstance.get('/calculator/admin/zones/', { params });
    return res.data;
  },
  getZone: async (id: string): Promise<SolarZoneItem> => {
    const res = await axiosInstance.get(`/calculator/admin/zones/${id}/`);
    return res.data;
  },
  createZone: async (data: Partial<SolarZoneItem>): Promise<SolarZoneItem> => {
    const res = await axiosInstance.post('/calculator/admin/zones/', data);
    return res.data;
  },
  updateZone: async (id: string, data: Partial<SolarZoneItem>): Promise<SolarZoneItem> => {
    const res = await axiosInstance.patch(`/calculator/admin/zones/${id}/`, data);
    return res.data;
  },
  deleteZone: async (id: string): Promise<void> => {
    await axiosInstance.delete(`/calculator/admin/zones/${id}/`);
  },

  // Provinces & Cities
  listProvinces: async (): Promise<ProvinceItem[]> => {
    const res = await axiosInstance.get('/calculator/admin/provinces/');
    return res.data;
  },
  listCities: async (params?: Record<string, string | number | boolean>) => {
    const res = await axiosInstance.get('/calculator/admin/cities/', { params });
    return res.data;
  },
  getCity: async (id: string): Promise<CityItem> => {
    const res = await axiosInstance.get(`/calculator/admin/cities/${id}/`);
    return res.data;
  },
  createCity: async (data: Partial<CityItem>): Promise<CityItem> => {
    const res = await axiosInstance.post('/calculator/admin/cities/', data);
    return res.data;
  },
  updateCity: async (id: string, data: Partial<CityItem>): Promise<CityItem> => {
    const res = await axiosInstance.patch(`/calculator/admin/cities/${id}/`, data);
    return res.data;
  },
  deleteCity: async (id: string): Promise<void> => {
    await axiosInstance.delete(`/calculator/admin/cities/${id}/`);
  },
  bulkAssignZone: async (cityIds: string[], zoneId: string | null): Promise<{ success: boolean; updated_count: number; message: string }> => {
    const res = await axiosInstance.post('/calculator/admin/cities/bulk-assign-zone/', {
      city_ids: cityIds,
      zone_id: zoneId,
    });
    return res.data;
  },
  triggerExcelImport: async (options?: { file_path?: string; assign_zones?: boolean }): Promise<{ success: boolean; stats: CityImportStats; message: string }> => {
    const res = await axiosInstance.post('/calculator/admin/cities/import-excel/', options || {});
    return res.data;
  },
};

// ==============================================================================
// Public Calculator Catalog API Methods
// ==============================================================================

export const publicCalculatorCatalogApi = {
  getAppliances: async (): Promise<{ count: number; results: ApplianceItem[] }> => {
    const res = await axiosInstance.get('/calculator/catalog/appliances/');
    return res.data;
  },
  getProvinces: async (): Promise<{ count: number; results: ProvinceItem[] }> => {
    const res = await axiosInstance.get('/calculator/catalog/provinces/');
    return res.data;
  },
  getCities: async (params?: { province_id?: string; province?: string }): Promise<{ count: number; results: CityItem[] }> => {
    const res = await axiosInstance.get('/calculator/catalog/cities/', { params });
    return res.data;
  },
  getZones: async (): Promise<{ count: number; results: SolarZoneItem[] }> => {
    const res = await axiosInstance.get('/calculator/catalog/zones/');
    return res.data;
  },
};
