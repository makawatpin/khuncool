import { describe, expect, it } from "vitest";
import nextConfig from "@/next.config";

async function policyFor(source: string): Promise<string | undefined> {
  const rules = (await nextConfig.headers?.()) ?? [];
  // Next applies every matching rule in order; a later rule's key wins.
  return rules
    .filter((r) => r.source === source)
    .flatMap((r) => r.headers)
    .filter((h) => h.key === "Permissions-Policy")
    .at(-1)?.value;
}

describe("Permissions-Policy", () => {
  it("keeps the camera off site-wide", async () => {
    expect(await policyFor("/:path*")).toContain("camera=()");
  });
  it("allows the camera for this origin on the AR games only", async () => {
    const ar = await policyFor("/media/ar/:path*");
    expect(ar).toContain("camera=(self)");
    expect(ar).not.toContain("camera=()");
    expect(ar).toContain("microphone=(self)");
    expect(ar).toContain("geolocation=()");
  });
  it("allows the camera on the teacher app's AR games, not the rest of /app", async () => {
    expect(await policyFor("/app/lean-quiz")).toContain("camera=(self)");
    expect(await policyFor("/app/bubble-pop")).toContain("camera=(self)");
    expect(await policyFor("/app/:path*")).toBeUndefined();
  });
  it("AR rule comes after the site-wide rule so it wins", async () => {
    const rules = (await nextConfig.headers?.()) ?? [];
    expect(rules.findIndex((r) => r.source === "/media/ar/:path*")).toBeGreaterThan(
      rules.findIndex((r) => r.source === "/:path*"),
    );
  });
});

describe("Content-Security-Policy", () => {
  it("lets live rooms open their Realtime socket", async () => {
    const rules = (await nextConfig.headers?.()) ?? [];
    const csp = rules.flatMap((r) => r.headers).find((x) => x.key.startsWith("Content-Security-Policy"))?.value;
    expect(csp?.split("; ").find((d) => d.startsWith("connect-src"))).toContain("wss://*.supabase.co");
  });
});
