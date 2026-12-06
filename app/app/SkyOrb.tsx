/*
 * The sun or moon in the Today hero, drawn in CSS so it costs no image
 * request. A lit sphere (radial gradient + inset shadow) floats with a slight
 * 3D tilt; the sun has slowly turning rays and a glass cloud drifting past,
 * the moon has craters rolling across its face and stars twinkling around it.
 * Styles live in globals.css under "Sky orb".
 */

export type SkyPhase = "morning" | "afternoon" | "evening";

export function skyPhase(hour: number): SkyPhase {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  return "evening";
}

// Staggered across the 5 s twinkle so no two stars flash together.
const STARS = [
  { top: "6%", left: "8%", size: 4, delay: "0s" },
  { top: "20%", left: "88%", size: 3, delay: "1.7s" },
  { top: "72%", left: "2%", size: 3, delay: "3.4s" },
  { top: "86%", left: "80%", size: 5, delay: "0.9s" },
  { top: "-4%", left: "62%", size: 3, delay: "4.2s" },
  { top: "48%", left: "100%", size: 4, delay: "2.5s" },
];

export default function SkyOrb({ phase }: { phase: SkyPhase }) {
  const moon = phase === "evening";
  return (
    <div aria-hidden="true" className={`sky-orb sky-orb--${phase}`}>
      {moon ? (
        STARS.map((s, i) => (
          <span
            key={i}
            className="sky-star"
            style={{ top: s.top, left: s.left, width: s.size, height: s.size, animationDelay: s.delay }}
          />
        ))
      ) : (
        <span className="sky-rays" />
      )}
      <span className="sky-glow" />
      <span className="sky-tilt">
        <span className={moon ? "sky-ball sky-moon" : "sky-ball sky-sun"}>
          {moon && <span className="sky-craters" />}
          <span className="sky-shine" />
        </span>
      </span>
      {!moon && <span className="sky-cloud" />}
    </div>
  );
}
