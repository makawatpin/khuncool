"use client";

import { useCallback, useSyncExternalStore } from "react";

/*
 * Installing the teacher web app (/app) on a phone or computer.
 *
 * Chrome, Edge and Android browsers fire `beforeinstallprompt` once the page
 * qualifies (public/app.webmanifest, linked from app/app/layout.tsx); it is
 * kept here so a button can show the browser's own install dialog later.
 * Safari on iPhone/iPad has no such event: the teacher adds the page to the
 * home screen from the Share menu, so `ios` says to show those steps instead.
 */

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferred: InstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as InstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    installed = true;
    notify();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const mq = window.matchMedia("(display-mode: standalone)");
  mq.addEventListener("change", listener);
  return () => {
    listeners.delete(listener);
    mq.removeEventListener("change", listener);
  };
}

type Mode = "none" | "prompt" | "ios";

function snapshot(): Mode {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone || installed) return "none";
  if (deferred) return "prompt";
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  return ios ? "ios" : "none";
}

/**
 * `mode`: "prompt" when the browser's install dialog is ready, "ios" on
 * Safari for iPhone/iPad (show the Share menu steps), "none" when already
 * installed or the browser cannot install it.
 */
export function useInstallPrompt() {
  const mode = useSyncExternalStore(subscribe, snapshot, () => "none" as Mode);
  const install = useCallback(async () => {
    if (!deferred) return false;
    const e = deferred;
    deferred = null;
    await e.prompt();
    const { outcome } = await e.userChoice;
    notify();
    return outcome === "accepted";
  }, []);
  return { mode, install };
}
