# Phase 20.9 — Implementation Details (QA & Release Preparation)

## 1. QA Verification Scope Executed
- **Backend (`AbrEnergy`):** `python -m pytest -q` against `config.settings.test` (PostgreSQL test DB `test_abrenv_test`).
- **Frontend (`abr-energy-frontend`):**
  - `npx tsc --noEmit`
  - `npx vitest run`
  - `npm run lint`
  - `npm run build`
- **Docker/Linux Gate (`RG-01`):** Checked via `Get-Command docker -ErrorAction SilentlyContinue` -> `docker: NOT INSTALLED`.
- **Live E2E (`Playwright`):** Checked listening ports 3000/8000 -> no live test server running; 3 pending migrations deferred under `RG-02`.

## 2. Verification Commands for RG-01 (Linux / CI)
When running on a Linux runner or Docker host:
```bash
docker build -f AbrEnergy/docker/Dockerfile -t abarenergy-backend:rc .
docker run --rm abarenergy-backend:rc python -c "import magic, PIL; from apps.calculator.pdf_service import generate_calculation_pdf; from apps.calculator.card_image import render_energy_card_png; print('OK')"
```
Verify:
1. `python:3.12-slim` image build succeeds.
2. `libmagic1` + `python-magic>=0.4.27,<0.5` loads without error.
3. `Pillow>=10.3,<10.4` + `libjpeg-dev` / `zlib1g-dev` / `libpng-dev` renders PNGs.
4. `Vazirmatn-Regular.ttf`, `Vazirmatn-Bold.ttf`, and `fonts-dejavu-core` are discovered and embedded in PDF/PNG outputs.
