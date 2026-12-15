# راهنمای عملیاتی استقرار AbarEnergy روی VPS (Ubuntu 24.04 + `abarenergy.com`)

این راهنما برای اجرای مرحله‌به‌مرحله توسط مالک پروژه بدون نیاز به دانش قبلی DevOps نوشته شده است.
- **دامنه اصلی:** `https://abarenergy.com` (`www.abarenergy.com` به آن ریدایرکت می‌شود)
- **آدرس IP سرور:** `2.188.205.135`
- **سیستم‌عامل سرور:** Ubuntu 24.04 LTS

> **هشدار امنیتی:** هیچ رمز عبور، `SECRET_KEY` یا فایل `.env` را در Git ذخیره نکنید.

---

## ۱. اتصال SSH از Windows PowerShell
- **مسیر اجرا:** Windows PowerShell (روی سیستم شما)
```powershell
ssh root@2.188.205.135
```
- **خروجی موفق:** پس از وارد کردن رمز عبور یا کلید SSH، خط فرمان سرور (مثلاً `root@vps:~#`) نمایش داده می‌شود.
- **اگر خطا رخ داد:** اگر `Connection timed out` دیدید، دسترسی پورت 22 را در پنل سرور بررسی کنید. اگر `Permission denied` دیدید، نام کاربری (`root` یا `ubuntu`) و رمز را بررسی کنید.

---

## ۲. بررسی Ubuntu 24.04 و منابع سرور
- **مسیر اجرا:** روی VPS
```bash
lsb_release -a
free -h
df -h
```
- **خروجی موفق:** `Release: 24.04`، رم و فضای دیسک کافی (حداقل 5GB فضای آزاد).
- **توصیه مهم (ساخت Swap 2GB برای جلوگیری از کمبود رم هنگام Build فرانت‌اند):**
```bash
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' | tee -a /etc/fstab
free -h
```

---

## ۳. به‌روزرسانی سیستم‌عامل و نصب ابزارهای پایه + فایروال
- **مسیر اجرا:** روی VPS
```bash
apt update && apt upgrade -y
apt install -y git curl wget unzip build-essential libpq-dev libmagic1 pkg-config ufw fail2ban redis-server
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable
systemctl enable --now redis-server
```
- **خروجی موفق:** پایان بدون خطا و نمایش `Firewall is active and enabled on system startup`.

---

## ۴. نصب Python و وابستگی‌های سیستم
- **مسیر اجرا:** روی VPS
```bash
apt install -y python3 python3-venv python3-pip python3-dev
python3 --version
```
- **خروجی موفق:** `Python 3.12.x`

---

## ۵. نصب Node.js نسخه سازگار (20 LTS یا 22 LTS)
- **مسیر اجرا:** روی VPS
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs
node -v && npm -v
```
- **خروجی موفق:** `v20.x.x` و `10.x.x`
- **اگر خطا رخ داد:** در صورت کندی یا فیلتر بودن مخزن، از mirror رسمی یا `nvm` استفاده کنید.

---

## ۶. نصب PostgreSQL
- **مسیر اجرا:** روی VPS
```bash
apt install -y postgresql postgresql-contrib
systemctl enable --now postgresql
systemctl status postgresql --no-pager
```
- **خروجی موفق:** `Active: active (running)`

---

## ۷. ساخت Database و User اختصاصی
- **مسیر اجرا:** روی VPS
```bash
sudo -u postgres psql
```
در محیط `psql` دستورات زیر را وارد کنید (به جای `STRONG_DB_PASSWORD_HERE` یک رمز قوی بگذارید):
```sql
CREATE USER abrenv_user WITH PASSWORD 'STRONG_DB_PASSWORD_HERE';
CREATE DATABASE abrenv_prod OWNER abrenv_user ENCODING 'UTF8' LC_COLLATE 'C.UTF-8' LC_CTYPE 'C.UTF-8' TEMPLATE template0;
GRANT ALL PRIVILEGES ON DATABASE abrenv_prod TO abrenv_user;
\q
```
- **تست اتصال:**
```bash
PGPASSWORD='STRONG_DB_PASSWORD_HERE' psql -h 127.0.0.1 -U abrenv_user -d abrenv_prod -c "SELECT 1;"
```
- **خروجی موفق:** نمایش جدول با عدد `1`.

---

## ۸. ساخت کاربر سیستم و انتقال سورس پروژه از Git
- **مسیر اجرا:** روی VPS
```bash
useradd -m -s /bin/bash abarenergy || true
usermod -aG www-data abarenergy
mkdir -p /opt/abarenergy /var/log/abarenergy /var/backups/abarenergy
chown -R abarenergy:www-data /opt/abarenergy /var/log/abarenergy /var/backups/abarenergy
```
انتقال سورس (اگر ریپو خصوصی است، از Deploy Key یا HTTPS PAT استفاده کنید):
```bash
sudo -u abarenergy git clone <YOUR_GIT_REPO_URL> /opt/abarenergy
```
- **خروجی موفق:** پوشه‌های `/opt/abarenergy/AbrEnergy` و `/opt/abarenergy/abr-energy-frontend` و `/opt/abarenergy/deploy` ایجاد می‌شوند.

---

## ۹. ساخت Python Virtual Environment
- **مسیر اجرا:** `/opt/abarenergy`
```bash
sudo -u abarenergy python3 -m venv /opt/abarenergy/venv
/opt/abarenergy/venv/bin/pip install --upgrade pip
```
- **خروجی موفق:** نصب موفقیت‌آمیز `pip` در `/opt/abarenergy/venv`.

---

## ۱۰. نصب Backend Requirements
- **مسیر اجرا:** `/opt/abarenergy/AbrEnergy`
```bash
sudo -u abarenergy /opt/abarenergy/venv/bin/pip install -r /opt/abarenergy/AbrEnergy/requirements/production.txt
/opt/abarenergy/venv/bin/pip check
```
- **خروجی موفق:** `No broken requirements found.`

---

## ۱۱. ساخت فایل‌های Environment Variables
### ۱۱.۱. بک‌اند
```bash
cp /opt/abarenergy/deploy/.env.backend.production.example /opt/abarenergy/AbrEnergy/.env
```
سپس یک `SECRET_KEY` قوی بسازید:
```bash
/opt/abarenergy/venv/bin/python -c "import secrets; print(secrets.token_urlsafe(64))"
```
فایل `/opt/abarenergy/AbrEnergy/.env` را باز کنید:
```bash
nano /opt/abarenergy/AbrEnergy/.env
```
مقادیر `SECRET_KEY` و `DB_PASSWORD` را جایگزین کنید (بقیه مقادیر دامنه از قبل روی `abarenergy.com` تنظیم شده‌اند). سپس دسترسی را محدود کنید:
```bash
chown abarenergy:www-data /opt/abarenergy/AbrEnergy/.env
chmod 600 /opt/abarenergy/AbrEnergy/.env
```

### ۱۱.۲. فرانت‌اند
```bash
cp /opt/abarenergy/deploy/.env.frontend.production.example /opt/abarenergy/abr-energy-frontend/.env.production
chown abarenergy:www-data /opt/abarenergy/abr-energy-frontend/.env.production
chmod 600 /opt/abarenergy/abr-energy-frontend/.env.production
```
مطمئن شوید مقادیر زیر در آن ثبت شده‌اند:
- `NEXT_PUBLIC_SITE_URL=https://abarenergy.com`
- `NEXT_PUBLIC_API_URL=https://abarenergy.com/api/v1`

---

## ۱۲. اجرای Migration (فقط پس از Backup و تأیید مالک)
- **مسیر اجرا:** `/opt/abarenergy/AbrEnergy`
```bash
cd /opt/abarenergy/AbrEnergy
sudo -u abarenergy /opt/abarenergy/venv/bin/python manage.py check --deploy --settings=config.settings.production
```
اگر دیتابیس از قبل داده دارد، ابتدا Backup بگیرید (بخش ۲۲). سپس:
```bash
sudo -u abarenergy /opt/abarenergy/venv/bin/python manage.py migrate --noinput --settings=config.settings.production
```
- **ساخت کاربر ادمین اولیه (در صورت خالی بودن دیتابیس):**
```bash
sudo -u abarenergy /opt/abarenergy/venv/bin/python manage.py createsuperuser --settings=config.settings.production
```
- **خروجی موفق:** اجرای کامل `Applying ... OK`.

---

## ۱۳. اجرای `collectstatic` و آماده‌سازی پوشه `media`
- **مسیر اجرا:** `/opt/abarenergy/AbrEnergy`
```bash
cd /opt/abarenergy/AbrEnergy
mkdir -p /opt/abarenergy/AbrEnergy/staticfiles /opt/abarenergy/AbrEnergy/media
chown -R abarenergy:www-data /opt/abarenergy/AbrEnergy/staticfiles /opt/abarenergy/AbrEnergy/media
sudo -u abarenergy /opt/abarenergy/venv/bin/python manage.py collectstatic --noinput --settings=config.settings.production
```
- **خروجی موفق:** `... static files copied to '/opt/abarenergy/AbrEnergy/staticfiles'`.

---

## ۱۴. تست دستی Gunicorn (قبل از systemd)
- **مسیر اجرا:** `/opt/abarenergy/AbrEnergy`
```bash
cd /opt/abarenergy/AbrEnergy
sudo -u abarenergy /opt/abarenergy/venv/bin/gunicorn config.wsgi:application --bind 127.0.0.1:8000 --workers 2
```
در یک ترمینال دیگر تست کنید:
```bash
curl -fsS http://127.0.0.1:8000/api/v1/health/
```
- **خروجی موفق:** `{"status":"ok"}`. سپس با `Ctrl+C` این تست دستی را متوقف کنید.

---

## ۱۵. Build و تست دستی Next.js
- **مسیر اجرا:** `/opt/abarenergy/abr-energy-frontend`
```bash
cd /opt/abarenergy/abr-energy-frontend
sudo -u abarenergy npm ci --no-audit --no-fund
sudo -u abarenergy NODE_OPTIONS="--max-old-space-size=1536" npm run build
```
- **خروجی موفق:** پایان Build بدون خطا و نمایش لیست Routeها (`/fa`, `/en`, `/ar`, `/sitemap.xml`, `/robots.txt`).
- **اگر خطای `JavaScript heap out of memory` رخ داد:** مطمئن شوید Swap 2GB فعال است (بخش ۲) یا Build را روی سیستم قوی‌تر انجام داده و پوشه `.next` را با `rsync` منتقل کنید.

---

## ۱۶. تنظیم `systemd` و `logrotate`
- **مسیر اجرا:** روی VPS (با کاربر `root`)
```bash
cp /opt/abarenergy/deploy/systemd/abarenergy-backend.service /etc/systemd/system/
cp /opt/abarenergy/deploy/systemd/abarenergy-frontend.service /etc/systemd/system/
cp /opt/abarenergy/deploy/logrotate/abarenergy /etc/logrotate.d/abarenergy
systemctl daemon-reload
systemctl enable --now abarenergy-backend abarenergy-frontend
systemctl status abarenergy-backend abarenergy-frontend --no-pager
```
- **خروجی موفق:** هر دو سرویس در وضعیت `active (running)`.

---

## ۱۷. نصب و تنظیم Nginx (مرحله قبل از SSL)
```bash
apt install -y nginx certbot python3-certbot-nginx
mkdir -p /var/www/certbot
cp /opt/abarenergy/deploy/nginx/abarenergy.conf /etc/nginx/sites-available/abarenergy
ln -sf /etc/nginx/sites-available/abarenergy /etc/nginx/sites-enabled/abarenergy
rm -f /etc/nginx/sites-enabled/default
```
> **نکته مهم:** قبل از دریافت گواهی SSL، فایل `/etc/letsencrypt/live/abarenergy.com/fullchain.pem` هنوز وجود ندارد؛ بنابراین اگر در این لحظه `nginx -t` بگیرید روی خطوط `ssl_certificate` خطا می‌دهد. ابتدا فقط بلوک HTTP پورت 80 را موقتاً فعال کنید یا پس از تأیید DNS، ابتدا یک config موقت HTTP بگذارید، سپس `certbot --nginx` را اجرا کنید و بعد فایل کامل `deploy/nginx/abarenergy.conf` را جایگزین و reload کنید.

---

## ۱۸. اتصال دامنه (DNS)
طبق فایل `docs/reports/phase-30/dns-owner-handoff-fa.md` رکوردهای `A` برای `@` و `www` به IP `2.188.205.135` تنظیم شوند و با `nslookup abarenergy.com 8.8.8.8` تأیید شوند.

---

## ۱۹. دریافت و تمدید خودکار SSL (Let's Encrypt)
پس از اینکه DNS به `2.188.205.135` اشاره کرد:
```bash
certbot certonly --webroot -w /var/www/certbot -d abarenergy.com -d www.abarenergy.com --email <YOUR_EMAIL> --agree-tos --non-interactive
```
اگر قبلاً `options-ssl-nginx.conf` و `ssl-dhparams.pem` روی سرور نیستند، یک‌بار با `--nginx` یا `openssl dhparam` ساخته می‌شوند:
```bash
nginx -t && systemctl reload nginx
```
تست تمدید خودکار:
```bash
certbot renew --dry-run
```
- **خروجی موفق:** `Congratulations, all simulated renewals succeeded`.

---

## ۲۰. تنظیم `SiteSettings` در پنل مدیریت
1. وارد آدرس `https://abarenergy.com/fa/admin/settings` شوید.
2. فیلد **Website URL / آدرس وب‌سایت (`site_url`)** را دقیقاً برابر `https://abarenergy.com` ثبت و ذخیره کنید.
3. لوگوی شرکت را در همین بخش بارگذاری/تأیید کنید.

---

## ۲۱. تست نهایی سایت، API، PDF، Energy Card، QR Code و احراز هویت
1. اجرای اسکریپت‌های آماده‌سازی‌شده روی VPS:
```bash
bash /opt/abarenergy/deploy/scripts/preflight.sh
bash /opt/abarenergy/deploy/scripts/smoke-test.sh
```
2. در مرورگر بررسی کنید:
   - `http://abarenergy.com` -> ریدایرکت 301 به `https://abarenergy.com`
   - `https://www.abarenergy.com` -> ریدایرکت 301 به `https://abarenergy.com`
   - زبان‌های `/fa`، `/en`، `/ar`
   - ماشین‌حساب خورشیدی -> تولید PDF و Energy Card PNG -> بررسی آدرس `https://abarenergy.com` در فوتر PDF و اسکن QR Code
   - ورود/خروج ادمین در `/fa/admin` و بررسی کوکی‌های `Secure` و `HttpOnly` در DevTools

---

## ۲۲. Backup و Restore
- **اجرای دستی Backup:**
```bash
bash /opt/abarenergy/deploy/scripts/backup.sh
```
- **تنظیم Backup خودکار شبانه (ساعت ۳ بامداد):**
```bash
(crontab -l 2>/dev/null; echo "0 3 * * * /opt/abarenergy/deploy/scripts/backup.sh >> /var/log/abarenergy/backup.log 2>&1") | crontab -
```
- **Restore دیتابیس در مواقع اضطراری:**
```bash
pg_restore -h 127.0.0.1 -U abrenv_user -d abrenv_prod --clean --if-exists /var/backups/abarenergy/db/abrenv_YYYYMMDD_HHMMSS.dump
```

---

## ۲۳. به‌روزرسانی نسخه‌های بعدی
```bash
bash /opt/abarenergy/deploy/scripts/deploy.sh
# اگر migration جدید داشتید (فقط پس از backup):
bash /opt/abarenergy/deploy/scripts/deploy.sh --migrate
```

---

## ۲۴. Rollback (بازگشت به نسخه قبلی)
```bash
cd /opt/abarenergy
git log -n 5 --oneline
sudo -u abarenergy git checkout <PREVIOUS_COMMIT_HASH>
bash /opt/abarenergy/deploy/scripts/deploy.sh
# در صورت نیاز به بازگردانی دیتابیس، از pg_restore در بخش ۲۲ استفاده کنید.
```

---

## ۲۵. مانیتورینگ منابع و Logها
```bash
# وضعیت سرویس‌ها
systemctl status abarenergy-backend abarenergy-frontend nginx postgresql redis-server --no-pager

# مشاهده لاگ زنده بک‌اند و فرانت‌اند
journalctl -u abarenergy-backend -f
journalctl -u abarenergy-frontend -f
tail -f /var/log/abarenergy/backend-error.log /var/log/abarenergy/frontend-error.log /var/log/nginx/error.log

# مصرف رم و دیسک
free -h && df -h
```
