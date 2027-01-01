// DriftKSA.ts — a drift game in the streets of Riyadh, over the whole screen. Choose a car, its paint and the time of the day, and drift for 90 seconds.
//
// Inspector (2 slots):
//   Ui   : a Screen Image (Lens Studio makes the Orthographic Camera for it). Used as a template, then hidden.
//   Font : Assets/Fonts/QamoosTajawal-ExtraBold
// Everything else is made here: the camera of the city, the streets, the cars, the buttons. Keep the folder names: Scripts, Textures, Audio.
// Driving and points: Drive.ts. The city: World.ts, Roads.ts. The cars and towers: Models.ts. Another paint: Paint.ts. Words: Words.ts. Places: Layout.ts.

import { Car, CAR as FEEL, DEG, Hands, hit, Round, Said, wrap } from "./Drive";
import { ANGLE, CAR, CARDS, CHEER, COLOURS, DROP, GO, GOLD, HOT, INK, LANG, LEFT, LIFT, MINI, NEAR, PADS, PAINT, POINTS, RESULT, SAND, SPEED, TIMES, TIME_SIZE, TITLE, UNDER, WHITE } from "./Layout";
import { INFO, MODELS } from "./Models";
import { hex, repaint, stretch } from "./Paint";
import { ARENAS, TOWERS } from "./Roads";
import { FIRST, Lang, Word, WORDS } from "./Words";
import { BLOCK, drive, Driver, edge, enter, GROVE, GROVES, houses, indoors, lines, Marks, near, palms, plazas, sand, small, Smoke, Solid, Soup, streets } from "./World";

function load(get: () => any, name: string): any {
  try {
    return get();
  } catch (e) {
    print("⚠️ DriftKSA: ما لقيت " + name + " — تأكد إن مجلدات Textures و Audio جنب مجلد Scripts");
    return null;
  }
}

const TEX: { [k: string]: Texture } = {
  accord_body: load(() => requireAsset("../Textures/accord_body.png"), "accord_body.png") as Texture,
  accord_body_mask: load(() => requireAsset("../Textures/accord_body_mask.png"), "accord_body_mask.png") as Texture,
  accord_cut: load(() => requireAsset("../Textures/accord_cut.png"), "accord_cut.png") as Texture,
  accord_cut_mask: load(() => requireAsset("../Textures/accord_cut_mask.png"), "accord_cut_mask.png") as Texture,
  accord_shade: load(() => requireAsset("../Textures/accord_shade.png"), "accord_shade.png") as Texture,
  accord_wheel: load(() => requireAsset("../Textures/accord_wheel.png"), "accord_wheel.png") as Texture,
  asphalt: load(() => requireAsset("../Textures/asphalt.png"), "asphalt.png") as Texture,
  brake: load(() => requireAsset("../Textures/brake.png"), "brake.png") as Texture,
  brake_on: load(() => requireAsset("../Textures/brake_on.png"), "brake_on.png") as Texture,
  camry_body: load(() => requireAsset("../Textures/camry_body.png"), "camry_body.png") as Texture,
  camry_body_mask: load(() => requireAsset("../Textures/camry_body_mask.png"), "camry_body_mask.png") as Texture,
  camry_cut: load(() => requireAsset("../Textures/camry_cut.png"), "camry_cut.png") as Texture,
  camry_cut_mask: load(() => requireAsset("../Textures/camry_cut_mask.png"), "camry_cut_mask.png") as Texture,
  camry_shade: load(() => requireAsset("../Textures/camry_shade.png"), "camry_shade.png") as Texture,
  camry_wheel: load(() => requireAsset("../Textures/camry_wheel.png"), "camry_wheel.png") as Texture,
  card: load(() => requireAsset("../Textures/card.png"), "card.png") as Texture,
  card_on: load(() => requireAsset("../Textures/card_on.png"), "card_on.png") as Texture,
  city: load(() => requireAsset("../Textures/city.png"), "city.png") as Texture,
  city_night: load(() => requireAsset("../Textures/city_night.png"), "city_night.png") as Texture,
  cruiser_body: load(() => requireAsset("../Textures/cruiser_body.png"), "cruiser_body.png") as Texture,
  cruiser_body_mask: load(() => requireAsset("../Textures/cruiser_body_mask.png"), "cruiser_body_mask.png") as Texture,
  cruiser_cut: load(() => requireAsset("../Textures/cruiser_cut.png"), "cruiser_cut.png") as Texture,
  cruiser_cut_mask: load(() => requireAsset("../Textures/cruiser_cut_mask.png"), "cruiser_cut_mask.png") as Texture,
  cruiser_shade: load(() => requireAsset("../Textures/cruiser_shade.png"), "cruiser_shade.png") as Texture,
  cruiser_wheel: load(() => requireAsset("../Textures/cruiser_wheel.png"), "cruiser_wheel.png") as Texture,
  dot: load(() => requireAsset("../Textures/dot.png"), "dot.png") as Texture,
  elantra_body: load(() => requireAsset("../Textures/elantra_body.png"), "elantra_body.png") as Texture,
  elantra_body_mask: load(() => requireAsset("../Textures/elantra_body_mask.png"), "elantra_body_mask.png") as Texture,
  elantra_cut: load(() => requireAsset("../Textures/elantra_cut.png"), "elantra_cut.png") as Texture,
  elantra_cut_mask: load(() => requireAsset("../Textures/elantra_cut_mask.png"), "elantra_cut_mask.png") as Texture,
  elantra_shade: load(() => requireAsset("../Textures/elantra_shade.png"), "elantra_shade.png") as Texture,
  elantra_wheel: load(() => requireAsset("../Textures/elantra_wheel.png"), "elantra_wheel.png") as Texture,
  garage: load(() => requireAsset("../Textures/garage.png"), "garage.png") as Texture,
  gas: load(() => requireAsset("../Textures/gas.png"), "gas.png") as Texture,
  gas_on: load(() => requireAsset("../Textures/gas_on.png"), "gas_on.png") as Texture,
  go: load(() => requireAsset("../Textures/go.png"), "go.png") as Texture,
  hand: load(() => requireAsset("../Textures/hand.png"), "hand.png") as Texture,
  hand_on: load(() => requireAsset("../Textures/hand_on.png"), "hand_on.png") as Texture,
  left: load(() => requireAsset("../Textures/left.png"), "left.png") as Texture,
  left_on: load(() => requireAsset("../Textures/left_on.png"), "left_on.png") as Texture,
  lines: load(() => requireAsset("../Textures/lines.png"), "lines.png") as Texture,
  mark: load(() => requireAsset("../Textures/mark.png"), "mark.png") as Texture,
  me: load(() => requireAsset("../Textures/me.png"), "me.png") as Texture,
  mini: load(() => requireAsset("../Textures/mini.png"), "mini.png") as Texture,
  pill: load(() => requireAsset("../Textures/pill.png"), "pill.png") as Texture,
  plate: load(() => requireAsset("../Textures/plate.png"), "plate.png") as Texture,
  right: load(() => requireAsset("../Textures/right.png"), "right.png") as Texture,
  right_on: load(() => requireAsset("../Textures/right_on.png"), "right_on.png") as Texture,
  ring: load(() => requireAsset("../Textures/ring.png"), "ring.png") as Texture,
  road2: load(() => requireAsset("../Textures/road2.png"), "road2.png") as Texture,
  road3: load(() => requireAsset("../Textures/road3.png"), "road3.png") as Texture,
  sand: load(() => requireAsset("../Textures/sand.png"), "sand.png") as Texture,
  shade: load(() => requireAsset("../Textures/shade.png"), "shade.png") as Texture,
  shadow: load(() => requireAsset("../Textures/shadow.png"), "shadow.png") as Texture,
  shas_body: load(() => requireAsset("../Textures/shas_body.png"), "shas_body.png") as Texture,
  shas_body_mask: load(() => requireAsset("../Textures/shas_body_mask.png"), "shas_body_mask.png") as Texture,
  shas_cut: load(() => requireAsset("../Textures/shas_cut.png"), "shas_cut.png") as Texture,
  shas_cut_mask: load(() => requireAsset("../Textures/shas_cut_mask.png"), "shas_cut_mask.png") as Texture,
  shas_shade: load(() => requireAsset("../Textures/shas_shade.png"), "shas_shade.png") as Texture,
  shas_wheel: load(() => requireAsset("../Textures/shas_wheel.png"), "shas_wheel.png") as Texture,
  sky_day: load(() => requireAsset("../Textures/sky_day.png"), "sky_day.png") as Texture,
  sky_night: load(() => requireAsset("../Textures/sky_night.png"), "sky_night.png") as Texture,
  sky_sunset: load(() => requireAsset("../Textures/sky_sunset.png"), "sky_sunset.png") as Texture,
  smoke: load(() => requireAsset("../Textures/smoke.png"), "smoke.png") as Texture,
};
const SND: { [k: string]: AudioTrackAsset } = {
  brake: load(() => requireAsset("../Audio/brake.wav"), "brake.wav") as AudioTrackAsset,
  combo: load(() => requireAsset("../Audio/combo.wav"), "combo.wav") as AudioTrackAsset,
  crash: load(() => requireAsset("../Audio/crash.wav"), "crash.wav") as AudioTrackAsset,
  end: load(() => requireAsset("../Audio/end.wav"), "end.wav") as AudioTrackAsset,
  engine: load(() => requireAsset("../Audio/engine.wav"), "engine.wav") as AudioTrackAsset,
  engine_high: load(() => requireAsset("../Audio/engine_high.wav"), "engine_high.wav") as AudioTrackAsset,
  go: load(() => requireAsset("../Audio/go.wav"), "go.wav") as AudioTrackAsset,
  point: load(() => requireAsset("../Audio/point.wav"), "point.wav") as AudioTrackAsset,
  record: load(() => requireAsset("../Audio/record.wav"), "record.wav") as AudioTrackAsset,
  skid: load(() => requireAsset("../Audio/skid.wav"), "skid.wav") as AudioTrackAsset,
  tap: load(() => requireAsset("../Audio/tap.wav"), "tap.wav") as AudioTrackAsset,
};

interface Sprite { obj: SceneObject; st: ScreenTransform; img: Image; on: boolean; tex: Texture; }
interface Label { text: Text; st: ScreenTransform; on: boolean; }
/** One mesh. alpha and light are the ones it has now. */
interface Piece { obj: SceneObject; builder: MeshBuilder; mat: Material; look: string; }
interface Body { root: Piece; wheels: Piece[]; shade: Piece; }

const CARS = ["elantra", "accord", "camry", "shas", "cruiser"];
type Time = "day" | "sunset" | "night";
const DAYS: Time[] = ["day", "sunset", "night"];
/** sky picture, picture of the city, light on the ground, on the city, on the cars, smoke */
const LIGHT = {
  day: { sky: "sky_day", city: "city", ground: [1, 1, 1], town: [1, 1, 1], car: [1, 1, 1], smoke: [1, 1, 1] },
  sunset: { sky: "sky_sunset", city: "city", ground: [0.92, 0.76, 0.68], town: [1, 0.84, 0.7], car: [1, 0.9, 0.82], smoke: [1, 0.88, 0.78] },
  night: { sky: "sky_night", city: "city_night", ground: [0.36, 0.38, 0.5], town: [0.62, 0.66, 0.85], car: [0.78, 0.8, 0.92], smoke: [0.62, 0.68, 0.85] },
};
/** Where a round begins: by the tower at sunset, by KAFD at night, on King Fahd Road by day. x, y, degrees */
const BEGIN = { sunset: [ARENAS[1][0] - 45, ARENAS[1][1] - 8, 15], night: [ARENAS[0][0] - 45, ARENAS[0][1] - 25, 13], day: [-172, 260, -67] };
const STAGE_W = 1080, STAGE_H = 1920;
const PX_TO_SIZE = 0.465; // design pixels -> Lens text size, measured in Lens Studio
const STORE = "driftksa_best", STORE_CAR = "driftksa_car";
const STEP = 1 / 60;
const VIEW = { back: 7.6, high: 3.1, wide: (55 * Math.PI) / 180, pitch: 5.3 / DEG, far: 1600 };
const FOG = { near: 260, far: 950, palms: 230 };
const TRAFFIC = 5, MARKS = 260, PUFFS = 46, BUSY = 2;
/** The towers are smaller than the real ones, like the map, so the whole of them is in the picture */
const TOWER = [["kingdom", 0.45, Math.PI / 2], ["kafd", 0.27, 0], ["faisaliah", 0.45, 0]];
const HOUSES = [0, 1, 2, 3, 4, 5].map((k) => [(2 + 170 * k) / 1024, 642 / 1024, (166 + 170 * k) / 1024, 894 / 1024]); // assets/city/city.json: h0 to h5
const ROOF = [202 / 1024, 914 / 1024, 242 / 1024, 954 / 1024]; // sand

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const pop = (t: number) => { const u = clamp(t / 0.28) - 1; return t <= 0 ? 0 : 1 + 2.7 * u * u * u + 1.7 * u * u; };
const rgb = (h: string) => hex(h).map((v) => v / 255);
const comma = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ",");

/** Numbers out of text: two bytes each */
function bytes(s: string): Uint8Array {
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", t = new Uint8Array(128), n = s.length, end = s[n - 2] === "=" ? 2 : s[n - 1] === "=" ? 1 : 0, out = new Uint8Array((n / 4) * 3 - end);
  for (let i = 0; i < 64; i++) t[A.charCodeAt(i)] = i;
  for (let i = 0, o = 0; i < n; i += 4) {
    const q = (t[s.charCodeAt(i)] << 18) | (t[s.charCodeAt(i + 1)] << 12) | (t[s.charCodeAt(i + 2)] << 6) | t[s.charCodeAt(i + 3)];
    out[o++] = q >> 16; if (o < out.length) out[o++] = (q >> 8) & 255; if (o < out.length) out[o++] = q & 255;
  }
  return out;
}
const solids: { [name: string]: Solid } = {};
function solid(name: string): Solid {
  if (solids[name]) return solids[name];
  const [size, a, b] = MODELS[name], p = bytes(a), q = bytes(b), v: number[] = [], i: number[] = [];
  for (let k = 0; k < p.length; k += 2) { let n = p[k] | (p[k + 1] << 8); if (n > 32767) n -= 65536; v.push((k / 2) % 5 < 3 ? n * size : n / 32000); }
  for (let k = 0; k < q.length; k += 2) i.push(q[k] | (q[k + 1] << 8));
  return (solids[name] = { v, i });
}

@component
export class DriftKSA extends BaseScriptComponent {
  @input
  @hint("Screen Image (أي صورة، السكربت يخفيها)")
  ui: SceneObject;

  @input
  @hint("الخط QamoosTajawal-ExtraBold")
  font: Font;

  @input
  @hint("للتجربة بس: يكتب معلومات اللعبة على الشاشة")
  numbers: boolean = false;

  private template: Image;
  private order = 1;
  private uiCam: Camera;
  private eye: Camera;
  private layer3d: LayerSet;
  private stageST: ScreenTransform;
  private stage = { hw: 1, hh: 1 };
  private world: number[][] = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  private sprites: { [k: string]: Sprite } = {};
  private labels: { [k: string]: Label } = {};
  private sounds: { [k: string]: AudioComponent } = {};
  private numbersLabel: Text = null;
  private fps = 30;
  private worst = 99;

  private sky: Piece;
  private sandPiece: Piece;
  private ground: Piece[] = [];
  private town: { [key: string]: Piece } = {};
  private groves: { [key: string]: Piece } = {};
  private towers: Piece[] = [];
  private marksPiece: Piece;
  private smokePiece: Piece;
  private mine: Body;
  private traffic: { d: Driver; body: Body }[] = [];
  private sandAt = "";
  private soup = new Soup();

  private jobs: (() => void)[] = []; // heavy things, one in each frame
  private raw: { [name: string]: { w: number; h: number; px: Uint8Array } } = {};
  private skins: { [name: string]: Texture } = {}; // painted pictures by file and colour
  private recent: string[] = []; // those of the player: only the last ones stay in the memory
  private photo: Texture = null;

  private lang: Lang = FIRST;
  private state: "menu" | "play" | "over" = "menu";
  private since = 0;
  private time: Time = "sunset";
  private choice = 0;
  private paint = 6;
  private fingers: { [id: number]: string } = {};
  private full = false;
  private lift = 0;
  private drop = 0;

  private car = new Car(0, 0, 0);
  private round = new Round();
  private marks = new Marks(MARKS);
  private smoke = new Smoke(PUFFS, Math.random);
  private look = 0; // the way the camera looks
  private shake = 0;
  private room = VIEW.back; // from the camera to the car
  private bumped = -9;
  private clock = 0;
  private last = -1;
  private left = 0; // part of a step that is still to be driven
  private frame = 0;
  private cheer = { words: "", more: "", at: -9, color: GOLD };
  private record = 0;
  private fresh = false;

  onAwake() {
    this.template = this.ui ? (this.ui.getComponent("Component.Image") as Image) : null;
    if (!this.template || !this.font) {
      print("❌ DriftKSA: حط Screen Image في خانة Ui، والخط في خانة Font");
      return;
    }
    this.uiCam = this.findCamera(this.ui);
    try { this.order = this.template.getRenderOrder() + 1; } catch (e) { /* keep default */ }
    try { const s = global.persistentStorageSystem.store; this.record = s.getInt(STORE) || 0; const c = s.getInt(STORE_CAR); if (c > 0) { this.choice = Math.floor((c - 1) / 8) % CARS.length; this.paint = (c - 1) % 8; } } catch (e) { print("⚠️ DriftKSA store: " + e); }
    this.buildCity();
    this.buildScreen();
    this.buildAudio();
    if (this.numbers) this.buildNumbers();
    try { this.template.enabled = false; } catch (e) { this.ui.enabled = false; }
    this.touches(true);
    this.place();
    this.dress();

    this.createEvent("UpdateEvent").bind(() => this.update());
    this.createEvent("TouchStartEvent").bind((e) => this.onStart(e));
    this.createEvent("TouchMoveEvent").bind((e) => this.onMove(e));
    this.createEvent("TouchEndEvent").bind((e) => this.onEnd(e));
    try {
      this.createEvent("OnFullScreenEnterEvent").bind(() => (this.full = true));
      this.createEvent("OnFullScreenExitEvent").bind(() => { this.full = false; this.fingers = {}; });
    } catch (e) { /* an older Snapchat: no full screen */ }
  }

  /** The lens takes the touches; on the first screen a swipe still goes to Snapchat. A double tap never flips the camera. */
  private touches(swipe: boolean) {
    try {
      global.touchSystem.touchBlocking = true;
      global.touchSystem.enableTouchBlockingException("TouchTypeSwipe", swipe);
    } catch (e) {
      print("⚠️ DriftKSA touch: " + e);
    }
  }

  private findCamera(o: SceneObject): Camera {
    while (o) {
      const c = o.getComponent("Component.Camera") as Camera;
      if (c) return c;
      o = o.getParent();
    }
    return null;
  }

  // ---------------- the city ----------------

  private material(tex: Texture): Material {
    const m = this.template.mainMaterial.clone();
    if (tex) m.mainPass.baseTex = tex;
    m.mainPass.baseColor = new vec4(1, 1, 1, 1);
    return m;
  }

  /** ground: lies flat, drawn in its order without depth. solid: hides what is behind it. air: smoke, hidden by solid things. */
  private piece(name: string, tex: Texture, kind: "ground" | "solid" | "air", parent: SceneObject = null): Piece {
    const obj = global.scene.createSceneObject(name), mat = this.material(tex);
    if (parent) obj.setParent(parent);
    const builder = new MeshBuilder([{ name: "position", components: 3 }, { name: "texture0", components: 2 }]);
    obj.layer = this.layer3d;
    builder.topology = MeshTopology.Triangles;
    builder.indexType = MeshIndexType.UInt16;
    try { const p = mat.mainPass; p.twoSided = true; p.depthTest = kind !== "ground"; p.depthWrite = kind === "solid"; } catch (e) { print("⚠️ DriftKSA material: " + e); }
    const visual = obj.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    visual.mesh = builder.getMesh();
    visual.mainMaterial = mat;
    visual.setRenderOrder(kind === "air" ? 5000 : this.order++); // smoke writes no depth: it comes after everything, also after palms made later
    return { obj, builder, mat, look: "" };
  }

  private fill(p: Piece, s: Solid) {
    const b = p.builder;
    if (b.getIndicesCount() > 0) b.eraseIndices(0, b.getIndicesCount()); // Lens Studio refuses to erase nothing
    if (b.getVerticesCount() > 0) b.eraseVertices(0, b.getVerticesCount());
    if (!s.i.length) { p.obj.enabled = false; return; }
    b.appendVerticesInterleaved(s.v as number[]);
    b.appendIndices(s.i as number[]);
    b.updateMesh();
  }

  private tint(p: Piece, c: number[], alpha = 1) {
    const look = c.join() + "," + alpha;
    if (p.look === look) return;
    p.look = look;
    p.mat.mainPass.baseColor = new vec4(c[0], c[1], c[2], alpha);
  }

  private buildCity() {
    const o = global.scene.createSceneObject("DriftCamera"), cam = o.createComponent("Component.Camera") as Camera, u = this.uiCam;
    this.layer3d = LayerSet.makeUnique();
    o.layer = this.layer3d;
    cam.type = Camera.Type.Perspective;
    cam.near = 0.5;
    cam.far = VIEW.far;
    cam.renderTarget = u.renderTarget;
    cam.renderLayer = this.layer3d;
    cam.renderOrder = u.renderOrder - 1;
    try { cam.enableClearDepth = true; cam.devicePropertyUsage = Camera.DeviceProperty.None; } catch (e) { /* as it is */ }
    this.eye = cam;

    this.sky = this.piece("Sky", TEX.sky_sunset, "ground");
    const s = new Soup(), R = 900, N = 20, up = [-0.12, 0, 0.1, 0.25, 0.5, 0.85, 1.35]; // heights as angles
    for (let a = 0; a <= N; a++) for (const e of up) { const t = (a * 2 * Math.PI) / N; s.add(R * Math.cos(e) * Math.cos(t), R * Math.cos(e) * Math.sin(t), R * Math.sin(e), a / N, clamp(Math.sin(Math.max(0, e)) / Math.sin(1.35), 0.01, 0.99)); }
    for (let a = 0; a < N; a++) for (let e = 0; e + 1 < up.length; e++) { const q = a * up.length + e; s.quad(q, q + up.length, q + up.length + 1, q + 1); }
    this.fill(this.sky, s);

    this.sandPiece = this.piece("Sand", TEX.sand, "ground");
    const flat = (name: string, tex: string, x: Soup) => { const p = this.piece(name, TEX[tex], "ground"); this.fill(p, x); this.ground.push(p); };
    flat("Road2", "road2", streets(2));
    flat("Road3", "road3", streets(3));
    flat("Plazas", "asphalt", plazas());
    flat("Lines", "lines", lines());
    this.marksPiece = this.piece("Marks", TEX.mark, "ground");
    this.marksPiece.obj.enabled = false;
    const shades = Array.from({ length: TRAFFIC + 1 }, (_, i) => this.piece("Shade" + i, TEX.shadow, "ground"));
    const all = houses(HOUSES, ROOF);
    for (const k in all) { this.town[k] = this.piece("Town" + k, TEX.city, "solid"); this.fill(this.town[k], all[k]); this.town[k].obj.enabled = false; }
    TOWER.forEach(([name, size, turn], i) => { const p = this.piece(name as string, TEX.city, "solid"), q = new Soup(); q.join(solid(name as string), TOWERS[i][0], TOWERS[i][1], 0, turn as number, size as number); this.fill(p, q); this.towers.push(p); });
    shades.forEach((p) => { const q = new Soup(); q.quad(q.add(-2.9, -1.55, 0, 0.02, 0.02), q.add(2.9, -1.55, 0, 0.98, 0.02), q.add(2.9, 1.55, 0, 0.98, 0.98), q.add(-2.9, 1.55, 0, 0.02, 0.98)); this.fill(p, q); });
    for (let i = 0; i < TRAFFIC; i++) {
      const body = this.makeBody("Other" + i, shades[i + 1], false);
      this.shape(body, CARS[i % CARS.length]);
      body.root.obj.enabled = body.shade.obj.enabled = false;
      this.traffic.push({ d: { x: 0, y: 0, head: 0, speed: 0, road: -1, at: 0, way: 1, stop: 0 }, body });
      this.jobs.push(() => { const t = this.painted(CARS[i % CARS.length], "body", [0, 2, 1, 4, 3][i % 5], true); if (t) body.root.mat.mainPass.baseTex = t; });
    }
    this.mine = this.makeBody("Mine", shades[0], true);
    this.smokePiece = this.piece("Smoke", TEX.smoke, "air");
  }

  private makeBody(name: string, shade: Piece, turns: boolean): Body {
    const root = this.piece(name, null, "solid"), wheels: Piece[] = [];
    for (let i = 0; i < (turns ? 4 : 1); i++) wheels.push(this.piece(name + "Wheel" + i, null, "solid", root.obj));
    return { root, wheels, shade };
  }

  /** The four wheels of the player's car turn; those of the others are one mesh. */
  private shape(b: Body, car: string) {
    const wheel = solid(car + "_wheel"), at = INFO[car].wheels, r = INFO[car].r;
    this.fill(b.root, solid(car + "_body"));
    b.root.mat.mainPass.baseTex = TEX[car + "_body"];
    for (const w of b.wheels) w.mat.mainPass.baseTex = TEX[car + "_wheel"];
    if (b.wheels.length > 1) b.wheels.forEach((w, i) => { const s = new Soup(); s.join(wheel, 0, 0, 0, at[i][1] < 0 ? Math.PI : 0); this.fill(w, s); });
    else { const s = new Soup(); for (const [x, y] of at) s.join(wheel, x, y, r, y < 0 ? Math.PI : 0); this.fill(b.wheels[0], s); }
  }

  // ---------------- paint ----------------

  /** The pixels of a picture, or null where Lens Studio does not give them */
  private pixels(name: string): { w: number; h: number; px: Uint8Array } {
    if (this.raw[name] !== undefined) return this.raw[name];
    this.raw[name] = null;
    try {
      const t = TEX[name], copy = ProceduralTextureProvider.createFromTexture(t), w = copy.getWidth(), h = copy.getHeight(), px = new Uint8Array(w * h * 4);
      (copy.control as ProceduralTextureProvider).getPixels(0, 0, w, h, px);
      this.raw[name] = { w, h, px };
    } catch (e) {
      print("⚠️ DriftKSA pixels " + name + ": " + e);
    }
    return this.raw[name];
  }

  /** kind: body (around the 3D car) or cut (the photo on the first screen) */
  private painted(car: string, kind: string, paint: number, keep = false): Texture {
    const key = car + "_" + kind + paint, old = this.recent.indexOf(key);
    if (old >= 0) this.recent.splice(old, 1);
    if (old >= 0 && !keep) this.recent.push(key);
    if (this.skins[key]) return this.skins[key];
    const a = this.pixels(car + "_" + kind), m = this.pixels(car + "_" + kind + "_mask");
    if (!a || !m) return null;
    try {
      const t = ProceduralTextureProvider.createWithFormat(a.w, a.h, TextureFormat.RGBA8Unorm);
      (t.control as ProceduralTextureProvider).setPixels(0, 0, a.w, a.h, repaint(a.px, stretch(m, a.w, a.h), PAINT[paint]));
      if (!keep) { this.recent.push(key); if (this.recent.length > 8) delete this.skins[this.recent.shift()]; }
      return (this.skins[key] = t);
    } catch (e) {
      print("⚠️ DriftKSA paint: " + e);
      return null;
    }
  }

  /** The chosen car in the chosen paint: first as it is, the paint in the next frames */
  private dress() {
    const car = CARS[this.choice], paint = this.paint, same = () => car === CARS[this.choice] && paint === this.paint;
    this.shape(this.mine, car);
    this.photo = this.skins[car + "_cut" + paint] || this.photo;
    this.jobs.unshift(() => { if (same()) this.photo = this.painted(car, "cut", paint) || TEX[car + "_cut"]; }, () => { if (same()) { const t = this.painted(car, "body", paint); if (t) this.mine.root.mat.mainPass.baseTex = t; } });
    try { global.persistentStorageSystem.store.putInt(STORE_CAR, 1 + this.choice * 8 + paint); } catch (e) { /* only a memory */ }
  }

  // ---------------- the screen ----------------

  private makeObject(parent: SceneObject, name: string): SceneObject {
    const o = global.scene.createSceneObject(name);
    if (parent) o.setParent(parent);
    o.layer = this.ui.layer;
    const st = o.createComponent("Component.ScreenTransform") as ScreenTransform;
    st.anchors = Rect.create(-1, 1, -1, 1);
    st.offsets = Rect.create(0, 0, 0, 0);
    return o;
  }

  private sprite(name: string, tex: Texture) {
    const obj = this.makeObject(this.stageST.getSceneObject(), name), img = obj.createComponent("Component.Image") as Image;
    img.mainMaterial = this.material(tex);
    try { img.setRenderOrder(this.order++); } catch (e) { /* hierarchy order */ }
    obj.enabled = false;
    this.sprites[name] = { obj, st: obj.getComponent("Component.ScreenTransform") as ScreenTransform, img, on: false, tex };
  }

  private words(name: string, outline = 0) {
    const o = this.makeObject(this.stageST.getSceneObject(), name), t = o.createComponent("Component.Text") as Text;
    t.font = this.font;
    t.horizontalAlignment = HorizontalAlignment.Center;
    t.verticalAlignment = VerticalAlignment.Center;
    t.horizontalOverflow = HorizontalOverflow.Shrink;
    t.verticalOverflow = VerticalOverflow.Shrink;
    if (outline) try { const c = rgb(INK); t.outlineSettings.enabled = true; t.outlineSettings.size = outline; t.outlineSettings.fill.color = new vec4(c[0], c[1], c[2], 1); } catch (e) { /* without */ }
    try { t.setRenderOrder(this.order++); } catch (e) { /* hierarchy order */ }
    t.text = "";
    o.enabled = false;
    this.labels[name] = { text: t, st: o.getComponent("Component.ScreenTransform") as ScreenTransform, on: false };
  }

  /** Back to front */
  private buildScreen() {
    const S = (...n: string[]) => n.forEach((x) => this.sprite(x, TEX.pill));
    this.stageST = this.makeObject(this.ui.getParent(), "DriftStage").getComponent("Component.ScreenTransform") as ScreenTransform;
    S("Dim", "SpeedPlate", "PointsPlate", "AnglePlate", "LeftPlate", "MiniBack");
    this.road("MiniTwo", TEX.dot);
    this.road("MiniThree", TEX.dot);
    S("Me", ...Object.keys(PADS).map((k) => "Pad_" + k), "LangPlate", ...DAYS.map((d) => "Day_" + d), "PhotoShade", "Photo", "RecordPlate", "Cell0", "Cell1", "Cell2");
    CARS.forEach((_, i) => S("Card" + i, "Small" + i));
    PAINT.forEach((_, i) => S("Dot" + i, "Ring" + i));
    S("Go", "CarsPlate");
    for (const n of ["Speed", "Kmh", "Points", "Angle", "Left", "Lang", "Record", "Dare", ...[0, 1, 2].map((i) => "CellWord" + i), ...[0, 1, 2].map((i) => "CellNumber" + i), "Under", ...DAYS.map((d) => "DayWord_" + d), "GoWord", "CarsWord", "Gas", "Brake", "Hand", "Map", "AngleNumber"]) this.words(n);
    for (const n of ["Title", "PointsWord", "Cheer", "CheerNumber", "Result"]) this.words(n, n === "Title" ? 0.16 : 0.12);
  }

  /** The lines of the small map: meshes on the camera of the screen */
  private minis: { [name: string]: Piece } = {};
  private road(name: string, tex: Texture) {
    const p = this.piece(name, tex, "ground");
    p.obj.layer = this.ui.layer;
    p.obj.enabled = false;
    this.minis[name] = p;
  }

  private buildAudio() {
    const holder = global.scene.createSceneObject("DriftAudio");
    holder.setParent(this.getSceneObject());
    for (const k in SND) {
      if (!SND[k]) continue;
      const o = global.scene.createSceneObject("Snd_" + k);
      o.setParent(holder);
      const c = o.createComponent("Component.AudioComponent") as AudioComponent;
      c.audioTrack = SND[k];
      try { c.playbackMode = Audio.PlaybackMode.LowLatency; } catch (e) { /* older runtime */ }
      this.sounds[k] = c;
    }
  }

  private play(k: string, volume = 1) {
    try {
      const c = this.sounds[k];
      if (!c) return;
      if (c.isPlaying()) c.stop(false);
      c.volume = volume;
      c.play(1);
    } catch (e) {
      print("⚠️ DriftKSA audio: " + e);
    }
  }

  /** A sound that goes on as long as its volume is above zero. pitch: only where Lens Studio can change it */
  private hum(k: string, volume: number) {
    try {
      const c = this.sounds[k];
      if (!c) return;
      if (volume < 0.02) { if (c.isPlaying()) c.stop(true); return; }
      c.volume = volume;
      if (!c.isPlaying()) c.play(-1);
    } catch (e) {
      print("⚠️ DriftKSA audio: " + e);
    }
  }

  private layoutStage() {
    const aspect = this.uiCam ? this.uiCam.aspect : 9 / 16, want = STAGE_W / STAGE_H, hw = aspect < want ? 1 : want / aspect, hh = aspect < want ? aspect / want : 1;
    this.stage = { hw, hh };
    this.stageST.anchors = Rect.create(-hw, hw, -hh, hh);
    const at = (x: number, y: number) => { const p = this.stageST.localPointToWorldPoint(new vec2(x, y)); return [p.x, p.y, p.z]; }, o = at(-1, 1), r = at(1, 1), d = at(-1, -1);
    this.world = [o, r.map((v, k) => (v - o[k]) / STAGE_W), d.map((v, k) => (v - o[k]) / STAGE_H)];
    // the same width of the street on every screen; a tall one sees more sky and ground
    this.eye.aspect = aspect;
    this.eye.fov = 2 * Math.atan(Math.tan(VIEW.wide / 2) / Math.min(aspect, want * 1.15));
    try { this.full = (global.scene as any).isFullScreen ? (global.scene as any).isFullScreen() : this.full; } catch (e) { /* an older Snapchat */ }
  }

  private toStage(p: vec2): number[] {
    return [(((p.x * 2 - 1) / this.stage.hw + 1) / 2) * STAGE_W, (((p.y * 2 - 1) / this.stage.hh + 1) / 2) * STAGE_H];
  }

  // ---------------- touches ----------------

  private padAt(x: number, y: number): string {
    let best = "", least = 1e9;
    for (const k in PADS) {
      const [l, t, w, h] = PADS[k], top = t - this.lift;
      if (x < l - NEAR || x > l + w + NEAR || y < top - NEAR || y > top + h + NEAR * 4) continue;
      const far = Math.abs(x - l - w / 2);
      if (far < least) { least = far; best = k; }
    }
    return best;
  }

  private onStart(e: TouchStartEvent) {
    const [x, y] = this.toStage(e.getTouchPosition()), on = (b: number[], m = 8) => x >= b[0] - m && x <= b[0] + b[2] + m && y >= b[1] - m && y <= b[1] + b[3] + m;
    if (this.state === "play") { const k = (this.fingers[e.getTouchId()] = this.padAt(x, y)); if (k === "brake" && this.car.forward > 8) this.play("brake", 0.6); return; }
    if (this.state === "over") {
      if (this.since < 0.8) return; // the last touches of the round
      if (on(RESULT.again)) this.go();
      else if (on(RESULT.cars)) { this.play("tap"); this.to("menu"); }
      return;
    }
    if (on(GO)) { this.go(); return; }
    if (on([LANG[0] - LANG[2] / 2, LANG[1] - LANG[3] / 2, LANG[2], LANG[3]], 14)) { this.lang = this.lang === "ar" ? "en" : "ar"; this.play("tap"); return; }
    DAYS.forEach((d, i) => { const [cx, cy] = TIMES[i]; if (on([cx - TIME_SIZE[0] / 2, cy - TIME_SIZE[1] / 2, TIME_SIZE[0], TIME_SIZE[1]], 6)) { this.time = d; this.play("tap"); this.place(); } });
    CARS.forEach((_, i) => { if (on([CARDS.x + i * CARDS.step, CARDS.y, CARDS.w, CARDS.h], 5)) { this.choice = i; this.play("tap"); this.dress(); } });
    PAINT.forEach((_, i) => { if (Math.hypot(x - COLOURS.x - i * COLOURS.step, y - COLOURS.y) < 56) { this.paint = i; this.play("tap"); this.dress(); } });
  }

  private onMove(e: TouchMoveEvent) {
    if (this.state !== "play" || this.fingers[e.getTouchId()] === undefined) return;
    const [x, y] = this.toStage(e.getTouchPosition()), k = this.padAt(x, y);
    if (k) this.fingers[e.getTouchId()] = k; // the thumb slides from one button to the next
  }

  private onEnd(e: TouchEndEvent) {
    delete this.fingers[e.getTouchId()];
  }

  private held(k: string): boolean {
    for (const id in this.fingers) if (this.fingers[id] === k) return true;
    return false;
  }

  // ---------------- the game ----------------

  private to(s: "menu" | "play" | "over") {
    this.state = s;
    this.since = 0;
    this.fingers = {};
    this.touches(s !== "play");
    if (s === "menu") this.place();
    if (s === "over") { const r = this.round; this.place(); this.round = r; } // the tower behind the car again
  }

  /** The car at the beginning for this time of the day, everything clean */
  private place() {
    const [x, y, deg] = BEGIN[this.time];
    this.car = new Car(x, y, deg / DEG);
    this.look = this.car.head;
    this.round = new Round();
    this.marks.clear();
    this.smoke.puffs = [];
    this.marksPiece.obj.enabled = this.smokePiece.obj.enabled = false;
    const L = LIGHT[this.time];
    this.sky.mat.mainPass.baseTex = TEX[L.sky];
    for (const p of [...this.towers, ...Object.keys(this.town).map((k) => this.town[k]), ...Object.keys(this.groves).map((k) => this.groves[k])]) p.mat.mainPass.baseTex = TEX[L.city];
    for (const p of [this.sandPiece, ...this.ground]) this.tint(p, L.ground);
    for (const b of [this.mine, ...this.traffic.map((t) => t.body)]) for (const p of [b.root, ...b.wheels]) this.tint(p, L.car);
    for (const t of this.traffic) t.d.road = -1;
  }

  private go() {
    this.place();
    this.to("play");
    this.play("go");
    this.say("start", "", WHITE);
  }

  private say(w: Word, more = "", color = GOLD) {
    this.cheer = { words: this.w(w), more, at: this.clock, color };
  }

  private hear(out: Said[]) {
    for (const { what, n } of out) {
      if (what === "combo") { this.say("combo", "x" + n); this.play("combo"); }
      else if (what === "clean") { this.say("clean", "+" + comma(n)); this.play("point"); }
      else if (what === "strong") { this.say("strong", "+" + comma(n)); this.play("point"); }
      else if (what === "full") { this.say("full", "+" + n); this.play("combo"); }
      else if (what === "crash") this.say("crash", "", "#FF8A6B");
      else if (what === "end") this.finish();
    }
  }

  private finish() {
    this.fresh = this.round.points > this.record;
    if (this.fresh) { this.record = this.round.points; try { global.persistentStorageSystem.store.putInt(STORE, this.record); } catch (e) { print("⚠️ DriftKSA store: " + e); } }
    this.play(this.fresh ? "record" : "end");
    this.to("over");
  }

  private hands(): Hands {
    return { turn: (this.held("left") ? 1 : 0) - (this.held("right") ? 1 : 0), gas: this.held("gas"), brake: this.held("brake"), hand: this.held("hand") };
  }

  private stepGame(dt: number, h: Hands) {
    const c = this.car, out: Said[] = [], far = Math.abs(c.slip) * DEG;
    c.step(dt, h);
    const [x, y] = edge(c.x, c.y);
    if (x !== c.x || y !== c.y) { c.x = x; c.y = y; c.vx *= 0.9; c.vy *= 0.9; }
    let hard = -1;
    for (const w of near(c.x, c.y)) hard = Math.max(hard, hit(c, w));
    for (const { d } of this.traffic) if (d.road >= 0 && Math.hypot(d.x - c.x, d.y - c.y) < 6) { const k = hit(c, { x: d.x, y: d.y, turn: d.head, w: 4.6, d: 1.9 }); if (k >= 0) { d.stop = 2.5; hard = Math.max(hard, k); } }
    if (hard > 2.5 && this.clock - this.bumped > 0.4) { this.bumped = this.clock; this.shake = Math.min(1, hard / 12); this.play("crash", clamp(hard / 10, 0.3, 1)); this.round.crash(out); }
    if (this.state === "play") this.round.step(dt, c, out);
    const slide = far > 12 && c.speed > 4 ? clamp((far - 8) / 25) * clamp(c.speed / 12, 0.35, 1) : h.hand && c.speed > 4 ? 0.5 : 0, [bx, by] = INFO[CARS[this.choice]].wheels[3];
    this.smoke.step(dt, c.x, c.y, c.head, Math.abs(by), Math.abs(bx), c.vx, c.vy, slide);
    if (this.marks.step(c.x, c.y, c.head, Math.abs(by), Math.abs(bx), slide > 0.15)) this.newMarks = true;
    this.squeal = mix(this.squeal, slide, 1 - Math.exp(-dt * 10));
    this.hear(out);
  }
  private newMarks = false;
  private squeal = 0;

  // ---------------- frame loop ----------------

  private update() {
    const now = getTime(), dt = this.last < 0 ? 0 : Math.min(0.1, now - this.last);
    this.last = now;
    this.clock += dt;
    this.since += dt;
    this.frame++;
    if (dt) this.fps += (1 / dt - this.fps) * 0.08;
    if (this.clock > 4) this.worst = Math.min(this.worst, this.fps);
    this.layoutStage();
    this.lift = this.full ? 0 : LIFT;
    this.drop = this.full ? 0 : DROP;
    const job = this.frame > 2 ? this.jobs.shift() : null;
    if (job) job();

    if (this.state === "play") {
      const h = this.hands();
      this.left += dt;
      for (let n = 0; this.left >= STEP && n < 8; n++, this.left -= STEP) this.stepGame(STEP, h);
    }
    this.drawCity(dt);
    for (const k in this.sprites) this.sprites[k].on = false;
    for (const k in this.labels) this.labels[k].on = false;
    for (const k in this.minis) if (this.state !== "play") this.minis[k].obj.enabled = false;
    if (this.state === "menu") this.drawMenu();
    else if (this.state === "play") this.drawPlay();
    else this.drawOver();
    for (const k in this.sprites) { const s = this.sprites[k]; if (s.obj.enabled !== s.on) s.obj.enabled = s.on; }
    for (const k in this.labels) { const l = this.labels[k], o = l.st.getSceneObject(); if (o.enabled !== l.on) o.enabled = l.on; }
    const v = this.state === "play" ? this.car.kmh : 0;
    const loud = this.state === "play" ? 0.2 + 0.25 * clamp(v / 90) + (this.held("gas") ? 0.15 : 0) : 0, up = clamp((v - 25) / 65);
    this.hum("engine", loud * (1 - up));
    this.hum("engine_high", loud * up);
    this.hum("skid", this.state === "play" ? this.squeal * 0.6 : 0);
    if (this.numbersLabel) this.writeNumbers();
  }

  // ---------------- drawing the city ----------------

  private stand(o: SceneObject, x: number, y: number, z: number, turn: number, tip = 0, lean = 0) {
    const t = o.getTransform(), up = new vec3(0, 1, 0);
    let q = quat.angleAxis(turn, up);
    if (tip) q = q.multiply(quat.angleAxis(tip, new vec3(0, 0, 1)));
    if (lean) q = q.multiply(quat.angleAxis(lean, new vec3(1, 0, 0)));
    t.setWorldPosition(new vec3(x, z, -y));
    t.setWorldRotation(q);
  }

  private drawCity(dt: number) {
    const c = this.car, L = LIGHT[this.time], V = VIEW;
    // the camera follows the way the car goes, not its nose: so the drift is seen from the side
    const way = c.speed > 3 && c.forward > -1 ? Math.atan2(c.vy, c.vx) : c.head, want = way + 0.18 * wrap(c.head - way);
    this.look += wrap(want - this.look) * (1 - Math.exp(-dt * (c.speed > 3 ? 4.5 : 2.5)));
    this.shake *= Math.exp(-dt * 5);
    const menu = this.state === "menu", over = this.state === "over", look = this.look, full = V.back + (menu || over ? 0 : 1.1 * clamp(c.speed / FEEL.top));
    let room = full;
    while (!menu && room > 2.5 && indoors(c.x - Math.cos(look) * room, c.y - Math.sin(look) * room)) room -= 0.5; // a wall behind the car: closer and higher
    this.room = room < this.room ? room : mix(this.room, room, 1 - Math.exp(-dt * 3));
    const back = this.room, high = V.high + 0.45 * (full - back) + Math.sin(this.clock * 47) * 0.14 * this.shake, pitch = V.pitch + (this.state === "play" && !this.full ? 8 / DEG : 0) + 0.06 * (full - back);
    const cx = c.x - Math.cos(look) * back, cy = c.y - Math.sin(look) * back, e = this.eye.getTransform();
    e.setWorldPosition(new vec3(cx, high, -cy));
    e.setWorldRotation(quat.angleAxis(look - Math.PI / 2, new vec3(0, 1, 0)).multiply(quat.angleAxis(-pitch + Math.sin(this.clock * 39) * 0.02 * this.shake, new vec3(1, 0, 0))));
    this.sky.obj.getTransform().setWorldPosition(new vec3(cx, high, -cy));

    const key = Math.floor(cx / 60) + "," + Math.floor(cy / 60);
    if (key !== this.sandAt) { this.sandAt = key; sand(cx, cy, this.soup); this.fill(this.sandPiece, this.soup); }
    const ahead = (x: number, y: number, r: number) => (x - cx) * Math.cos(look) + (y - cy) * Math.sin(look) > -r;
    for (const k in this.town) {
      const [a, b] = k.split(",").map(Number), x = (a + 0.5) * BLOCK, y = (b + 0.5) * BLOCK, far = Math.hypot(x - cx, y - cy) - BLOCK / 2, p = this.town[k], on = far < FOG.far && ahead(x, y, BLOCK * 0.75);
      if (p.obj.enabled !== on) p.obj.enabled = on;
      if (on) this.tint(p, L.town, Math.round(10 * clamp(1.15 - (far - FOG.near) / (FOG.far - FOG.near))) / 10);
    }
    this.towers.forEach((p, i) => { const far = Math.hypot(TOWERS[i][0] - cx, TOWERS[i][1] - cy); this.tint(p, L.town, Math.round(10 * clamp(1.05 - far / 1900, 0.35, 1)) / 10); });
    let made = 0;
    for (const k of GROVES) {
      const [a, b] = k.split(",").map(Number), x = (a + 0.5) * GROVE, y = (b + 0.5) * GROVE, far = Math.hypot(x - cx, y - cy) - GROVE * 0.7, on = far < FOG.palms && ahead(x, y, GROVE * 0.75);
      let p = this.groves[k];
      if (!p && on && made < BUSY) { made++; p = this.groves[k] = this.piece("Palms" + k, TEX[L.city], "solid"); this.fill(p, palms(k, solid("palm"), solid("lamp"))); }
      if (!p) continue;
      if (p.obj.enabled !== on) p.obj.enabled = on;
      if (on) this.tint(p, L.town);
    }
    this.drawCars(dt, menu || over);

    if (this.newMarks && this.frame % 2 === 0) { this.newMarks = false; this.marks.draw(this.soup); if (this.soup.i.length) { this.marksPiece.obj.enabled = true; this.fill(this.marksPiece, this.soup); } }
    this.smoke.draw(this.soup, look, cx, cy);
    const some = this.soup.i.length > 0;
    if (some) { this.fill(this.smokePiece, this.soup); this.tint(this.smokePiece, L.smoke); }
    if (this.smokePiece.obj.enabled !== some) this.smokePiece.obj.enabled = some;
  }

  private drawCars(dt: number, photo: boolean) {
    const c = this.car, { root, wheels, shade } = this.mine, info = INFO[CARS[this.choice]], turn = c.head;
    const show = (o: SceneObject, on: boolean) => { if (o.enabled !== on) o.enabled = on; };
    show(root.obj, !photo); show(shade.obj, !photo); // on the first and the last screen its photo stands there
    if (!photo) {
      this.stand(root.obj, c.x, c.y, 0, turn, 0, clamp(c.w * c.speed * 0.0022, -0.06, 0.06));
      this.stand(shade.obj, c.x, c.y, 0, turn);
      wheels.forEach((w, i) => { const [x, y] = info.wheels[i], t = w.obj.getTransform(); t.setLocalPosition(new vec3(x, info.r, -y)); t.setLocalRotation(quat.angleAxis(x > 0 ? c.wheel * 0.5 - clamp(c.slip, -0.5, 0.5) * (c.sliding ? 0.8 : 0) : 0, new vec3(0, 1, 0)).multiply(quat.angleAxis(-c.rolled / info.r * 1, new vec3(0, 0, 1)))); });
    }
    for (const { d, body } of this.traffic) {
      const far = Math.hypot(d.x - c.x, d.y - c.y);
      if (d.road < 0 || far > 300 || !drive(d, dt)) { d.road = -1; if (!enter(d, c.x, c.y, 90, 260, Math.random)) d.road = -1; }
      const on = d.road >= 0 && !photo;
      show(body.root.obj, on); show(body.shade.obj, on);
      if (on) { this.stand(body.root.obj, d.x, d.y, 0, d.head); this.stand(body.shade.obj, d.x, d.y, 0, d.head); }
    }
  }

  // ---------------- drawing the screen ----------------

  private rect(x: number, y: number, w: number, h: number): Rect {
    return Rect.create((x / STAGE_W) * 2 - 1, ((x + w) / STAGE_W) * 2 - 1, 1 - ((y + h) / STAGE_H) * 2, 1 - (y / STAGE_H) * 2);
  }

  /** left, top, width, height */
  private put(name: string, b: number[], tex: Texture, color = WHITE, alpha = 1, k = 1, deg = 0) {
    if (alpha <= 0.01 || k <= 0.01 || !tex) return;
    const s = this.sprites[name], c = rgb(color), w = b[2] * k, h = b[3] * k;
    s.on = true;
    if (s.tex !== tex) { s.tex = tex; s.img.mainPass.baseTex = tex; }
    s.img.mainPass.baseColor = new vec4(c[0], c[1], c[2], alpha);
    s.st.anchors = this.rect(b[0] + b[2] / 2 - w / 2, b[1] + b[3] / 2 - h / 2, w, h);
    if (deg || name === "Me") s.st.rotation = quat.angleAxis(-deg / DEG, new vec3(0, 0, 1));
  }

  /** The middle of the words at x, y; size in pixels */
  private write(name: string, words: string, x: number, y: number, size: number, wide: number, color = SAND, alpha = 1) {
    if (size <= 1 || alpha <= 0.01 || !words) return;
    const l = this.labels[name], t = l.text, c = rgb(color), down = (/[\u0600-\u06FF]/.test(words) ? 13 : 17) / 92;
    l.st.anchors = this.rect(x - wide / 2, y + down * size - size * 0.8, wide, size * 1.6);
    l.on = true;
    t.size = size * PX_TO_SIZE;
    t.textFill.color = new vec4(c[0], c[1], c[2], Math.min(1, alpha));
    if (t.text !== words) t.text = words;
  }
  /** A word and its number beside it: the number on the left in Arabic, on the right in English */
  private pair(name: string, word: string, number: string, x: number, y: number, size: number, color: string) {
    const side = this.lang === "ar" ? -1 : 1, a = word.length * size * 0.5, b = number.length * size * 0.62, gap = size * 0.3, all = a + b + gap;
    this.write(name, word, x - side * (all / 2 - a / 2), y, size, a * 1.5, color);
    this.write(name + "Number", number, x + side * (all / 2 - b / 2), y, size, b * 1.6, color);
  }
  private w(k: Word): string { return WORDS[k][this.lang]; }

  private drawMenu() {
    const car = CARS[this.choice], t = this.since;
    this.put("Dim", [-400, 1000, 1880, 1700], TEX.shade, WHITE, 0.82);
    this.write("Title", this.w("title"), TITLE[0], TITLE[1], this.lang === "ar" ? 104 : 124, 1000, WHITE);
    this.write("Under", this.w("under"), UNDER[0], UNDER[1], 38, 900, this.time === "night" ? SAND : INK);
    this.put("LangPlate", [LANG[0] - LANG[2] / 2, LANG[1] - LANG[3] / 2, LANG[2], LANG[3]], TEX.pill, INK, 0.66);
    this.write("Lang", this.w("other"), LANG[0], LANG[1], 36, LANG[2] - 30);
    DAYS.forEach((d, i) => {
      const on = d === this.time, [x, y] = TIMES[i];
      this.put("Day_" + d, [x - TIME_SIZE[0] / 2, y - TIME_SIZE[1] / 2, TIME_SIZE[0], TIME_SIZE[1]], TEX.pill, on ? GOLD : INK, on ? 1 : 0.66);
      this.write("DayWord_" + d, this.w(d), x, y, 34, TIME_SIZE[0] - 20, on ? INK : SAND);
    });
    const pic = this.photo || TEX[car + "_cut"], size = (tex: Texture, W: number, H: number) => { const a = tex.getWidth() / Math.max(1, tex.getHeight()), w = Math.min(W, H * a); return [w, w / a]; };
    if (pic) {
      const [w, h] = size(pic, CAR.wide, CAR.high);
      this.put("PhotoShade", [CAR.x - w / 2 - 60, CAR.foot - h - 60, w + 120, h + 120], TEX[car + "_shade"]);
      this.put("Photo", [CAR.x - w / 2, CAR.foot - h, w, h], pic);
    }
    CARS.forEach((n, i) => {
      const x = CARDS.x + i * CARDS.step, on = i === this.choice, tex = on && this.photo ? this.photo : TEX[n + "_cut"];
      this.put("Card" + i, [x, CARDS.y, CARDS.w, CARDS.h], on ? TEX.card_on : TEX.card);
      if (tex) { const [w, h] = size(tex, 168, 104); this.put("Small" + i, [x + CARDS.w / 2 - w / 2, CARDS.y + CARDS.h / 2 - h / 2, w, h], tex); }
    });
    PAINT.forEach((c, i) => {
      const x = COLOURS.x + i * COLOURS.step, on = i === this.paint, r = COLOURS.r + (on ? 5 : 0);
      this.put("Dot" + i, [x - r, COLOURS.y - r, 2 * r, 2 * r], TEX.dot, c);
      this.put("Ring" + i, [x - r - 7, COLOURS.y - r - 7, 2 * r + 14, 2 * r + 14], TEX.ring, on ? GOLD : WHITE, on ? 1 : 0.55);
    });
    const beat = 1 + 0.015 * Math.sin(t * 5);
    this.put("Go", GO, TEX.go, WHITE, 1, beat);
    this.write("GoWord", this.w("go"), GO[0] + GO[2] / 2, GO[1] + 62, 74 * beat, 760, WHITE);
    this.write("Map", this.w("map"), 540, 1427, 20, 900, SAND, 0.75);
  }

  private drawPlay() {
    const r = this.round, c = this.car, D = this.drop, plate = (n: string, b: number[], a = 0.5) => this.put(n, [b[0], b[1] + D, b[2], b[3]], TEX[b[3] > 120 ? "plate" : "pill"], INK, a);
    plate("SpeedPlate", SPEED);
    this.write("Speed", String(Math.round(c.kmh)), SPEED[0] + 115, SPEED[1] + D + 62, 96, 220, WHITE);
    this.write("Kmh", this.w("kmh"), SPEED[0] + 115, SPEED[1] + D + 124, 30, 200, GOLD);
    plate("PointsPlate", POINTS, 0.62);
    this.write("Points", comma(r.points), POINTS[0] + 150, POINTS[1] + D + 48, 56, 280, GOLD);
    this.write("PointsWord", this.w("points"), POINTS[0] + 150, POINTS[1] + D + 124, 28, 300, WHITE);
    plate("LeftPlate", LEFT);
    const s = Math.ceil(r.left);
    this.write("Left", Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2), LEFT[0] + 75, LEFT[1] + D + 29, 38, 140, r.left < 10 ? "#FF8A6B" : WHITE);
    if (r.angle) { plate("AnglePlate", ANGLE, 0.62); this.pair("Angle", this.w("angle"), r.angle + "°", ANGLE[0] + 95, ANGLE[1] + D + 31, 34, r.angle >= 40 ? "#FF8A6B" : WHITE); }
    for (const k in PADS) { const b = PADS[k]; this.put("Pad_" + k, [b[0], b[1] - this.lift, b[2], b[3]], TEX[k + (this.held(k) ? "_on" : "")]); }
    const pad = (n: string, k: string, w: Word) => { const b = PADS[k]; this.write(n, this.w(w), b[0] + b[2] / 2, b[1] - this.lift + b[3] * 0.76, Math.min(50, b[2] * 0.26), b[2] - 14, WHITE); };
    pad("Gas", "gas", "gas"); pad("Brake", "brake", "brake"); pad("Hand", "hand", "hand");
    this.drawMini();
    const t = this.clock - this.cheer.at;
    if (t < 1.6) { // the number has a line of its own: in Arabic it would jump to the other side
      const on = clamp((1.6 - t) / 0.3), y = CHEER[1] + this.drop - 24 * t;
      this.write("Cheer", this.cheer.words, CHEER[0], y, 62 * pop(t), 1000, this.cheer.color, on);
      this.write("CheerNumber", this.cheer.more, CHEER[0], y + 78, 76 * pop(t - 0.08), 600, this.cheer.color, on);
    }
  }

  private drawMini() {
    const [x, top, r] = MINI, y = top + this.drop, c = this.car, [o, a, d] = this.world;
    this.put("MiniBack", [x - r - 8, y - r - 8, 2 * r + 16, 2 * r + 16], TEX.mini);
    this.put("Me", [x - 22, y - 25, 44, 48], TEX.me, WHITE, 1, 1, 90 - c.head * DEG);
    if (this.frame % 3 && this.minis.MiniTwo.obj.enabled) return;
    for (const [name, kind, half, color, alpha] of [["MiniTwo", 2, 2.5, "#F4E2BF", 0.65], ["MiniThree", 3, 4, GOLD, 1]] as [string, number, number, string, number][]) {
      const s = this.soup, p = this.minis[name];
      s.clear();
      const at = (X: number, Y: number) => { s.v.push(o[0] + X * a[0] + Y * d[0], o[1] + X * a[1] + Y * d[1], o[2] + X * a[2] + Y * d[2], 0.5, 0.5); return s.count - 1; };
      for (const [x0, y0, x1, y1] of small(c.x, c.y, r, 0.42, kind)) { const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = (-(y1 - y0) / l) * half, ny = ((x1 - x0) / l) * half; s.quad(at(x + x0 + nx, y + y0 + ny), at(x + x0 - nx, y + y0 - ny), at(x + x1 - nx, y + y1 - ny), at(x + x1 + nx, y + y1 + ny)); }
      p.obj.enabled = s.i.length > 0;
      if (s.i.length) { this.fill(p, s); this.tint(p, rgb(color), alpha); }
    }
  }

  /** A picture to send: the car in its paint in front of the city, the points and the best combo */
  private drawOver() {
    const r = this.round, t = this.since, R = RESULT;
    this.put("Dim", [-400, 1050, 1880, 1700], TEX.shade, WHITE, 0.8);
    this.write("Title", this.w("title"), R.word[0], R.word[1], 64, 900, WHITE);
    this.write("Result", comma(r.points * clamp(t / 0.7)), R.points[0], R.points[1], 180 * pop(t), 1000, GOLD);
    if (this.fresh) { const k = pop(t - 0.6); this.put("RecordPlate", R.record, TEX.pill, HOT, 1, k); this.write("Record", this.w("fresh"), R.record[0] + R.record[2] / 2, R.record[1] + 34, 40 * k, 300, WHITE); }
    const car = CARS[this.choice], pic = this.photo || TEX[car + "_cut"];
    if (pic) {
      const a = pic.getWidth() / Math.max(1, pic.getHeight()), w = Math.min(CAR.wide, CAR.high * a) * R.size, h = w / a, e = 60 * R.size;
      this.put("PhotoShade", [540 - w / 2 - e, R.foot - h - e, w + 2 * e, h + 2 * e], TEX[car + "_shade"]);
      this.put("Photo", [540 - w / 2, R.foot - h, w, h], pic);
    }
    const cells: [Word, string][] = [["combos", "x" + r.best], ["angles", r.widest + "°"], ["record", comma(this.record)]];
    if (this.lang === "ar") cells.reverse();
    cells.forEach(([word, number], i) => {
      const c = R.cells[i], x = c[0] + c[2] / 2;
      this.put("Cell" + i, c, TEX.plate, INK, 0.72);
      this.write("CellNumber" + i, number, x, c[1] + 50, 56, 270, WHITE);
      this.write("CellWord" + i, this.w(word), x, c[1] + 106, 30, 270, GOLD);
    });
    this.write("Dare", this.w("dare"), R.dare[0], R.dare[1], 42, 900, SAND);
    const k = pop(t - 0.8);
    this.put("Go", R.again, TEX.go, WHITE, 1, k);
    this.write("GoWord", this.w("again"), R.again[0] + R.again[2] / 2, R.again[1] + 62, 70 * k, 600, WHITE);
    this.put("CarsPlate", R.cars, TEX.garage, WHITE, 1, k);
    this.write("CarsWord", this.w("cars"), R.cars[0] + R.cars[2] / 2, R.cars[1] + R.cars[3] / 2, 40 * k, 260, SAND);
  }

  // ---------------- numbers, for testing ----------------

  private buildNumbers() {
    const o = this.makeObject(this.stageST.getSceneObject(), "Numbers");
    (o.getComponent("Component.ScreenTransform") as ScreenTransform).anchors = Rect.create(-0.95, 0.95, -0.98, -0.82);
    this.numbersLabel = o.createComponent("Component.Text") as Text;
    this.numbersLabel.size = 26;
    this.numbersLabel.setRenderOrder(this.order++);
  }

  private writeNumbers() {
    const c = this.car;
    this.numbersLabel.text = this.state.toUpperCase() + "   FPS " + Math.round(this.fps) + "  LOW " + Math.round(this.worst) + "  FULL " + (this.full ? "yes" : "no")
      + "\nX " + Math.round(c.x) + "  Y " + Math.round(c.y) + "  SLIP " + Math.round(c.slip * DEG) + "  SMOKE " + this.smoke.puffs.length
      + "\nTOUCHES " + Object.keys(this.fingers).map((k) => this.fingers[k as any] || "?").join(",") + "  PAINT " + (this.raw[CARS[this.choice] + "_body"] ? "ok" : "-") + "  JOBS " + this.jobs.length;
  }
}
