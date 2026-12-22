/** When a live game moves on without the teacher pressing anything. Pure. */
import { GRACE_MS } from "@/lib/live/types";
import type { HostView } from "@/lib/live/views";

export function autoCommand(room: HostView, serverNow: number): "reveal" | "finish" | null {
  const command = room.phase === "question" ? "reveal" : room.phase === "playing" ? "finish" : null;
  if (!command) return null;
  if (room.deadline !== null && serverNow >= room.deadline + GRACE_MS) return command;
  // A phone that dropped out must not hold up the class.
  const online = room.players.filter((p) => p.online);
  const done = online.every((p) => (command === "reveal" ? p.answeredNow : p.progress >= (room.matching?.totalPairs ?? Infinity)));
  return online.length > 0 && done ? command : null;
}
