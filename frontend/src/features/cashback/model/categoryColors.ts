import type { ProviderCategory } from '../api/cashbackApi';

const UTILITIES = { background: 'var(--pill-utilities)', color: 'var(--pill-utilities-text)' };

/** The colours of the pills on the home screen: one for every utility, its own for mobile and internet. */
export const CATEGORY_PILLS: Record<ProviderCategory, { background: string; color: string }> = {
  MOBILE: { background: 'var(--pill-mobile)', color: 'var(--pill-mobile-text)' },
  INTERNET: { background: 'var(--pill-internet)', color: 'var(--pill-internet-text)' },
  ELECTRICITY: UTILITIES,
  WATER: UTILITIES,
  GAS: UTILITIES,
  HEATING: UTILITIES,
  TV: UTILITIES,
  WASTE: UTILITIES,
  METERS: UTILITIES,
  OTHER: UTILITIES,
};
