import { expect, it } from "vitest";
import { isAppPath, isLivePath } from "./SiteOnly";

it.each([["/live", true], ["/live/", true], ["/live/123456", true], ["/lively", false], ["/", false], ["/app/live", false], [null, false]])(
  "live path %s → %s", (path, expected) => expect(isLivePath(path)).toBe(expected),
);
it.each([["/app", true], ["/app/game-maker", true], ["/apps", false], ["/live", false]])(
  "app path %s → %s", (path, expected) => expect(isAppPath(path)).toBe(expected),
);
