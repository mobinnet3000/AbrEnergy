/**
 * Client-side Easter Egg state for the hidden creator portfolio page.
 *
 * Security & Policy Notes:
 * - State is strictly in-memory (no localStorage/sessionStorage) so page refresh
 *   or direct URL access always starts locked with counter = 0.
 * - Only consecutive real clicks on the main navigation Home button increment
 *   the counter; any other click, navigation, or locale switch resets it to 0.
 * - On the 10th consecutive click, unlocks once, resets counter to 0, and
 *   triggers navigation to the hidden portfolio route.
 */

export const REQUIRED_HOME_CLICKS = 10;
export const HIDDEN_PORTFOLIO_PATH = '/creator/ilia-jamali';

let consecutiveHomeClicks = 0;
let portfolioUnlocked = false;

export function registerHomeNavClick(): { count: number; unlockedNow: boolean } {
  consecutiveHomeClicks += 1;
  if (consecutiveHomeClicks >= REQUIRED_HOME_CLICKS) {
    consecutiveHomeClicks = 0;
    portfolioUnlocked = true;
    return { count: REQUIRED_HOME_CLICKS, unlockedNow: true };
  }
  return { count: consecutiveHomeClicks, unlockedNow: false };
}

export function resetHomeNavClicks(): void {
  consecutiveHomeClicks = 0;
}

export function getHomeClickCount(): number {
  return consecutiveHomeClicks;
}

export function isPortfolioUnlocked(): boolean {
  return portfolioUnlocked;
}

export function lockPortfolio(): void {
  portfolioUnlocked = false;
  consecutiveHomeClicks = 0;
}
