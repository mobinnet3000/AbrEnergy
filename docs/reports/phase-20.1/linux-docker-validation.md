# Phase 20.1 — Linux / Docker Validation Report

## Status: BLOCKED / NOT VERIFIED (No Docker / Linux Container Runtime on Host)

### Environment Check
- Host OS: Windows
- `docker --version`: `CommandNotFoundException` (`docker` is not installed)
- `wsl --list --quiet`: No installed WSL Linux distribution
- Per safety rule: Docker was NOT installed on the host, and Linux runtime execution is NOT claimed as passed.

### Static Inspection of Docker Configuration
- `AbrEnergy/docker/Dockerfile` (Production):
  - Base image: `python:3.12-slim`
  - Installs `fonts-dejavu-core` + `libjpeg-dev zlib1g-dev libpng-dev libmagic1 libpq-dev gcc`
  - Installs `requirements/production.txt`
  - `COPY . .` copies `apps/calculator/fonts/` (`Vazirmatn-Regular.ttf`, `Vazirmatn-Bold.ttf`, `OFL.txt`) into `/app/apps/calculator/fonts/`
  - No `.dockerignore` excludes font assets.
  - Entrypoint/scripts: `chmod +x scripts/entrypoint.sh scripts/backup_db.sh scripts/backup_media.sh`
- `AbrEnergy/docker/Dockerfile.dev` (Development):
  - Base image: `python:3.12-slim`
  - Installs `fonts-dejavu-core` + `libjpeg-dev zlib1g-dev libpng-dev libpq-dev gcc`
  - Installs `requirements/dev.txt` (includes `-r base.txt`)
  - `COPY . .` copies `apps/calculator/fonts/`
  - Entrypoint: `chmod +x scripts/entrypoint.dev.sh`
- `AbrEnergy/docker-compose.yml` and `AbrEnergy/docker-compose.prod.yml`:
  - Build context `.` (`AbrEnergy/`) with `docker/Dockerfile.dev` and `docker/Dockerfile` respectively.

### Reproducible Commands for a Linux/Docker-Capable Host
```bash
cd AbrEnergy
docker build -f docker/Dockerfile.dev -t abarenergy-dev:test .
docker build -f docker/Dockerfile -t abarenergy-prod:test .

docker run --rm abarenergy-prod:test python -c "
import os
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.test')
import django; django.setup()
from apps.calculator.pdf_service import get_pdf_font_status, generate_calculation_pdf
from apps.calculator.card_image import get_card_font_status
print('PDF Font Status:', get_pdf_font_status())
print('Card Font Status:', get_card_font_status())
for lang in ('fa', 'ar', 'en'):
    pdf = generate_calculation_pdf({'city': 'تهران', 'appliances': [], 'energy': {'total_energy_wh': 1000, 'total_energy_kwh': 1}, 'solar': {'psh': 5.5, 'required_panel_power_w': 239.23, 'required_panel_power_kw': 0.24, 'panel_count': 1, 'panel_rated_power_w': 620, 'actual_array_capacity_w': 620, 'actual_array_capacity_kw': 0.62}, 'battery': {'autonomy_days': 1, 'nominal_voltage_v': 48, 'battery_type': 'lithium', 'battery_capacity_ah': 26.04, 'battery_energy_wh': 1250, 'battery_energy_kwh': 1.25}}, lang=lang)
    assert pdf.startswith(b'%PDF')
    print(lang, 'PDF bytes:', len(pdf))
"
```
