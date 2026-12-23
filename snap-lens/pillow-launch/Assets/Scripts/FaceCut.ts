// FaceCut.ts — takes the face as a still picture, cut to an oval, so it can fly after the camera loses it.
// Call it from an UpdateEvent. It stays inside the lens: nothing is saved or sent.
//   Texture.copyFrame, ProceduralTextureProvider.createFromTexture / createWithFormat / getPixels / setPixels (StudioLib.d.ts)

/** Clears everything outside the oval. rx, ry, cx, cy are parts of the picture (0..1), row 0 is the bottom one. */
export function ovalAlpha(px: Uint8Array, w: number, h: number, rx: number, ry: number, cx = 0.5, cy = 0.5) {
  const soft = 1.5 / (Math.min(w * rx, h * ry) || 1); // about one and a half pixels of soft edge
  for (let y = 0; y < h; y++) {
    const dy = ((y + 0.5) / h - cy) / ry, dy2 = dy * dy;
    for (let x = 0; x < w; x++) {
      const dx = ((x + 0.5) / w - cx) / rx, d2 = dx * dx + dy2;
      let a = 255;
      if (d2 >= 1) a = 0;
      else if (d2 > (1 - soft) * (1 - soft)) a = Math.round((255 * (1 - Math.sqrt(d2))) / soft);
      px[(y * w + x) * 4 + 3] = a;
    }
  }
}

/** null when the runtime refuses; the caller then uses the drawn head. */
export function cutFace(face: Texture, rx: number, ry: number, cx = 0.5, cy = 0.5): Texture {
  const ways: [string, () => Texture][] = [
    ["createFromTexture", () => ProceduralTextureProvider.createFromTexture(face)],
    ["copyFrame", () => ProceduralTextureProvider.createFromTexture(face.copyFrame())],
  ];
  for (const [name, copy] of ways) {
    try {
      const still = copy(), w = still.getWidth(), h = still.getHeight();
      if (!(w > 1 && h > 1)) throw new Error("size " + w + "x" + h);
      const px = new Uint8Array(w * h * 4);
      (still.control as ProceduralTextureProvider).getPixels(0, 0, w, h, px);
      ovalAlpha(px, w, h, rx, ry, cx, cy);
      const out = ProceduralTextureProvider.createWithFormat(w, h, TextureFormat.RGBA8Unorm); // surely has alpha
      (out.control as ProceduralTextureProvider).setPixels(0, 0, w, h, px);
      return out;
    } catch (e) {
      print("⚠️ FaceCut " + name + ": " + e);
    }
  }
  return null;
}
