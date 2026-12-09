# Phase 20.6 — Output Validation (PDF & Energy Card Visual Audit)

## 1. Multilingual PDF Output (`generate_calculation_pdf`)
Generated and visually inspected on 2026-12-02:
- `evidence/sample-calculation-fa.pdf` (36,983 bytes) — RTL, Vazirmatn Regular/Bold embedded, Jalali date (`1405/09/11`), Tehran (`PSH = 5.20`), `4,320 Wh/d`, `1,093.1 W`, `2` panels (`AE-620M 620W`, `1.24 kW` actual), `168.75 Ah` (`48V | 8.10 kWh`), Engineering Boundaries notice included.
- `evidence/sample-calculation-en.pdf` (25,315 bytes) — LTR, identical engineering values and units.
- `evidence/sample-calculation-ar.pdf` (36,445 bytes) — RTL Arabic shaping, identical engineering values and units.

## 2. Multilingual Energy Card PNG (`render_energy_card_png`)
Generated and visually inspected on 2026-12-02:
- `evidence/sample-energy-card-fa.png` (53,751 bytes) — AbarEnergy dark-green/emerald/gold brand identity, crisp Persian text, Jalali date, `4.32 kWh`, `168.75 Ah`, `1.24 kW`, `2` panels (`AE-620M 620W`), no PII exposed.
- `evidence/sample-energy-card-en.png` (45,737 bytes) — LTR layout, crisp English text.
- `evidence/sample-energy-card-ar.png` (49,179 bytes) — RTL layout, crisp Arabic text.
