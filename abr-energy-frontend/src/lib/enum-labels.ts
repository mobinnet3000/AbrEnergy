/**
 * Central Enum and Label Resolution Dictionary for AbarEnergy.
 * Separates raw API/internal string codes from localized UI display labels.
 * Provides guaranteed SSR/hydration stability across Persian (RTL), Arabic (RTL), and English (LTR).
 */

import type { Locale } from '@/i18n/config';

export interface LocalizedLabel {
  fa: string;
  en: string;
  ar: string;
}

export const ENUM_DICTIONARY: Record<string, LocalizedLabel> = {
  // Global filters & defaults
  all: { fa: 'همه', en: 'All', ar: 'الكل' },
  none: { fa: 'هیچ‌کدام', en: 'None', ar: 'لا يوجد' },
  __none__: { fa: 'هیچ‌کدام', en: 'None', ar: 'لا يوجد' },

  // Locales
  fa: { fa: 'فارسی', en: 'Persian', ar: 'الفارسية' },
  en: { fa: 'انگلیسی', en: 'English', ar: 'الإنجليزية' },
  ar: { fa: 'عربی', en: 'Arabic', ar: 'العربية' },

  // User Roles
  super_admin: { fa: 'مدیر ارشد سامانه', en: 'Super Administrator', ar: 'المدير العام للنظام' },
  website_admin: { fa: 'مدیر وب‌سایت', en: 'Website Administrator', ar: 'مدير الموقع' },
  content_manager: { fa: 'مدیر محتوا', en: 'Content Manager', ar: 'مدير المحتوى' },
  product_manager: { fa: 'مدیر محصولات', en: 'Product Manager', ar: 'مدير المنتجات' },
  support_manager: { fa: 'مدیر پشتیبانی', en: 'Support Manager', ar: 'مدير الدعم الفني' },
  seo_manager: { fa: 'مدیر سئو', en: 'SEO Manager', ar: 'مدير تحسين محركات البحث' },
  engineer: { fa: 'مهندس فنی', en: 'Technical Engineer', ar: 'مهندس فني' },
  analyst: { fa: 'تحلیل‌گر داده', en: 'Data Analyst', ar: 'محلل بيانات' },
  customer: { fa: 'مشتری', en: 'Customer', ar: 'عميل' },

  // Content / Publication Statuses
  draft: { fa: 'پیش‌نویس', en: 'Draft', ar: 'مسودة' },
  published: { fa: 'منتشر شده', en: 'Published', ar: 'منشور' },
  scheduled: { fa: 'زمان‌بندی شده', en: 'Scheduled', ar: 'مجدول' },
  archived: { fa: 'بایگانی شده', en: 'Archived', ar: 'مؤرشف' },

  // Visibility States
  public: { fa: 'عمومی', en: 'Public', ar: 'عام' },
  unlisted: { fa: 'ثبت‌نشده در فهرست', en: 'Unlisted', ar: 'غير مدرج' },
  private: { fa: 'خصوصی', en: 'Private', ar: 'خاص' },

  // Contact & Inquiry Statuses
  new: { fa: 'جدید', en: 'New', ar: 'جديد' },
  pending: { fa: 'در انتظار بررسی', en: 'Pending Review', ar: 'قيد الانتظار' },
  reviewed: { fa: 'بررسی شده', en: 'Reviewed', ar: 'تمت المراجعة' },
  contacted: { fa: 'تماس گرفته شد', en: 'Contacted', ar: 'تم الاتصال' },
  in_progress: { fa: 'در حال اقدام', en: 'In Progress', ar: 'قيد التنفيذ' },
  completed: { fa: 'تکمیل شده', en: 'Completed', ar: 'مكتمل' },
  cancelled: { fa: 'لغو شده', en: 'Cancelled', ar: 'ملغى' },

  // Contact / Inquiry Form Types
  contact: { fa: 'پیام عمومی', en: 'General Inquiry', ar: 'استفسار عام' },
  consultation: { fa: 'درخواست مشاوره', en: 'Consultation Request', ar: 'طلب استشارة' },
  design_request: { fa: 'درخواست طراحی و مهندسی', en: 'Engineering & Design Request', ar: 'طلب تصميم وهندسة' },

  // Project Types
  residential: { fa: 'مسکونی', en: 'Residential', ar: 'سكني' },
  commercial: { fa: 'تجاری', en: 'Commercial', ar: 'تجاري' },
  industrial: { fa: 'صنعتی', en: 'Industrial', ar: 'صناعي' },
  agricultural: { fa: 'کشاورزی', en: 'Agricultural', ar: 'زراعي' },

  // Project Statuses
  planned: { fa: 'برنامه‌ریزی شده', en: 'Planned', ar: 'مخطط له' },
  maintenance: { fa: 'تعمیر و نگهداری', en: 'Maintenance', ar: 'صيانة' },

  // Account Statuses
  active: { fa: 'فعال', en: 'Active', ar: 'نشط' },
  inactive: { fa: 'غیرفعال', en: 'Inactive', ar: 'غير نشط' },

  // Notification States
  unread: { fa: 'خوانده نشده', en: 'Unread', ar: 'غير مقروءة' },
  read: { fa: 'خوانده شده', en: 'Read', ar: 'مقروءة' },

  // Solar Calculator: System Types
  off_grid: { fa: 'سیستم منفصل از شبکه (آف‌گرید)', en: 'Off-Grid Solar System', ar: 'نظام منفصل عن الشبكة' },
  on_grid: { fa: 'سیستم متصل به شبکه (آن‌گرید)', en: 'On-Grid Solar System', ar: 'نظام متصل بالشبكة' },
  hybrid: { fa: 'سیستم هیبریدی', en: 'Hybrid Solar System', ar: 'نظام هجين' },

  // Solar Calculator: Battery Types
  lithium: { fa: 'باتری لیتیوم-یون', en: 'Lithium-Ion Battery', ar: 'بطارية ليثيوم أيون' },
  lead_acid: { fa: 'باتری سرب-اسید', en: 'Lead-Acid Battery', ar: 'بطارية رصاص حمضية' },
  tubular: { fa: 'باتری تیوبلار صنعتی', en: 'Tubular Deep Cycle Battery', ar: 'بطارية أنبوبية صناعية' },

  // Media Library File Types
  image: { fa: 'تصویر', en: 'Image', ar: 'صورة' },
  document: { fa: 'سند / فایل', en: 'Document', ar: 'مستند' },
  video: { fa: 'ویدیو', en: 'Video', ar: 'فيديو' },

  // Document Types
  datasheet: { fa: 'کاتالوگ فنی (Datasheet)', en: 'Datasheet', ar: 'ورقة البيانات الفنية' },
  manual: { fa: 'راهنمای کاربری (Manual)', en: 'User Manual', ar: 'دليل المستخدم' },
  certificate: { fa: 'گواهینامه و استاندارد', en: 'Certificate', ar: 'شهادة الاعتماد' },
  catalog: { fa: 'کاتالوگ جامع', en: 'Catalog', ar: 'الكتالوج' },
  other: { fa: 'سایر', en: 'Other', ar: 'أخرى' },

  // Product Pricing Modes & Discounts
  regular: { fa: 'قیمت عادی', en: 'Regular Price', ar: 'سعر عادي' },
  sale: { fa: 'حراج و تخفیف ویژه', en: 'Special Sale', ar: 'عرض خاص' },
  call_for_price: { fa: 'تماس برای قیمت', en: 'Call for Price', ar: 'اتصل لمعرفة السعر' },
  percentage: { fa: 'درصدی', en: 'Percentage', ar: 'نسبة مئوية' },
  fixed: { fa: 'مبلغ ثابت', en: 'Fixed Amount', ar: 'مبلغ ثابت' },

  // Product Relation Types
  accessory: { fa: 'تجهیزات جانبی', en: 'Accessory', ar: 'ملحقات' },
  alternative: { fa: 'کالای جایگزین', en: 'Alternative', ar: 'بديل' },
  similar: { fa: 'کالای مشابه', en: 'Similar', ar: 'مشابه' },

  // Specification Data Types
  string: { fa: 'متن / رشته', en: 'Text / String', ar: 'نص' },
  number: { fa: 'عددی', en: 'Number', ar: 'رقم' },
  boolean: { fa: 'بله / خیر', en: 'Yes / No', ar: 'نعم / لا' },
  select: { fa: 'انتخابی', en: 'Select Option', ar: 'خيار محدد' },

  // SEO Robots Directives
  index_follow: { fa: 'نمایه‌سازی و دنبال کردن (Index, Follow)', en: 'Index & Follow', ar: 'فهرسة ومتابعة' },
  noindex_follow: { fa: 'عدم نمایه‌سازی، دنبال کردن (Noindex, Follow)', en: 'Noindex & Follow', ar: 'عدم فهرسة ومتابعة' },
  index_nofollow: { fa: 'نمایه‌سازی، عدم دنبال کردن (Index, Nofollow)', en: 'Index & Nofollow', ar: 'فهرسة وعدم متابعة' },
  noindex_nofollow: { fa: 'عدم نمایه‌سازی و عدم دنبال کردن (Noindex, Nofollow)', en: 'Noindex & Nofollow', ar: 'عدم فهرسة وعدم متابعة' },

  // SEO Search Intents
  informational: { fa: 'اطلاعاتی', en: 'Informational', ar: 'معلوماتي' },
  navigational: { fa: 'ناوبری / برند', en: 'Navigational', ar: 'تصفحي' },
  transactional: { fa: 'تراکنشی / خرید', en: 'Transactional / Purchase', ar: 'معاملاتي' },

  // Priority Levels
  high: { fa: 'بالا', en: 'High', ar: 'عالي' },
  medium: { fa: 'متوسط', en: 'Medium', ar: 'متوسط' },
  low: { fa: 'پایین', en: 'Low', ar: 'منخفض' },

  // Activity Log Actions
  create: { fa: 'ایجاد', en: 'Create', ar: 'إنشاء' },
  update: { fa: 'ویرایش', en: 'Update', ar: 'تحديث' },
  delete: { fa: 'حذف', en: 'Delete', ar: 'حذف' },
  login: { fa: 'ورود', en: 'Login', ar: 'تسجيل الدخول' },
  export: { fa: 'خروجی اکسل/CSV', en: 'Export', ar: 'تصدير' },
  publish: { fa: 'انتشار', en: 'Publish', ar: 'نشر' },

  // Ordering & Sorting
  '-created_at': { fa: 'جدیدترین', en: 'Newest First', ar: 'الأحدث أولاً' },
  'created_at': { fa: 'قدیمی‌ترین', en: 'Oldest First', ar: 'الأقدم أولاً' },
  'price': { fa: 'ارزان‌ترین', en: 'Price: Low to High', ar: 'السعر: من الأقل للأعلى' },
  '-price': { fa: 'گران‌ترین', en: 'Price: High to Low', ar: 'السعر: من الأعلى للأقل' },
  'title': { fa: 'عنوان (الف-ی)', en: 'Title: A to Z', ar: 'الاسم: أ إلى ي' },
};

/**
 * Resolves a display label for a given internal enum value and locale.
 * Returns undefined if the value is not in the dictionary.
 */
export function getEnumLabel(value: unknown, locale: Locale = 'fa'): string | undefined {
  if (typeof value !== 'string') return undefined;
  const entry = ENUM_DICTIONARY[value];
  if (!entry) return undefined;
  return entry[locale] || entry.fa || entry.en;
}

/**
 * Returns a human-readable fallback for any unknown option.
 * Prevents raw ugly technical strings from flashing to users.
 */
export function getUnknownOptionFallback(value: unknown, locale: Locale = 'fa'): string {
  if (value === undefined || value === null || value === '') return '';
  const str = String(value);
  if (locale === 'fa') return `گزینه: ${str}`;
  if (locale === 'ar') return `خيار: ${str}`;
  return `Option: ${str}`;
}
