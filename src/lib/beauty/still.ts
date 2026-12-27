import { GpuEffects } from "./renderer";

let still: GpuEffects | null | undefined;
let live: GpuEffects | null | undefined;

/** Renderer bersama untuk foto jadi (gambar mini dan hasil akhir). null bila WebGL2 tidak tersedia. */
export function stillEffects(): GpuEffects | null {
  if (still === undefined || (still && still.isLost))
    still = GpuEffects.create({ preserveDrawingBuffer: true });
  return still;
}

/** Renderer bersama untuk pratinjau kamera. Dipisah agar tidak berebut konteks dengan foto jadi. */
export function liveEffects(): GpuEffects | null {
  if (live === undefined || (live && live.isLost)) live = GpuEffects.create();
  return live;
}
