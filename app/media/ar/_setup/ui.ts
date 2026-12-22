/** Class strings shared by the AR games' setup screens. */
export const card = "rounded-2xl border border-border bg-white p-4 md:p-5";
export const label = "mb-2 block text-[13px] font-bold text-ink-secondary";
export const pill = (on: boolean) =>
  `rounded-pill border px-3.5 py-2 text-[14px] font-semibold ${on ? "border-primary bg-primary text-white" : "border-border bg-white text-ink"}`;
