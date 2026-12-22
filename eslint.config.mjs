import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "reference/**",
    ".codex/**",
    "public/games/**/vendor/**",
    // MediaPipe wasm loaders, copied from node_modules on install.
    "public/mediapipe/wasm/**",
    // Promo video project: its own package.json and toolchain (Remotion).
    "promo/**",
  ]),
]);

export default eslintConfig;
