import { describe, expect, it } from "vitest";
import { countBy, toAdminUserRows, toCsv, UNANSWERED, type RawAuthUser } from "./userInsights";

const users: RawAuthUser[] = [
  {
    id: "a",
    email: "a@x.com",
    created_at: "2026-12-01T03:00:00Z",
    app_metadata: { provider: "google" },
    user_metadata: {
      name: "Google Name",
      school: " โรงเรียน ก ",
      province: "ขอนแก่น",
      level: "ป.1-3",
      source: "TikTok",
      consent_at: "2026-12-01T03:01:00Z",
    },
  },
  {
    id: "b",
    email: "b@x.com",
    created_at: "2026-12-05T03:00:00Z",
    user_metadata: { full_name: "ครูบี", school: "" },
  },
];

describe("toAdminUserRows", () => {
  const rows = toAdminUserRows(users, [
    { tool: "random-name", user_id: "a", created_at: "2026-12-02T00:00:00Z" },
    { tool: "random-name", user_id: "a", created_at: "2026-12-04T00:00:00Z" },
    { tool: "timer", user_id: "a", created_at: "2026-12-03T00:00:00Z" },
    { tool: "support-strip", user_id: "a", created_at: "2026-12-06T00:00:00Z" },
    { tool: "timer", user_id: null, created_at: "2026-12-03T00:00:00Z" },
  ]);

  it("sorts newest sign-up first", () => {
    expect(rows.map((r) => r.id)).toEqual(["b", "a"]);
  });

  it("reads profile answers, falling back to the Google name", () => {
    const a = rows[1];
    expect(a.fullName).toBe("Google Name");
    expect(a.school).toBe("โรงเรียน ก");
    expect(a.provider).toBe("google");
    expect(a.consentAt).toBe("2026-12-01T03:01:00Z");
  });

  it("counts site-tool use per user and ignores support events", () => {
    const a = rows[1];
    expect(a.events).toBe(3);
    expect(a.lastEventAt).toBe("2026-12-04T00:00:00Z");
    expect(a.topTools).toEqual([
      { tool: "random-name", count: 2 },
      { tool: "timer", count: 1 },
    ]);
  });

  it("defaults a user with no metadata or activity", () => {
    const b = rows[0];
    expect(b.provider).toBe("email");
    expect(b.consentAt).toBeNull();
    expect(b.events).toBe(0);
    expect(b.topTools).toEqual([]);
  });
});

describe("countBy", () => {
  const rows = toAdminUserRows(users, []);

  it("puts unanswered last", () => {
    expect(countBy(rows, (r) => r.source)).toEqual([
      { label: "TikTok", count: 1, key: "TikTok" },
      { label: UNANSWERED, count: 1, key: UNANSWERED },
    ]);
  });

  it("folds the tail past the limit", () => {
    const many = ["x", "y", "y", "z"].map((s, i) => ({ ...rows[0], id: String(i), province: s }));
    expect(countBy(many, (r) => r.province, 1)).toEqual([
      { label: "y", count: 2, key: "y" },
      { label: "อื่น ๆ (2)", count: 2, key: "" },
    ]);
  });
});

describe("toCsv", () => {
  it("quotes cells and defuses formulas", () => {
    const rows = toAdminUserRows(
      [{ ...users[1], user_metadata: { full_name: '=HYPERLINK("x")' } }],
      [],
    );
    const csv = toCsv(rows);
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
  });
});
