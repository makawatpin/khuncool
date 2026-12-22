import { LIVE_CAPACITY } from "./types";

export type SeatStatus = { level: "free" | "tight" | "full"; left: number };

/** Seats another normal class needs; with fewer left after booking, the badge turns yellow. */
const COMFORT = 40;

/** Can a room for `requested` students open now? One more seat is the teacher's own screen. */
export function seatStatus(used: number, requested: number): SeatStatus {
  const left = Math.max(0, LIVE_CAPACITY - used - 1);
  if (left < requested) return { level: "full", left };
  return { level: left - requested >= COMFORT ? "free" : "tight", left };
}
