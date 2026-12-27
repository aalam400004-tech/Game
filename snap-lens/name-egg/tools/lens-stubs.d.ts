// Minimal stand-ins for the Lens Studio API, only so `tsc` can check our scripts outside Lens Studio.
// Lens Studio uses its own real typings (StudioLib.d.ts); this file is NOT imported there.
// Every name here is one NameEgg.ts uses; see README "مصادر الـ API" for where each one is confirmed.
declare function component(target: any): any;
declare function input(target: any, key?: string): any;
declare function allowUndefined(target: any, key: string): void;
declare function hint(s: string): (target: any, key: string) => void;
declare function print(s: any): void;
declare function getTime(): number;
declare function requireAsset(path: string): Asset;
declare class Asset {}
declare class TextureProvider {}
declare class Texture extends Asset { getWidth(): number; getHeight(): number; control: TextureProvider; copyFrame(): Texture; }
declare class TouchStartEvent { getTouchPosition(): vec2; getTouchId(): number; }
declare class TouchMoveEvent extends TouchStartEvent {}
declare class TouchEndEvent extends TouchStartEvent {}
declare class AudioTrackAsset extends Asset {}
declare class vec2 { constructor(x: number, y: number); x: number; y: number; }
declare class vec3 { constructor(x: number, y: number, z: number); x: number; y: number; z: number; distance(v: vec3): number; }
declare class vec4 { constructor(r: number, g: number, b: number, a: number); }
declare class quat { static angleAxis(angle: number, axis: vec3): quat; }
declare class Material { clone(): Material; mainPass: any; }
declare class Rect { static create(l: number, r: number, b: number, t: number): Rect; }
declare class SceneEvent { faceIndex: number; bind(cb: (e: any) => void): void; }
declare class SceneObject {
  layer: any; enabled: boolean; setParent(p: SceneObject): void; getParent(): SceneObject;
  getComponent(t: string): any; createComponent(t: string): any; getTransform(): Transform;
  getChildrenCount(): number; getChild(i: number): SceneObject;
}
declare class Component { enabled: boolean; getSceneObject(): SceneObject; getTransform(): Transform; }
declare class ScreenTransform extends Component { anchors: Rect; offsets: Rect; rotation: quat; localPointToScreenPoint(p: vec2): vec2; }
declare class ObjectTracking extends Component { isTracking(): boolean; }
declare class Font extends Asset {}
declare const HorizontalAlignment: any, VerticalAlignment: any, HorizontalOverflow: any, VerticalOverflow: any;
declare class Camera extends Component { aspect: number; screenSpaceToWorldSpace(p: vec2, depth: number): vec3; }
declare class Head extends Component { faceIndex: number; onLandmarksUpdate: { add(cb: (points: vec2[]) => void): any }; }
declare class mat4 { multiplyPoint(p: vec3): vec3; }
declare class Transform { getInvertedWorldTransform(): mat4; getWorldPosition(): vec3; setWorldPosition(p: vec3): void; }
declare class Image extends Component { getRenderOrder(): number; setRenderOrder(n: number): void; mainMaterial: Material; mainPass: any; }
declare class Text extends Component { text: string; size: number; font: Font; textFill: any; horizontalAlignment: any; verticalAlignment: any; horizontalOverflow: any; verticalOverflow: any; setRenderOrder(n: number): void; }
declare class AudioComponent extends Component {
  audioTrack: AudioTrackAsset; volume: number; position: number; playbackMode: any;
  play(loops: number): void; stop(fade: boolean): void; isPlaying(): boolean;
}
declare const Audio: { PlaybackMode: { LowLatency: any; Single: any; LowPower: any } };
// its own members too: a private one of ours with the same name does not compile in Lens Studio
declare class BaseScriptComponent extends Component { name: string; uniqueIdentifier: string; sceneObject: SceneObject; destroy(): void; getTypeName(): string; isSame(o: any): boolean; isOfType(t: string): boolean; createEvent(name: string): SceneEvent; getSceneObject(): SceneObject; }
declare const global: {
  touchSystem: { touchBlocking: boolean; enableTouchBlockingException(type: string, on: boolean): void };
  scene: { createSceneObject(n: string): SceneObject };
};
