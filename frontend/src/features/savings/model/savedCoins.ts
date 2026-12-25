const STORAGE_PREFIX = 'taborovets.jarCoins.';

/** How many coins were drawn in the jar the last time, or undefined if this browser has not drawn it yet. */
export function savedCoins(jarId: string): number | undefined {
  try {
    const saved = Number.parseInt(localStorage.getItem(STORAGE_PREFIX + jarId) ?? '', 10);
    return Number.isNaN(saved) ? undefined : saved;
  } catch {
    return undefined;
  }
}

export function saveCoins(jarId: string, coins: number): void {
  try {
    localStorage.setItem(STORAGE_PREFIX + jarId, String(coins));
  } catch {
    // Without the storage the coins are drawn from the cents of the balance.
  }
}
