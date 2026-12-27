// EyeTest.ts — a test, not the lens: writes on the screen how the closed eyes and the brows are read, and tries the still photo and the lowered lids.
//
// Inspector:
//   Ui        : a Screen Image. Used as a template, then hidden.
//   Head      : a Head Binding under the Camera Object.
//   Face Mesh : a Face Mesh of the Asset Browser.
//   Camera Tex: the Device Camera Texture.
//   Lids      : for Preview only, tries the upper lids at several strengths, two seconds each.

import { BROW, EYES, Face } from "./Rules";

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
// Which points go down, and how much: the unit is about 3/4 of the face's width. The other points are held where they are (a point with weight 0 follows its neighbours).
// First the upper lids of the 93 face landmarks, then eight points at a time to see where each one is.
const UPPER = [37, 38, 43, 44];
const LIDS: [number, number[]][] = [[0, UPPER], [0.03, UPPER], [0.06, UPPER], [0.1, UPPER], [0.15, UPPER]];
for (let i = 0; i < 115; i += 8) LIDS.push([0.12, [0, 1, 2, 3, 4, 5, 6, 7].map((k) => i + k)]);

@component
export class EyeTest extends BaseScriptComponent {
  @input
  @hint("Screen Image (أي صورة، السكربت يخفيها)")
  ui: SceneObject;

  @input
  @hint("Head Binding (تحت Camera Object)")
  head: SceneObject;

  @input
  @hint("Face Mesh من Asset Browser")
  faceMesh: RenderMesh;

  @input
  @hint("Device Camera Texture")
  cameraTex: Texture;

  @input
  @hint("في Preview بس: يجرب تنزيل الجفون بعدة قوى")
  lids: boolean = false;

  private template: Image;
  private label: Text;
  private photos: Image[] = [];
  private stretch: FaceStretchVisual;
  private face = new Face();
  private seen = false;
  private raw = [0, 0, 0]; // left eye, right eye, brows
  private range = [9, -9, 9, -9];
  private open = 0; // how open the eyes are by the landmarks
  private shutFor = 0;
  private times: string[] = []; // how long the eyes were closed, the last ones
  private raises = 0;
  private up = false;
  private photo = "-";
  private lid = "-";
  private fps = 30;
  private last = -1;

  onAwake() {
    this.template = this.ui.getComponent("Component.Image") as Image;
    this.label = this.make("Numbers", [-0.95, 0.95, 0.54, 0.94]).createComponent("Component.Text") as Text;
    this.label.size = 24;
    for (const [n, x] of [["Copy", -0.9], ["Crop", 0.35]] as [string, number][]) {
      const img = this.make(n, [x, x + 0.55, -0.5, -0.05]).createComponent("Component.Image") as Image;
      img.mainMaterial = this.template.mainMaterial.clone();
      img.enabled = false;
      this.photos.push(img);
    }
    this.template.enabled = false;
    this.createEvent("FaceFoundEvent").bind(() => { this.seen = true; this.face = new Face(); });
    this.createEvent("FaceLostEvent").bind(() => (this.seen = false));
    this.createEvent("UpdateEvent").bind(() => this.update());
    (this.faceMesh.control as FaceRenderObjectProvider).onExpressionWeightsUpdate.add((w: NamedValues) => {
      const v = (n: string) => w.values[w.names.indexOf(n)];
      this.raw = [v("EyeBlinkLeft"), v("EyeBlinkRight"), (v("BrowsUpLeft") + v("BrowsUpRight")) / 2];
    });
    (this.head.getComponent("Component.Head") as Head).onLandmarksUpdate.add((p: vec2[]) => {
      if (p.length < 48) return;
      const d = (a: number, b: number) => p[a].distance(p[b]);
      this.open = mean([36, 42].map((i) => (d(i + 1, i + 5) + d(i + 2, i + 4)) / 2 / d(i, i + 3)));
    });
    if (this.lids) this.buildLids();
  }

  private make(name: string, [l, r, b, t]: number[]): SceneObject {
    const o = global.scene.createSceneObject(name);
    o.setParent(this.ui.getParent());
    o.layer = this.ui.layer;
    const st = o.createComponent("Component.ScreenTransform") as ScreenTransform;
    st.anchors = Rect.create(l, r, b, t);
    st.offsets = Rect.create(0, 0, 0, 0);
    return o;
  }

  private buildLids() {
    try {
      const o = global.scene.createSceneObject("Lids");
      o.setParent(this.head.getParent());
      o.layer = this.head.layer;
      this.stretch = o.createComponent("Component.FaceStretchVisual") as FaceStretchVisual;
      this.stretch.addFeature("lids");
      const p = this.stretch.getFeaturePoints("lids");
      print("LIDS points " + p.length + ": " + p.map((q) => q.index).join(" "));
    } catch (e) {
      print("❌ LIDS build: " + e);
      this.stretch = null;
    }
  }

  private moveLids(now: number) {
    const [down, which] = LIDS[Math.floor(now / 2) % LIDS.length], name = down + "  [" + which.join(" ") + "]";
    if (this.lid === name) return;
    this.lid = name;
    try {
      const p = this.stretch.getFeaturePoints("lids");
      for (const q of p) {
        q.weight = 1;
        q.delta = new vec3(0, which.indexOf(q.index) >= 0 ? -down : 0, 0);
      }
      this.stretch.updateFeaturePoints("lids", p);
      this.stretch.setFeatureWeight("lids", 1);
    } catch (e) {
      print("❌ LIDS " + down + ": " + e);
    }
  }

  /** Left: the camera copied as it is. Right: the middle of it, cut out by its pixels. */
  private shoot() {
    const start = Date.now();
    try {
      const copy = this.cameraTex.copyFrame(), W = copy.getWidth(), H = copy.getHeight();
      this.show(0, copy);
      const middle = Date.now(), all = ProceduralTextureProvider.createFromTexture(copy);
      const x = Math.round(W * 0.2), y = Math.round(H * 0.3), w = Math.round(W * 0.6), h = Math.round(H * 0.4), px = new Uint8Array(w * h * 4);
      (all.control as ProceduralTextureProvider).getPixels(x, y, w, h, px);
      const out = ProceduralTextureProvider.createWithFormat(w, h, TextureFormat.RGBA8Unorm);
      (out.control as ProceduralTextureProvider).setPixels(0, 0, w, h, px);
      this.show(1, out);
      this.photo = W + "x" + H + "  " + (middle - start) + " + " + (Date.now() - middle) + " ms";
    } catch (e) {
      this.photo = "ERROR";
      print("❌ PHOTO: " + e);
    }
  }

  private show(i: number, tex: Texture) {
    this.photos[i].mainPass.baseTex = tex;
    this.photos[i].enabled = true;
  }

  private update() {
    const now = getTime(), dt = this.last < 0 ? 0 : Math.min(0.1, now - this.last), f = this.face, R = this.range, n = (v: number) => v.toFixed(2);
    this.last = now;
    if (dt) this.fps += (1 / dt - this.fps) * 0.05;
    if (this.stretch) this.moveLids(now);
    if (this.seen && isFinite(this.raw[0] + this.raw[1] + this.raw[2])) {
      const [l, r, b] = this.raw, eyes = Math.min(l, r);
      f.step(l, r, b, dt);
      this.range = [Math.min(R[0], eyes), Math.max(R[1], eyes), Math.min(R[2], b), Math.max(R[3], b)];
      if (f.closed) {
        if (this.shutFor <= EYES.asleep && this.shutFor + dt > EYES.asleep) this.shoot();
        this.shutFor += dt;
      } else if (this.shutFor > 0) {
        this.times = [n(this.shutFor)].concat(this.times).slice(0, 6);
        this.shutFor = 0;
      }
      if (f.brow > BROW.on && !this.up) { this.up = true; this.raises++; }
      if (f.brow < BROW.off) this.up = false;
    }
    this.label.text = "EYES " + n(this.raw[0]) + " " + n(this.raw[1]) + " (" + n(this.range[0]) + " - " + n(this.range[1]) + ")  POINTS " + n(this.open)
      + "\nSHUT " + n(f.shut) + (f.closed ? "  CLOSED " + n(this.shutFor) : "") + (this.shutFor > EYES.asleep ? "  ASLEEP" : "")
      + "\nTIMES " + this.times.join("  ")
      + "\nBROWS " + n(this.raw[2]) + " (" + n(this.range[2]) + " - " + n(this.range[3]) + ")  RAISES " + this.raises
      + "\nPHOTO " + this.photo + (this.lids ? "\nLIDS " + this.lid : "") + "\nFPS " + Math.round(this.fps);
  }
}
