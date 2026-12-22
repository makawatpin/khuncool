/** Which screen a student's phone shows, and what it says when joining fails. Pure. */
import type { PlayerView } from "@/lib/live/views";

export type Screen =
  | "join"
  | "waiting"
  | "question"
  | "sent"
  | "reveal"
  | "matching"
  | "board-done"
  | "finished"
  | "closed"
  | "removed";

export function screenFor(view: PlayerView | null, failure: string | null): Screen {
  if (failure === "removed" || failure === "closed") return failure;
  if (!view) return "join";
  switch (view.phase) {
    case "question":
      return view.question?.picked == null ? "question" : "sent";
    case "playing":
      return view.matching && view.matching.matched.length >= view.matching.total ? "board-done" : "matching";
    case "reveal":
    case "finished":
      return view.phase;
    default:
      return "waiting";
  }
}

const JOIN_ERRORS: Record<string, string> = {
  closed: "ห้องนี้ยังไม่เปิดหรือปิดแล้ว ถามครูเพื่อขอรหัสใหม่",
  locked: "ครูล็อกห้องแล้ว",
  full: "ห้องเต็มแล้ว",
  finished: "เกมนี้จบแล้ว รอครูเปิดรอบใหม่",
  invalid: "ใส่รหัส 6 หลักและชื่อให้ครบ",
  offline: "ต่ออินเทอร์เน็ตไม่ได้ ลองอีกครั้ง",
};

export function joinError(code: string): string {
  return JOIN_ERRORS[code] ?? "เข้าห้องไม่สำเร็จ ลองอีกครั้ง";
}
