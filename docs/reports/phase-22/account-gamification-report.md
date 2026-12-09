# Phase 22 — Account & Gamification Report

## Changes
1. **Removed from Public Calculator & Results:** `GamificationPanel` is no longer rendered on `/[locale]/calculator` or `/[locale]/calculator/results/[id]`.
2. **Moved to User Account (`/dashboard`):**
   - `abr-energy-frontend/src/app/[locale]/dashboard/page.tsx` fetches `energyCardApi.getGamificationProgress()` and renders `GamificationPanel` (level, points, progress bar, and achievements list).
   - `abr-energy-frontend/src/app/[locale]/dashboard/calculations/page.tsx` provides paginated calculation history, PDF download, Energy Card creation/viewing, and a direct link (`view_full_results`) to `/[locale]/calculator/results/[id]`.
3. **Level-Up Notification:**
   - Backend `handle_level_up_notification()` in `AbrEnergy/apps/calculator/gamification.py` detects `new_level > previous_level`, attaches `level_up` metadata to the response, and creates a deduplicated `Notification` (`link="/dashboard?level=<N>"`) for authenticated users.
   - Frontend displays a non-intrusive top toast (`gamification.level_up_title` / `gamification.level_up_desc`) with a `View Account` action button in `fa`, `en`, and `ar`.
