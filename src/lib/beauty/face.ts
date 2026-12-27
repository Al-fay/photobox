import { cropRect } from "@/lib/photobox/crop";
import { BROWS, EYE_L, EYE_R, LIPS_A, LIPS_B, OVAL } from "./topology";

export type Pt = [number, number];
export interface LandmarkXY {
  x: number;
  y: number;
}

export interface FaceSource {
  landmarks: LandmarkXY[];
  frame?: { w: number; h: number; aspect: number; mirrored: boolean };
}

export interface FaceGeometry {
  oval: Pt[];
  /** daerah yang tidak dihaluskan: mata, bibir, alis */
  holes: Pt[][];
  /** poligon bibir luar & dalam untuk lip tint */
  lipsOuter: Pt[];
  lipsInner: Pt[];
  eyeL: Pt;
  eyeR: Pt;
  eyeRad: number;
  /** posisi & radius blush on pipi */
  cheekL: Pt;
  cheekR: Pt;
  cheekRad: number;
  jawL: Pt;
  jawR: Pt;
  jawRad: number;
  centerX: number;
  faceW: number;
}

const MIN_POINTS = 468;

export function makeMapper(face: FaceSource) {
  const fr = face.frame;
  let ox = 0,
    oy = 0,
    sx = 1,
    sy = 1;
  if (fr) {
    const r = cropRect(fr.w, fr.h, fr.aspect);
    ox = r.sx / fr.w;
    oy = r.sy / fr.h;
    sx = r.sw / fr.w;
    sy = r.sh / fr.h;
  }
  return (p: LandmarkXY): Pt => {
    const u = (p.x - ox) / sx;
    return [fr?.mirrored ? 1 - u : u, (p.y - oy) / sy];
  };
}

export function cropOf(w: number, h: number, aspect: number) {
  const r = cropRect(w, h, aspect);
  return { x: r.sx / w, y: r.sy / h, w: r.sw / w, h: r.sh / h };
}

export function faceGeometry(
  face: FaceSource,
  outAspect: number,
): FaceGeometry | null {
  const lm = face.landmarks;
  if (lm.length < MIN_POINTS) return null;
  const map = makeMapper(face);
  const P = (i: number) => map(lm[i]);
  const hd = (a: Pt, b: Pt) =>
    Math.hypot((a[0] - b[0]) * outAspect, a[1] - b[1]);
  const mid = (...pts: Pt[]): Pt => [
    pts.reduce((s, p) => s + p[0], 0) / pts.length,
    pts.reduce((s, p) => s + p[1], 0) / pts.length,
  ];

  const oval = OVAL.map(P);
  const xs = oval.map((p) => p[0]);
  const faceW = (Math.max(...xs) - Math.min(...xs)) * outAspect;
  if (!(faceW > 0.02)) return null;

  const eyeR = mid(P(33), P(133), P(159), P(145));
  const eyeL = mid(P(362), P(263), P(386), P(374));
  const eyeW = Math.max(hd(P(33), P(133)), hd(P(362), P(263)));

  // Area tulang pipi (landmark MediaPipe 468)
  const cR = mid(P(116), P(123), P(50), P(205));
  const cL = mid(P(345), P(352), P(280), P(425));
  const [cheekL, cheekR] = cL[0] <= cR[0] ? [cL, cR] : [cR, cL];

  const [a, b] = [P(58), P(288)];
  const [jawL, jawR] = a[0] <= b[0] ? [a, b] : [b, a];
  return {
    oval,
    holes: [EYE_L, EYE_R, LIPS_A, LIPS_B, ...BROWS].map((ch) => ch.map(P)),
    lipsOuter: LIPS_A.map(P),
    lipsInner: LIPS_B.map(P),
    eyeL: eyeL[0] <= eyeR[0] ? eyeL : eyeR,
    eyeR: eyeL[0] <= eyeR[0] ? eyeR : eyeL,
    eyeRad: eyeW * 1.3,
    cheekL,
    cheekR,
    cheekRad: faceW * 0.23,
    jawL,
    jawR,
    jawRad: faceW * 0.35,
    centerX: mid(P(10), P(152), P(1))[0],
    faceW,
  };
}
