"use client";

import { useEffect, useRef } from "react";
import type { HostView } from "@/lib/live/views";
import { autoCommand } from "./autoAdvance";

const RETRY_MS = 3000;

/** Sends "reveal" or "finish" when its moment comes, and again every 3 s if it did not get through. */
export function useAutoAdvance(room: HostView, serverNow: number, busy: boolean, onCommand: (command: string) => void): void {
  const last = useRef({ version: -1, at: 0 });
  const command = autoCommand(room, serverNow);
  useEffect(() => {
    if (!command || busy) return;
    if (last.current.version === room.version && serverNow - last.current.at < RETRY_MS) return;
    last.current = { version: room.version, at: serverNow };
    onCommand(command);
  }, [command, busy, room.version, serverNow, onCommand]);
}
