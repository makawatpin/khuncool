import { describe, expect, it } from "vitest";
import { cellText, monthSavings } from "@/lib/savingsMonth";
import type { Txn } from "@/lib/savings";

const t = (id: string, name: string, amt: number, type: Txn["type"], y: number, m: number, d: number): Txn => ({
  id,
  name,
  amt,
  type,
  ts: new Date(y, m - 1, d, 10).getTime(),
});

describe("monthSavings", () => {
  const txns: Txn[] = [
    t("1", "A", 100, "deposit", 2026, 11, 30),
    t("2", "A", 20, "deposit", 2026, 12, 2),
    t("3", "A", 5, "withdraw", 2026, 12, 2),
    t("4", "A", 10, "withdraw", 2026, 12, 9),
    t("5", "B", 50, "adjust", 2026, 12, 1),
    t("6", "A", 99, "deposit", 2027, 1, 1),
  ];
  const r = monthSavings(["A", "B", "C"], txns, "2026-12");

  it("carries the earlier balance and nets each day", () => {
    expect(r.rows[0].opening).toBe(100);
    expect(r.rows[0].daily[2]).toBe(15);
    expect(r.rows[0].daily[9]).toBe(-10);
  });
  it("keeps opening + deposit - withdraw = closing and ignores later months", () => {
    expect(r.rows[0]).toMatchObject({ deposit: 20, withdraw: 15, closing: 105 });
    expect(r.rows[1]).toMatchObject({ opening: 0, deposit: 50, closing: 50 });
    expect(r.rows[2].closing).toBe(0);
    expect(r.total.closing).toBe(155);
  });
  it("formats cells", () => {
    expect(cellText(undefined)).toBe("");
    expect(cellText(-10)).toBe("-10");
    expect(cellText(1500)).toBe("1,500");
  });
});
