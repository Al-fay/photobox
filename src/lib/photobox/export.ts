export function fileName(slug: string, d = new Date()) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `photobox-${slug}-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}.png`;
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function canShareFile(file: File) {
  return (
    typeof navigator !== "undefined" &&
    !!navigator.canShare?.({ files: [file] })
  );
}
