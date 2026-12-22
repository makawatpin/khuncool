/**
 * How far this device's clock is from the server's; add it to Date.now().
 * School tablets are often minutes off, so countdowns never trust them.
 */
export function clockOffset(serverNow: number, sentAt: number, receivedAt: number): number {
  return serverNow - (sentAt + receivedAt) / 2;
}
