# Phase 20.1 Summary

- Verified `Vazirmatn-Regular.ttf`, `Vazirmatn-Bold.ttf`, and `OFL.txt` SHA-256 checksums match Phase 19.9.
- Verified `pdf_service.py` and `card_image.py` share `get_font_family_candidates()` with zero runtime downloads.
- Statically verified `docker/Dockerfile`, `docker/Dockerfile.dev`, `docker-compose.yml`, `docker-compose.prod.yml`, `requirements/`, and `scripts/entrypoint*.sh`.
- Host PDF/Card tests: `30 passed in 1.05s`.
- Linux/Docker container build & run: **BLOCKED / NOT VERIFIED** (no Docker on host).
