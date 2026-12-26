/*
 * The last amount the client saw under each name. After a transfer the balance is on another screen, so the change
 * is counted when the client comes back to it. Only in memory: balances have no place in the browser's storage.
 */
const amounts = new Map<string, number>();

export function lastShownAmount(name: string): number | undefined {
  return amounts.get(name);
}

export function rememberShownAmount(name: string, amount: number): void {
  amounts.set(name, amount);
}

export function forgetShownAmounts(): void {
  amounts.clear();
}
