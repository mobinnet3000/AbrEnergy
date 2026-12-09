# بررسی امنیتی — Batch 02 (Phases 20.4 – 20.6)

1. **کنترل دسترسی سمت سرور (RBAC):**
   - مجوزهای Admin Catalog در Backend (`IsCalculatorCatalogAdmin`) و Admin Zoning (`IsCalculatorAdmin`) با Frontend (`canManageCalculatorCatalog`, `canManageZoning`) هماهنگ‌سازی شدند.
   - نقش `analyst` در Backend به‌صورت فقط‌خواندنی (`SAFE_METHODS`) محدود است و نقش‌های غیرمجاز (`customer`, `content_manager`) با `403 Forbidden` مسدود می‌شوند.
2. **اعتبارسنجی سمت سرور (Server-Authoritative):**
   - توان تجهیزات کاتالوگ (`is_custom=False`) همیشه از دیتابیس خوانده می‌شود و ارسال `power_w` از کلاینت برای اقلام کاتالوگ مسدود است.
   - اقلام سفارشی (`is_custom=True`) دارای اعتبارسنجی `power_w >= 0.01` و ایزوله‌سازی کامل از کاتالوگ عمومی هستند.
3. **مالکیت و حریم خصوصی کارت انرژی و تاریخچه:**
   - دسترسی به `CalculationHistory` و `EnergyCard` فقط برای مالک (`user` یا نشست امضاشده `session_id`) مجاز است.
   - توکن اشتراک‌گذاری عمومی به‌صورت هش SHA-256 ذخیره می‌شود و `PublicEnergyCardSerializer` هیچ داده حساسی (شماره تلفن، رضایت‌نامه‌ها، شناسه‌های داخلی) را افشا نمی‌کند.
   - دانلود خصوصی PNG کارت انرژی بدون اجبار شماره تلفن انجام می‌شود.
