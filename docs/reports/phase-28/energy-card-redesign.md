# Phase 28 — Energy Card Redesign Report

## 1. Backend PNG Renderer (`AbrEnergy/apps/calculator/card_image.py`)
- **Resolution & Identity**: 1280×720 high-resolution PNG with official AbarEnergy emerald/forest palette, `SiteSettings` logo, localized brand name, and `site_url`.
- **Isometric Solar Visual**: Embeds `render_isometric_png_image()` (2x-supersampled RGBA) showing the building, selected appliances, and 2/4/8/12 rooftop panels at ~30° tilt.
- **Local QR Code**: Generated locally via `build_qr_pillow_image(brand["site_url"])` using ReportLab's built-in `QrCodeWidget` (zero external APIs), with quiet zone and high contrast, pointing directly to the configured `site_url` from `SiteSettings` / `settings.SITE_URL`.
- **Public Output Rules**:
  - Raw PSH removed; replaced with `psh_zone` name (`Ray / پرتو`, `Flare / شعله`, `Taban / تابان`, `Khorshidi / خورشیدی`).
  - Internal `0.76` / `1.25` coefficients and `panel_count` text removed.
  - Documented environmental estimate shown when available.

## 2. Frontend Card (`abr-energy-frontend/src/components/calculator/EnergyCardVisual.tsx`)
- Displays official `/abar-energy-logo.png`, brand name, `brand.site_display`, `psh_zone` badge (no raw PSH), 3 core KPIs (no panel count text), consistent `environmental_impact` estimate, and local `QrCodeSvg` pointing to `brand.site_url || shareUrl`.
- Preserves all ownership, CSRF, and permission checks (`EnergyCardOwnerSerializer`, `PublicEnergyCardSerializer`, `check_card_ownership`).
