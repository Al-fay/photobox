import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

// Menyiapkan berkas untuk efek percantik wajah (MediaPipe) agar disajikan dari domain sendiri:
//  1) runtime WASM disalin dari node_modules ke public/mediapipe/wasm
//  2) model face_landmarker.task diunduh ke public/models dan diperiksa SHA-256-nya
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const MODEL_SHA256 =
  "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff";
const root = process.cwd();

function copyWasm() {
  const from = join(root, "node_modules", "@mediapipe", "tasks-vision", "wasm");
  const to = join(root, "public", "mediapipe", "wasm");
  mkdirSync(to, { recursive: true });
  for (const f of ["vision_wasm_internal.js", "vision_wasm_internal.wasm"]) {
    const src = join(from, f);
    const dst = join(to, f);
    if (!existsSync(src))
      throw new Error(
        `Berkas ${f} tidak ada di node_modules. Jalankan pnpm install.`,
      );
    if (!existsSync(dst) || statSync(dst).size !== statSync(src).size)
      copyFileSync(src, dst);
  }
}

const sha256 = (b: Buffer) => createHash("sha256").update(b).digest("hex");

async function ensureModel() {
  const dir = join(root, "public", "models");
  const file = join(dir, "face_landmarker.task");
  if (existsSync(file) && sha256(readFileSync(file)) === MODEL_SHA256) return;
  console.log("Mengunduh model wajah (±3,7 MB)…");
  const res = await fetch(MODEL_URL);
  if (!res.ok)
    throw new Error(
      `Unduhan model gagal (HTTP ${res.status}). Unduh manual dari ${MODEL_URL} ke public/models/face_landmarker.task`,
    );
  const buf = Buffer.from(await res.arrayBuffer());
  if (sha256(buf) !== MODEL_SHA256)
    throw new Error(
      "SHA-256 model tidak cocok dengan yang diharapkan. Berkas ditolak.",
    );
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, buf);
}

async function main() {
  copyWasm();
  await ensureModel();
}

main().catch((e) => {
  console.error("setup-face gagal:", e instanceof Error ? e.message : e);
  process.exit(1);
});
