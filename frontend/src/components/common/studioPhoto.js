// Only clear near-white pixels connected to the outside of a studio photo.
// Keep enclosed whites such as dial faces. Never write to the source image.
export function studioPhoto(image) {
  const canvas = document.createElement("canvas");
  const scale = Math.min(
    1,
    800 / Math.max(image.naturalWidth, image.naturalHeight),
  );
  const w = (canvas.width = Math.round(image.naturalWidth * scale));
  const h = (canvas.height = Math.round(image.naturalHeight * scale));
  if (Math.min(w, h) < 16) return "";
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, 0, 0, w, h);
  const pixels = ctx.getImageData(0, 0, w, h);
  const rgba = pixels.data;
  const queue = new Int32Array(w * h);
  const seen = new Uint8Array(w * h);
  let start = 0,
    end = 0;
  function visit(i) {
    if (seen[i]) return;
    seen[i] = 1;
    const j = i * 4;
    const min = Math.min(rgba[j], rgba[j + 1], rgba[j + 2]);
    if (min < 225 || Math.max(rgba[j], rgba[j + 1], rgba[j + 2]) - min > 18)
      return;
    queue[end++] = i;
    rgba[j + 3] = Math.min(rgba[j + 3], Math.max(0, 248 - min) * 11);
  }
  for (let x = 0; x < w; x++) {
    visit(x);
    visit((h - 1) * w + x);
  }
  for (let y = 1; y < h - 1; y++) {
    visit(y * w);
    visit(y * w + w - 1);
  }
  if (end < 0.72 * (2 * w + 2 * h - 4)) return "";
  while (start < end) {
    const i = queue[start++];
    if (i % w) visit(i - 1);
    if (i % w < w - 1) visit(i + 1);
    if (i >= w) visit(i - w);
    if (i < w * (h - 1)) visit(i + w);
  }
  if (end > 0.965 * w * h || end < 0.06 * w * h) return "";
  ctx.putImageData(pixels, 0, 0);
  return canvas.toDataURL("image/png");
}
