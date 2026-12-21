// Minimal stand-ins for the Lens Studio API, only so `tsc` can check our scripts
// outside Lens Studio. Lens Studio uses its own real typings; this file is not imported there.
declare function component(target: any): any;
declare function input(target: any, key?: string): any;
declare function hint(s: string): (target: any, key: string) => void;
declare function print(s: any): void;
declare function getTime(): number;
declare class vec2 { x: number; y: number; }
declare class vec4 { constructor(r: number, g: number, b: number, a: number); }
declare class vec3 { constructor(x: number, y: number, z: number); }
declare class Texture {}
declare class Material { clone(): Material; mainPass: any; }
declare class Rect { static create(l: number, r: number, b: number, t: number): Rect; }
declare class Font {}
declare class SceneEvent { bind(cb: (e: any) => void): void; }
declare class TapEvent extends SceneEvent { getTapPosition(): vec2; }
declare class Component { getSceneObject(): SceneObject; }
declare class SceneObject {
  layer: any; enabled: boolean; setParent(p: SceneObject): void; getParent(): SceneObject;
  getComponent(t: string): any; createComponent(t: string): any;
}
declare class ScreenTransform extends Component { anchors: Rect; offsets: Rect; scale: vec3; containsScreenPoint(p: vec2): boolean; }
declare class Camera extends Component { aspect: number; }
declare class Image extends Component { getRenderOrder(): number; setRenderOrder(n: number): void; mainMaterial: Material; mainPass: any; }
declare class Text extends Component {
  text: string; font: Font; size: number; textFill: { color: vec4 }; backgroundSettings: any;
  horizontalAlignment: any; verticalAlignment: any; horizontalOverflow: any; verticalOverflow: any;
  setRenderOrder(n: number): void;
}
declare const HorizontalAlignment: { Left: any; Center: any; Right: any };
declare const VerticalAlignment: { Top: any; Center: any; Bottom: any };
declare const HorizontalOverflow: { Wrap: any };
declare const VerticalOverflow: { Shrink: any };
declare const TextInputSystem: any;
declare class BaseScriptComponent { createEvent(name: string): SceneEvent; }
declare const global: { scene: { createSceneObject(n: string): SceneObject }; userContextSystem: any; textInputSystem: any };
