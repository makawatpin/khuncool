import { describe, expect, it } from "vitest";
import { ALL_APP_PAGES } from "@/app/app/nav";
import { APP_ROUTES, PUBLIC_ROUTES, isAppRoutes } from "./routes";

describe("game maker routes", () => {
  it("keeps every in-app link inside /app, on a page the app nav knows", () => {
    const appHrefs = new Set(ALL_APP_PAGES.map((p) => p.href));
    for (const path of Object.values(APP_ROUTES)) {
      expect(path.startsWith("/app/")).toBe(true);
      expect(appHrefs.has(path)).toBe(true);
    }
  });

  it("knows the app's routes after the server page has copied them to the client", () => {
    expect(isAppRoutes(structuredClone(APP_ROUTES))).toBe(true);
    expect(isAppRoutes(structuredClone(PUBLIC_ROUTES))).toBe(false);
  });

  it("keeps the public page on public tools", () => {
    for (const path of Object.values(PUBLIC_ROUTES)) expect(path.startsWith("/app")).toBe(false);
  });
});
