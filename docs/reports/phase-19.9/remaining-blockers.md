# Phase 19.9 — Remaining Blockers & Unverified Environments

## 1. Linux / Docker Build & Runtime Verification
- **Status**: **BLOCKED / NOT VERIFIED**
- **Reason**: `docker` and `docker-compose` are not installed on the current Windows host (`E:\Ilia Jamali\prog\abar\AbrEnergy`).
- **What Is Verified**: Static inspection of `AbrEnergy/docker/Dockerfile`, `AbrEnergy/docker/Dockerfile.dev`, `requirements/base.txt`, `requirements/production.txt`, and `requirements/dev.txt`.
- **What Remains Unverified**: Actual `docker build` and PDF/PNG generation inside Linux containers.

## 2. Reproducible Verification Procedure for Linux/Docker Host
Run the following commands on a Linux host with Docker installed:
```bash
cd AbrEnergy

# 1. Production image build & PDF font check
docker build -f docker/Dockerfile -t abrenergy-prod:phase19-9 .
docker run --rm -e DJANGO_SETTINGS_MODULE=config.settings.test abrenergy-prod:phase19-9 \
  python -c "import django; django.setup(); from apps.calculator.pdf_service import get_pdf_font_status, generate_calculation_pdf; print(get_pdf_font_status())"

# 2. Development image build & test execution
docker build -f docker/Dockerfile.dev -t abrenergy-dev:phase19-9 .
docker run --rm -e DJANGO_SETTINGS_MODULE=config.settings.test abrenergy-dev:phase19-9 \
  pytest apps/calculator/tests/test_phase19_9_pdf_fonts.py apps/calculator/tests/test_phase19_6_pdf_rtl.py -v
```
