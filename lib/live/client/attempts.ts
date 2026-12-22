/**
 * Ids for taps. A tap whose verdict never arrived may still have been counted,
 * so tapping the same pair again must reuse its id or it would cost points twice.
 */
export function attempts(newId: () => string) {
  const waiting = new Map<string, string>();
  return {
    idFor(key: string): string {
      const id = waiting.get(key) ?? newId();
      waiting.set(key, id);
      return id;
    },
    heard(key: string): void {
      waiting.delete(key);
    },
  };
}
