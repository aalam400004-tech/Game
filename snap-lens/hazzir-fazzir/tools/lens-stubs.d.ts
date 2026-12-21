// Minimal stand-ins for the Lens Studio API, only so `tsc` can check our scripts outside Lens Studio.
// Lens Studio uses its own real typings; this file is NOT imported there.
// Every name here is one HazzirFazzir.ts uses; see README "مصادر الـ API" for where each one is confirmed.
declare function component(target: any): any;
declare function input(target: any, key?: string): any;
declare function hint(s: string): (target: any, key: string) => void;
declare function print(s: any): void;
declare function getTime(): number;
declare function requireAsset(path: string): Asset;
declare class Asset {}
declare class Texture extends Asset {}
declare class Font extends Asset {}
declare class AudioTrackAsset extends Asset {}
declare class vec2 { x: number; y: number; }
declare class vec3 { constructor(x: number, y: number, z: number); }
declare class vec4 { constructor(r: number, g: number, b: number, a: number); }
declare class Material { clone(): Material; mainPass: any; }
declare class Rect { static create(l: number, r: number, b: number, t: number): Rect; }
declare class SceneEvent { bind(cb: (e: any) => void): void; }
declare class TapEvent extends SceneEvent { getTapPosition(): vec2; }
declare class SceneObject {
  layer: any; enabled: boolean; setParent(p: SceneObject): void; getParent(): SceneObject;
  getComponent(t: string): any; createComponent(t: string): any;
}
declare class Component { enabled: boolean; getSceneObject(): SceneObject; }
declare class ScreenTransform extends Component { anchors: Rect; offsets: Rect; scale: vec3; }
declare class Camera extends Component { aspect: number; }
declare class Image extends Component { getRenderOrder(): number; setRenderOrder(n: number): void; mainMaterial: Material; mainPass: any; }
declare class Text extends Component {
  text: string; font: Font; size: number; textFill: { color: vec4 };
  horizontalAlignment: any; verticalAlignment: any; horizontalOverflow: any; verticalOverflow: any;
  setRenderOrder(n: number): void;
}
declare const HorizontalAlignment: { Left: any; Center: any; Right: any };
declare const VerticalAlignment: { Top: any; Center: any; Bottom: any };
declare const HorizontalOverflow: { Wrap: any };
declare const VerticalOverflow: { Shrink: any };
declare class AudioComponent extends Component {
  audioTrack: AudioTrackAsset; volume: number; playbackMode: any;
  play(loops: number): void; stop(fade: boolean): void; isPlaying(): boolean;
}
declare const Audio: { PlaybackMode: { LowLatency: any } };
declare class BaseScriptComponent { createEvent(name: string): SceneEvent; getSceneObject(): SceneObject; }
declare const global: { scene: { createSceneObject(n: string): SceneObject } };
