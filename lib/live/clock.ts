/**
 * How far this device's clock is from the server's; add it to Date.now().
 * School tablets are often minutes off, so countdowns never trust them.
 */
export function clockOffset(serverNow: number, sentAt: number, receivedAt: number): number {
  return serverNow - (sentAt + receivedAt) / 2;
}

/** Time left, as "1:05". Rounds up, so 0:00 means it is really over. */
export function clockText(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
