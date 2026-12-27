import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import type { FaceSource, LandmarkXY } from "./face";

// Cegah log INFO dari WebAssembly TensorFlow Lite memicu Next.js Dev Error Overlay
if (typeof window !== "undefined") {
  const origError = console.error;
  console.error = (...args: unknown[]) => {
    const msg = args.map(String).join(" ");
    if (
      msg.includes("TensorFlow Lite XNNPACK delegate") ||
      msg.trim().startsWith("INFO:")
    ) {
      console.info(...args);
      return;
    }
    origError.apply(console, args);
  };
}

/** Berkas disajikan dari domain sendiri (disalin oleh scripts/setup-face.ts), tanpa CDN pihak ketiga. */
const WASM_DIR = "/mediapipe/wasm";
const MODEL_URL = "/models/face_landmarker.task";

type Mode = "IMAGE" | "VIDEO";
let loading: Promise<FaceLandmarker> | null = null;
let mode: Mode = "IMAGE";

/** Muat model sekali (lazy). Gagal → promise ditolak dan percobaan berikutnya mengulang dari awal. */
export function loadLandmarker(): Promise<FaceLandmarker> {
  loading ??= create().catch((e) => {
    loading = null;
    throw e;
  });
  return loading;
}

async function create(): Promise<FaceLandmarker> {
  const { FaceLandmarker, FilesetResolver } =
    await import("@mediapipe/tasks-vision");
  const fileset = await FilesetResolver.forVisionTasks(WASM_DIR);
  const make = (delegate: "GPU" | "CPU") =>
    FaceLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: MODEL_URL, delegate },
      runningMode: "IMAGE",
      numFaces: 1,
    });
  try {
    mode = "IMAGE";
    return await make("GPU");
  } catch {
    mode = "IMAGE";
    return await make("CPU");
  }
}

export async function setMode(lm: FaceLandmarker, m: Mode) {
  if (mode !== m) {
    await lm.setOptions({ runningMode: m });
    mode = m;
  }
}

// ---- Cache wajah per foto ----
const faceCache = new WeakMap<Blob, FaceSource | null>();
export const rememberFace = (blob: Blob, face: FaceSource) =>
  void faceCache.set(blob, face);
export const getCachedFace = (blob: Blob) => faceCache.get(blob) ?? null;

/** Deteksi wajah pada foto jadi (mode IMAGE). Hasilnya di-cache, termasuk "tidak ada wajah". */
export async function detectStill(blob: Blob): Promise<FaceSource | null> {
  const cached = faceCache.get(blob);
  if (cached !== undefined) return cached;
  const lm = await loadLandmarker();
  await setMode(lm, "IMAGE");
  const bmp = await createImageBitmap(blob);
  try {
    const first = lm.detect(bmp).faceLandmarks[0];
    const face: FaceSource | null = first ? { landmarks: first } : null;
    faceCache.set(blob, face);
    return face;
  } finally {
    bmp.close();
  }
}

export const facesFor = (blobs: Blob[]) => Promise.all(blobs.map(detectStill));

// ---- Wajah terakhir dari pratinjau langsung, dipakai saat memotret ----
interface Live {
  landmarks: LandmarkXY[];
  w: number;
  h: number;
  t: number;
}
let live: Live | null = null;
export const setLiveFace = (l: Live | null) => void (live = l);
/** Wajah dari pratinjau yang masih baru (≤ maxAgeMs), atau null. */
export const recentLiveFace = (maxAgeMs = 500): Live | null =>
  live && performance.now() - live.t <= maxAgeMs ? live : null;
