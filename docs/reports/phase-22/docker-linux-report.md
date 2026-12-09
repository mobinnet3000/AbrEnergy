# Phase 22 — Docker & Linux Release Verification Report

## Status: `BLOCKED / NOT VERIFIED`

## Environment Checks Performed
1. `docker --version`:
   - Command exited with code `1`: `The term 'docker' is not recognized as the name of a cmdlet, function, script file, or operable program.`
2. `wsl --list --quiet`:
   - Printed `wsl.exe` usage/help with no installed Linux distributions available.
3. `.github/workflows`:
   - Not present in repository; no GitHub Actions Linux runner available locally.

## Static & Asset Readiness Verified in Repository
- `AbrEnergy/docker/Dockerfile` and `AbrEnergy/docker/Dockerfile.dev` include `libmagic1`, `libjpeg-dev`, `zlib1g-dev`, `libpng-dev`, `fonts-dejavu-core`, and `gunicorn`.
- `AbrEnergy/requirements/base.txt` includes `Pillow>=10.3,<10.4`, `reportlab>=4.2,<5.2`, `arabic-reshaper>=3.0,<4.0`, `python-bidi>=0.6,<0.7`, and `python-magic>=0.4.27,<0.5`.
- `AbrEnergy/apps/calculator/fonts/` contains `OFL.txt`, `Vazirmatn-Regular.ttf`, and `Vazirmatn-Bold.ttf`.

## Required Action Before Production Release
Run Docker image build and container smoke tests (Backend `gunicorn`, `libmagic1`, `Pillow`, `ReportLab`, `Vazirmatn` font family registration, PDF/PNG generation in `fa`/`en`/`ar`, and Frontend Next.js build) on a Linux host or CI runner with Docker Engine.
