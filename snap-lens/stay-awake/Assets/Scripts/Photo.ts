// Photo.ts — cuts a part out of a still picture. It stays inside the lens: nothing is saved or sent.
// The same calls as Pillow Launch, tried on a phone: createFromTexture / createWithFormat / getPixels / setPixels.

/** left, top, width, height: the part to keep, 0..1 from the top left. null when the runtime refuses. */
export function cut(still: Texture, [left, top, width, height]: number[]): Texture {
  try {
    const all = ProceduralTextureProvider.createFromTexture(still), W = all.getWidth(), H = all.getHeight();
    if (!(W > 1 && H > 1)) throw new Error("size " + W + "x" + H);
    const x = Math.max(0, Math.round(W * left)), w = Math.min(W - x, Math.round(W * width));
    const h = Math.min(H, Math.round(H * height)), y = Math.max(0, H - Math.round(H * top) - h); // row 0 is the bottom one
    const px = new Uint8Array(w * h * 4);
    (all.control as ProceduralTextureProvider).getPixels(x, y, w, h, px);
    for (let i = 3; i < px.length; i += 4) px[i] = 255;
    const out = ProceduralTextureProvider.createWithFormat(w, h, TextureFormat.RGBA8Unorm);
    (out.control as ProceduralTextureProvider).setPixels(0, 0, w, h, px);
    return out;
  } catch (e) {
    print("⚠️ StayAwake photo: " + e);
    return null;
  }
}
