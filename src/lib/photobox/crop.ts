export function cropRect(vw: number, vh: number, aspect: number) {
  let sw = vw;
  let sh = vw / aspect;
  if (sh > vh) {
    sh = vh;
    sw = vh * aspect;
  }
  return { sx: (vw - sw) / 2, sy: (vh - sh) / 2, sw, sh };
}
