# Scope G — Energy Card & Gamification UX Remediation Report

## Confirmed UX Fixes Implemented (Within Approved Scope)

### Energy Card (`EnergyCardVisual.tsx` & `EnergyCardModal.tsx`)
1. **Compact KPI Readability (`EnergyCardVisual.tsx`)**:
   - Adjusted compact mode grid layout (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`), padding (`p-3`), and font sizes (`text-lg sm:text-xl`).
   - Removed `truncate` clipping on KPI subtitles and replaced with `break-words leading-snug`, eliminating truncated battery capacity / panel rating labels inside the modal.
2. **Optional Mobile Number Clarity (`EnergyCardModal.tsx`)**:
   - Removed the misleading required `*` marker on the mobile input label (`phone_label`).
   - Added explicit `energy_card.phone_required_for_share_only` guidance so users understand private PNG downloads require no phone number.
3. **Reopened Active Public Link Management (`EnergyCardModal.tsx`)**:
   - When `card.is_public === true` and `shareUrl` is not present (e.g., reopening the modal after reload, since raw tokens are hashed server-side), the modal now displays an explicit status notice (`energy_card.public_link_active_hidden`) alongside `Regenerate Token` and `Revoke Public Sharing` buttons.

### Gamification (`GamificationPanel.tsx` & `admin/achievements/page.tsx`)
1. **First-Use & Empty State Guidance**: Added `gamification.first_use_hint` when `total_points === 0 && unlocked_count === 0`.
2. **Achievement Progress Counters**: Rendered server-tracked progress counters (`Progress: X / 3`, `X / 1`) on locked achievements (`multi_category_explorer`, `system_refiner`, `first_calculation`, `energy_card_created`, `energy_card_shared`).
3. **Admin Achievements Localization & Policy Transparency (`admin/achievements/page.tsx`)**: Localized all headers/labels/badges (`fa`/`en`/`ar`) and added `gamification.admin_rules_notice` clarifying that automatic unlock rules are code-driven for the 8 built-in achievement codes.

## Policy Items Intentionally Left Unchanged
- No OTP/SMS provider or fake phone verification UI was added.
- No token expiration or data-retention policy was invented.
- Environmental metrics (CO₂ avoided & 15-year-old Zagros Oak) remain strictly `UNAVAILABLE` with honest pending-scientific-factors disclosure.
- Dynamic condition builders for custom achievements were not invented.
