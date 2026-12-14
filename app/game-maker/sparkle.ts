import { reducedMotion } from "@/app/gift-exchange/fx";

const GLYPHS = ["★", "✦", "●", "♥"];
const COLORS = ["#facc15", "#f472b6", "#38bdf8", "#4ade80", "#a78bfa", "#fb923c"];

/**
 * A small burst of stars from the middle of `from`, drawn in `host` (an
 * absolutely positioned, overflow-hidden, pointer-events:none layer).
 * Used as the "correct!" reward inside the games.
 */
export function sparkle(host: HTMLElement | null, from: Element | null, pieces = 14): void {
  if (!host || !from || reducedMotion()) return;
  const h = host.getBoundingClientRect();
  const r = from.getBoundingClientRect();
  const cx = r.left + r.width / 2 - h.left;
  const cy = r.top + r.height / 2 - h.top;
  const reach = Math.max(60, Math.min(r.width, 220) * 0.7);
  for (let i = 0; i < pieces; i++) {
    const angle = (i / pieces) * Math.PI * 2 + Math.random() * 0.4;
    const dist = reach * (0.6 + Math.random() * 0.6);
    const size = 14 + Math.random() * 14;
    const bit = document.createElement("span");
    bit.textContent = GLYPHS[i % GLYPHS.length];
    bit.style.cssText = `position:absolute;left:${cx.toFixed(0)}px;top:${cy.toFixed(0)}px;font-size:${size.toFixed(0)}px;line-height:1;margin:-0.5em;color:${COLORS[i % COLORS.length]};text-shadow:0 1px 0 rgba(0,0,0,.15)`;
    host.appendChild(bit);
    const anim = bit.animate(
      [
        { transform: "translate(0,0) scale(.2) rotate(0deg)", opacity: 1 },
        {
          transform: `translate(${(Math.cos(angle) * dist).toFixed(0)}px,${(Math.sin(angle) * dist).toFixed(0)}px) scale(1) rotate(${(Math.random() * 240 - 120).toFixed(0)}deg)`,
          opacity: 1,
          offset: 0.6,
        },
        {
          transform: `translate(${(Math.cos(angle) * dist * 1.15).toFixed(0)}px,${(Math.sin(angle) * dist * 1.15 + 24).toFixed(0)}px) scale(.6)`,
          opacity: 0,
        },
      ],
      { duration: 800 + Math.random() * 300, easing: "cubic-bezier(.15,.8,.3,1)" },
    );
    anim.onfinish = () => bit.remove();
    anim.oncancel = () => bit.remove();
  }
}
