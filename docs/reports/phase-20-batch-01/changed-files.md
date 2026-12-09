# Changed Files (Batch 01)

## Backend (`AbrEnergy/`)
- `AbrEnergy/apps/calculator/psh_zones.py` (new)
- `AbrEnergy/apps/calculator/city_import_service.py` (modified)
- `AbrEnergy/apps/calculator/management/commands/seed_calculator_foundation.py` (modified)
- `AbrEnergy/apps/calculator/management/commands/sync_iran_city_zones.py` (new)
- `AbrEnergy/apps/calculator/api/v1/serializers/catalog.py` (modified)
- `AbrEnergy/apps/calculator/api/v1/views/catalog.py` (modified)
- `AbrEnergy/apps/calculator/tests/test_phase20_psh_zones_and_cities.py` (new)

## Frontend (`abr-energy-frontend/`)
- `abr-energy-frontend/src/lib/psh-zones.ts` (new)
- `abr-energy-frontend/src/api/calculator.ts` (modified)
- `abr-energy-frontend/src/app/[locale]/(public)/calculator/page.tsx` (modified)
- `abr-energy-frontend/src/app/[locale]/admin/zones/page.tsx` (modified)
- `abr-energy-frontend/src/__tests__/calculator/phase-20-psh-zones-and-cities.test.tsx` (new)

## Reports
- `docs/reports/phase-20.1/*`
- `docs/reports/phase-20.2/*`
- `docs/reports/phase-20.3/*`
- `docs/reports/phase-20-batch-01/*`

## Preserved Unchanged
- All Phase 19.9 user modifications (`card_image.py`, `pdf_service.py`, `Dockerfile.dev`, `requirements/base.txt`, `requirements/production.txt`, `fonts/`, `test_phase19_9_pdf_fonts.py`, `media/`).
- Original source files in `E:\Ilia Jamali\prog\abar\calculator\` (`Iran-Cities - PSH.xlsx`, `1.jpg`–`7.jpg`).
