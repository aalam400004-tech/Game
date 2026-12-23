// FaceProbe.ts — a throw-away test, not part of the lens. Tap: takes a still, cuts it to an oval and turns it.
// Every tap also changes textureScale (1, 0.7, 1.4), to see how much of the head the crop shows.
import { cutFace } from "./FaceCut";

@component
export class FaceProbe extends BaseScriptComponent {
  @input ui: SceneObject;
  @input face: Texture;
  private live: SceneObject;
  private still: SceneObject;
  private taken = false;
  private want = false;
  private n = 0;

  onAwake() {
    this.live = this.image("Live", -0.45);
    this.still = this.image("Still", 0.45);
    (this.live.getComponent("Component.Image") as Image).mainPass.baseTex = this.face;
    this.still.enabled = false;
    (this.ui.getComponent("Component.Image") as Image).enabled = false;
    this.createEvent("TapEvent").bind(() => (this.want = true));
    this.createEvent("FaceFoundEvent").bind(() => print("PROBE face found"));
    this.createEvent("FaceLostEvent").bind(() => print("PROBE face lost"));
    this.createEvent("UpdateEvent").bind(() => this.update());
  }

  private image(name: string, x: number): SceneObject {
    const o = global.scene.createSceneObject(name);
    o.setParent(this.ui.getParent());
    o.layer = this.ui.layer;
    const st = o.createComponent("Component.ScreenTransform") as ScreenTransform;
    st.anchors = Rect.create(x - 0.42, x + 0.42, -0.24, 0.24);
    st.offsets = Rect.create(0, 0, 0, 0);
    const img = o.createComponent("Component.Image") as Image;
    img.mainMaterial = (this.ui.getComponent("Component.Image") as Image).mainMaterial.clone();
    return o;
  }

  private update() {
    if (this.taken) (this.still.getComponent("Component.ScreenTransform") as ScreenTransform).rotation = quat.angleAxis(getTime(), new vec3(0, 0, 1));
    if (!this.want) return;
    this.want = false;
    const crop = this.face.control as FaceCropTextureProvider;
    const from = Date.now(), cut = cutFace(this.face, 0.4, 0.5);
    print("PROBE scale=" + crop.textureScale + " live=" + this.face.getWidth() + "x" + this.face.getHeight() + " cut=" + (cut ? cut.getWidth() + "x" + cut.getHeight() : "FAILED") + " ms=" + (Date.now() - from));
    if (cut) {
      (this.still.getComponent("Component.Image") as Image).mainPass.baseTex = cut;
      this.still.enabled = this.taken = true;
    }
    const s = [0.7, 1.4, 1][this.n++ % 3];
    crop.textureScale = new vec2(s, s); // the live picture shows it from the next frame on
  }
}
