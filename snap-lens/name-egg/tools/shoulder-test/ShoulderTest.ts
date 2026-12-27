// ShoulderTest.ts — a small trial before the lens: does Snap's Shoulder tracking work with the front camera, and is it better than a place beside the face?
// Red: Left Shoulder. Blue: Right Shoulder. Green: beside the face (what the lens does without tracking). The Head slot is a Head Binding.
import { besideFace } from "./Rules";

@component
export class ShoulderTest extends BaseScriptComponent {
  @input
  @hint("Screen Image (أي صورة، السكربت يخفيها)")
  ui: SceneObject;

  @input
  @hint("Screen Text")
  label: Text;

  @input
  @hint("Head Binding")
  head: SceneObject;

  @input
  @hint("Shoulder بنقطة Left Shoulder")
  left: SceneObject;

  @input
  @hint("Shoulder بنقطة Right Shoulder")
  right: SceneObject;

  private marks: vec2[] = [];
  private marksAt = -9;

  onAwake() {
    const template = this.ui.getComponent("Component.Image") as Image;
    const dot = (name: string, r: number, g: number, b: number) => {
      const o = global.scene.createSceneObject(name);
      o.setParent(this.ui.getParent());
      o.layer = this.ui.layer;
      const st = o.createComponent("Component.ScreenTransform") as ScreenTransform, img = o.createComponent("Component.Image") as Image;
      st.offsets = Rect.create(0, 0, 0, 0);
      img.mainMaterial = template.mainMaterial.clone();
      img.mainPass.baseColor = new vec4(r, g, b, 0.8);
      return (p: { x: number; y: number }, half: number) => { // screen fractions from the top left
        o.enabled = !!p;
        if (p) st.anchors = Rect.create(p.x * 2 - 1 - half, p.x * 2 - 1 + half, 1 - p.y * 2 - half * 0.56, 1 - p.y * 2 + half * 0.56);
      };
    };
    const red = dot("Red", 1, 0.1, 0.1), blue = dot("Blue", 0.1, 0.3, 1), green = dot("Green", 0.1, 1, 0.2);
    template.enabled = false;
    (this.head.getComponent("Component.Head") as Head).onLandmarksUpdate.add((p: vec2[]) => { this.marks = p; this.marksAt = getTime(); });
    const middle = (which: number[]) => { const p = which.map((i) => this.marks[i]); return new vec2(p.reduce((s, q) => s + q.x, 0) / p.length, p.reduce((s, q) => s + q.y, 0) / p.length); };
    const stats = [{ seen: 0, lost: 0, was: false }, { seen: 0, lost: 0, was: false }];
    let frames = 0, fps = 30, last = 0;
    this.createEvent("UpdateEvent").bind(() => {
      const now = getTime();
      if (now > last) fps += (1 / (now - last) - fps) * 0.05;
      last = now;
      frames++;
      const lines = [this.left, this.right].map((o, i) => {
        const t = this.find(o), on = !!t && t.isTracking(), S = stats[i];
        if (on) S.seen++; else if (S.was) S.lost++;
        S.was = on;
        const st = on ? (t.getSceneObject().getComponent("Component.ScreenTransform") as ScreenTransform) : null, p = st ? st.localPointToScreenPoint(new vec2(0, 0)) : null;
        (i ? blue : red)(p, 0.07);
        return (i ? "RIGHT " : "LEFT ") + (t ? (p ? p.x.toFixed(2) + "," + p.y.toFixed(2) : "-") : "NO COMPONENT") + "  seen " + Math.round((100 * S.seen) / frames) + "%  lost " + S.lost;
      });
      let face = "FACE -", at: { x: number; y: number } = null;
      if (now - this.marksAt < 0.3 && this.marks.length > 67) {
        const e = middle([36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47]), m = middle([48, 54, 51, 57]), em = Math.hypot((m.x - e.x) * 1080, (m.y - e.y) * 1920);
        if (isFinite(em) && em > 15) {
          const b = besideFace(e.x * 1080, e.y * 1920, em);
          at = { x: b.x / 1080, y: b.y / 1920 };
          face = "FACE " + e.x.toFixed(2) + "," + e.y.toFixed(2) + "  em " + Math.round(em);
        }
      }
      green(at, 0.05);
      this.label.text = [...lines, face, "FPS " + Math.round(fps)].join("\n");
    });
  }

  /** The tracking component on the object, or on one inside it. */
  private find(o: SceneObject): ObjectTracking {
    if (!o) return null;
    const t = o.getComponent("Component.ObjectTracking") as ObjectTracking;
    if (t) return t;
    for (let i = 0; i < o.getChildrenCount(); i++) { const c = this.find(o.getChild(i)); if (c) return c; }
    return null;
  }
}
