# چک‌لیست عملیات و Observability — Phase 23.4

- **Health Endpoint:** مسیر `GET /api/v1/health/` پیاده‌سازی‌شده با بررسی واقعی اتصال دیتابیس (`503` در صورت قطع DB) و بدون افشای اطلاعات حساس.
- **پایش خطا (Sentry):** در `config/settings/production.py` پشتیبانی اختیاری `sentry-sdk` با `SENTRY_DSN` وجود دارد؛ نیازمند تنظیم `SENTRY_DSN` در سرور واقعی.
- **اسکریپت‌های بکاپ:** فایل‌های `AbrEnergy/scripts/backup_db.sh` و `backup_media.sh` در مخزن موجودند؛ زمان‌بندی واقعی Cron/Off-site Backup روی سرور تولید باید پیش از Go-Live راه‌اندازی و تست بازیابی شود (`NOT VERIFIED`).
- **لاگ‌برداری و نگهداری دیسک:** چرخش لاگ‌ها (Log Rotation) و مانیتورینگ فضای دیسک برای `media_volume` و `db_backups` در زیرساخت سرور مقصد مورد نیاز است.
