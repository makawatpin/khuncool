// Copies MediaPipe's vision wasm from node_modules into public/mediapipe/wasm
// so AR games load it from this site instead of Google's CDN.
//
// Runs on `npm install` (postinstall). The copied files are git-ignored: they
// are 14 MB and always match the installed @mediapipe/tasks-vision version.
// The pose model (public/mediapipe/pose_landmarker_lite.task) is not on npm,
// so it is committed instead.
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const from = path.join(root, "node_modules", "@mediapipe", "tasks-vision", "wasm");
const to = path.join(root, "public", "mediapipe", "wasm");
const FILES = ["vision_wasm_internal.js", "vision_wasm_internal.wasm"];

if (!existsSync(from)) {
  console.warn("copy-mediapipe: @mediapipe/tasks-vision not installed, skipping");
  process.exit(0);
}
mkdirSync(to, { recursive: true });
for (const file of FILES) copyFileSync(path.join(from, file), path.join(to, file));
console.log(`copy-mediapipe: ${FILES.length} files → public/mediapipe/wasm`);
