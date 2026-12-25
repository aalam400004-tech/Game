// Minimal stand-ins for the Lens Studio API, only so `tsc` can check our scripts outside Lens Studio.
// Lens Studio uses its own real typings (StudioLib.d.ts); this file is NOT imported there.
// Every name here is one DoodleWalks.ts uses; see README "مصادر الـ API" for where each one is confirmed.
declare function component(target: any): any;
declare function input(target: any, key?: string): any;
declare function hint(s: string): (target: any, key: string) => void;
declare function print(s: any): void;
declare function getTime(): number;
declare function requireAsset(path: string): Asset;
declare class Asset {}
declare class TextureProvider {}
declare class Texture extends Asset { getWidth(): number; getHeight(): number; control: TextureProvider; copyFrame(): Texture; }
declare class ProceduralTextureProvider extends TextureProvider {
  static createWithFormat(w: number, h: number, f: TextureFormat): Texture;
  setPixels(x: number, y: number, w: number, h: number, data: Uint8Array): void;
}
declare enum TextureFormat { RGBA8Unorm }
declare class TouchMoveEvent extends TouchStartEvent {}
declare class TouchEndEvent extends TouchStartEvent {}
declare class TouchStartEvent extends SceneEvent { getTouchId(): number; getTouchPosition(): vec2; }
declare class AudioTrackAsset extends Asset {}
declare class vec2 { constructor(x: number, y: number); x: number; y: number; }
declare class vec3 { constructor(x: number, y: number, z: number); x: number; y: number; z: number; }
declare class vec4 { constructor(r: number, g: number, b: number, a: number); }
declare class quat { static angleAxis(angle: number, axis: vec3): quat; }
declare class Material { clone(): Material; mainPass: any; }
declare class Rect { static create(l: number, r: number, b: number, t: number): Rect; }
declare class SceneEvent { bind(cb: (e: any) => void): void; }
declare class SceneObject {
  layer: any; enabled: boolean; setParent(p: SceneObject): void; getParent(): SceneObject;
  getComponent(t: string): any; createComponent(t: string): any; getTransform(): Transform;
}
declare class Component { enabled: boolean; getSceneObject(): SceneObject; }
declare class ScreenTransform extends Component { anchors: Rect; offsets: Rect; rotation: quat; }
declare class Camera extends Component { aspect: number; worldSpaceToScreenSpace(p: vec3): vec2; }
declare class Head extends Component { onLandmarksUpdate: { add(cb: (points: vec2[]) => void): any }; }
declare class mat4 { multiplyPoint(p: vec3): vec3; }
declare class Transform { getWorldTransform(): mat4; }
declare class TouchStartEvent extends SceneEvent { getTouchId(): number; getTouchPosition(): vec2; }
declare class Image extends Component { getRenderOrder(): number; setRenderOrder(n: number): void; mainMaterial: Material; mainPass: any; }
declare class AudioComponent extends Component {
  audioTrack: AudioTrackAsset; volume: number; position: number; playbackMode: any;
  play(loops: number): void; stop(fade: boolean): void; isPlaying(): boolean;
}
declare const Audio: { PlaybackMode: { LowLatency: any; Single: any; LowPower: any } };
declare class BaseScriptComponent { createEvent(name: string): SceneEvent; getSceneObject(): SceneObject; }
declare const global: {
  scene: { createSceneObject(n: string): SceneObject };
  touchSystem: { touchBlocking: boolean; enableTouchBlockingException(type: string, on: boolean): void };
};
