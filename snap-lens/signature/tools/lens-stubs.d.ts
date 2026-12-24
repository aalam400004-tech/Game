// Minimal stand-ins for the Lens Studio API, only so `tsc` can check our scripts outside Lens Studio.
// Lens Studio uses its own real typings (StudioLib.d.ts); this file is NOT imported there.
// Every name here is one SignMyName.ts uses; see README "مصادر الـ API" for where each one is confirmed.
declare function component(target: any): any;
declare function input(target: any, key?: string): any;
declare function hint(s: string): (target: any, key: string) => void;
declare function print(s: any): void;
declare function getTime(): number;
declare function requireAsset(path: string): Asset;
declare class Asset {}
declare class Texture extends Asset { control: any; }
declare enum TextureFormat { RGBA8Unorm }
declare class ProceduralTextureProvider {
  static createWithFormat(w: number, h: number, f: TextureFormat): Texture;
  setPixels(x: number, y: number, w: number, h: number, data: Uint8Array): void;
}
declare class AudioTrackAsset extends Asset {}
declare class vec2 { x: number; y: number; }
declare class vec3 { constructor(x: number, y: number, z: number); x: number; y: number; z: number; distance(o: vec3): number; }
declare class vec4 { constructor(r: number, g: number, b: number, a: number); }
declare class quat { static angleAxis(angle: number, axis: vec3): quat; }
declare class mat4 { multiplyPoint(p: vec3): vec3; }
declare class Material { clone(): Material; mainPass: any; }
declare class Rect { static create(l: number, r: number, b: number, t: number): Rect; }
declare class SceneEvent { bind(cb: (e: any) => void): void; }
declare class TapEvent extends SceneEvent { getTapPosition(): vec2; }
declare class Transform { getWorldTransform(): mat4; getWorldPosition(): vec3; }
declare class SceneObject {
  layer: any; enabled: boolean; setParent(p: SceneObject): void; getParent(): SceneObject;
  getComponent(t: string): any; createComponent(t: string): any; getTransform(): Transform;
}
declare class Component { enabled: boolean; getSceneObject(): SceneObject; }
declare class ScreenTransform extends Component { anchors: Rect; offsets: Rect; rotation: quat; }
declare class Camera extends Component { aspect: number; worldSpaceToScreenSpace(p: vec3): vec2; }
declare class Image extends Component { getRenderOrder(): number; setRenderOrder(n: number): void; mainMaterial: Material; mainPass: any; }
declare class AudioComponent extends Component {
  audioTrack: AudioTrackAsset; volume: number; playbackMode: any;
  play(loops: number): void; stop(fade: boolean): void; isPlaying(): boolean;
}
declare const Audio: { PlaybackMode: { LowLatency: any; Single: any; LowPower: any } };
declare class BaseScriptComponent { createEvent(name: string): SceneEvent; getSceneObject(): SceneObject; }
declare const global: {
  scene: { createSceneObject(n: string): SceneObject };
  touchSystem: { touchBlocking: boolean; enableTouchBlockingException(type: string, on: boolean): void };
};
declare class Font {}
declare class Text extends Component {
  text: string; font: Font; size: number; textFill: { color: vec4 }; outlineSettings: { enabled: boolean; size: number; fill: { color: vec4 } };
  horizontalAlignment: any; verticalAlignment: any; horizontalOverflow: any; verticalOverflow: any;
  setRenderOrder(n: number): void;
}
declare enum HorizontalAlignment { Left, Center, Right }
declare const VerticalAlignment: { Center: any };
declare const HorizontalOverflow: { Wrap: any };
declare const VerticalOverflow: { Shrink: any };
