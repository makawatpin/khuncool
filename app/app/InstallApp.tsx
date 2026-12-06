"use client";

import { useState, useSyncExternalStore } from "react";
import { useInstallPrompt } from "@/lib/useInstallPrompt";

/*
 * "Put the teacher app on your home screen": a card on the Today board
 * (until the teacher dismisses it) and a quieter button in the menus that
 * stays available. Neither shows once the app is installed or where the
 * browser cannot install it.
 */

const DISMISS_KEY = "khuncool.app.installDismissed";
const dismissListeners = new Set<() => void>();

function useDismissed() {
  return useSyncExternalStore(
    (l) => {
      dismissListeners.add(l);
      return () => dismissListeners.delete(l);
    },
    () => {
      try {
        return window.localStorage.getItem(DISMISS_KEY) === "1";
      } catch {
        return false;
      }
    },
    () => true,
  );
}

function dismiss() {
  try {
    window.localStorage.setItem(DISMISS_KEY, "1");
  } catch {
    /* ignore */
  }
  dismissListeners.forEach((l) => l());
}

function IosSteps() {
  return (
    <ol className="m-0 mt-2.5 list-decimal space-y-1 pl-5 text-[13.5px] leading-[1.6] text-ink-secondary">
      <li>
        เปิดหน้านี้ใน <b className="text-ink">Safari</b> แล้วกดปุ่มแชร์{" "}
        <span aria-hidden="true">(สี่เหลี่ยมมีลูกศรชี้ขึ้น)</span>
      </li>
      <li>
        เลือก <b className="text-ink">“เพิ่มไปยังหน้าจอโฮม”</b> แล้วกด <b className="text-ink">เพิ่ม</b>
      </li>
    </ol>
  );
}

export function InstallCard() {
  const { mode, install } = useInstallPrompt();
  const dismissed = useDismissed();
  const [showSteps, setShowSteps] = useState(false);
  if (mode === "none" || dismissed) return null;

  return (
    <div className="kc-clay mt-4 px-5 py-4">
      <div className="flex flex-wrap items-center gap-3">
        <span aria-hidden="true" className="text-[24px]">
          📲
        </span>
        <div className="min-w-[200px] flex-1">
          <p className="m-0 text-[15px] font-bold text-ink">ติดตั้งแอปครูไว้บนหน้าจอ</p>
          <p className="m-0 text-[13.5px] leading-[1.6] text-ink-secondary">
            แตะไอคอนแล้วเข้าบันทึกวันนี้ได้ทันที ไม่ต้องพิมพ์ชื่อเว็บ
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={dismiss} className="kc-btn kc-btn-soft text-[13.5px]">
            ไม่ใช่ตอนนี้
          </button>
          {mode === "prompt" ? (
            <button type="button" onClick={() => void install()} className="kc-btn kc-btn-primary text-[13.5px]">
              ติดตั้งแอป
            </button>
          ) : (
            <button
              type="button"
              aria-expanded={showSteps}
              onClick={() => setShowSteps((v) => !v)}
              className="kc-btn kc-btn-primary text-[13.5px]"
            >
              ดูวิธีติดตั้ง
            </button>
          )}
        </div>
      </div>
      {mode === "ios" && showSteps && <IosSteps />}
    </div>
  );
}

/** Always-available entry in the menus (ignores the card's dismissal). */
export function InstallMenuButton({ className = "" }: { className?: string }) {
  const { mode, install } = useInstallPrompt();
  const [showSteps, setShowSteps] = useState(false);
  if (mode === "none") return null;

  return (
    <div className={className}>
      <button
        type="button"
        aria-expanded={mode === "ios" ? showSteps : undefined}
        onClick={() => (mode === "prompt" ? void install() : setShowSteps((v) => !v))}
        className="kc-btn kc-btn-soft w-full justify-start text-[13.5px]"
      >
        <span aria-hidden="true">📲</span>
        ติดตั้งแอปบนเครื่องนี้
      </button>
      {mode === "ios" && showSteps && <IosSteps />}
    </div>
  );
}
