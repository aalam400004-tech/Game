// Minimal stand-ins for the Lens Studio API, only so `tsc` can check our scripts outside Lens Studio.
// Lens Studio uses its own real typings (StudioLib.d.ts); this file is NOT imported there.
// Every name here is one DriftKSA.ts uses; see README "مصادر الـ API" for where each one is confirmed.
declare function component(target: any): any;
declare function input(target: any, key?: string): any;
declare function allowUndefined(target: any, key: string): void;
declare function hint(s: string): (target: any, key: string) => void;
declare function print(s: any): void;
declare function getTime(): number;
declare function require(name: string): any;
declare function requireAsset(path: string): Asset;
declare class Asset {}
declare class TextureProvider {}
declare class Texture extends Asset { getWidth(): number; getHeight(): number; control: TextureProvider; }
declare class ProceduralTextureProvider extends TextureProvider {
  static createWithFormat(w: number, h: number, f: TextureFormat): Texture; static createFromTexture(t: Texture): Texture;
  setPixels(x: number, y: number, w: number, h: number, data: Uint8Array): void; getPixels(x: number, y: number, w: number, h: number, data: Uint8Array): void;
}
declare enum TextureFormat { RGBA8Unorm }
declare class TouchStartEvent { getTouchPosition(): vec2; getTouchId(): number; }
declare class TouchMoveEvent { getTouchPosition(): vec2; getTouchId(): number; }
declare class TouchEndEvent { getTouchPosition(): vec2; getTouchId(): number; }
declare class NamedValues { names: string[]; values: Float32Array; }
declare class FaceRenderObjectProvider { onExpressionWeightsUpdate: { add(cb: (w: NamedValues) => void): any }; }
declare class RenderMesh extends Asset { control: any; }
declare class RenderMeshVisual extends Component { mesh: RenderMesh; mainMaterial: Material; mainPass: any; setRenderOrder(n: number): void; }
declare enum MeshTopology { Triangles }
declare enum MeshIndexType { UInt16 }
declare class MeshBuilder {
  constructor(layout: any[]); topology: MeshTopology; indexType: MeshIndexType; getMesh(): RenderMesh; updateMesh(): void;
  appendVerticesInterleaved(v: number[]): void; appendIndices(i: number[]): void; eraseVertices(from: number, to: number): void; eraseIndices(from: number, to: number): void;
  getVerticesCount(): number; getIndicesCount(): number;
}
declare class AudioTrackAsset extends Asset {}
declare class vec2 { constructor(x: number, y: number); x: number; y: number; }
declare class vec3 { constructor(x: number, y: number, z: number); x: number; y: number; z: number; distance(v: vec3): number; }
declare class vec4 { constructor(r: number, g: number, b: number, a: number); }
declare class quat { static angleAxis(angle: number, axis: vec3): quat; multiply(q: quat): quat; }
declare class Material { clone(): Material; mainPass: any; }
declare class Rect { static create(l: number, r: number, b: number, t: number): Rect; }
declare class SceneEvent { faceIndex: number; bind(cb: (e: any) => void): void; }
declare class SceneObject {
  layer: any; enabled: boolean; setParent(p: SceneObject): void; getParent(): SceneObject;
  getComponent(t: string): any; createComponent(t: string): any; getTransform(): Transform;
  getChildrenCount(): number; getChild(i: number): SceneObject;
}
declare class Component { enabled: boolean; getSceneObject(): SceneObject; getTransform(): Transform; }
declare class ScreenTransform extends Component { anchors: Rect; offsets: Rect; rotation: quat; localPointToWorldPoint(p: vec2): vec3; }
declare class LayerSet { static makeUnique(): LayerSet; }
declare class Font extends Asset {}
declare const HorizontalAlignment: any, VerticalAlignment: any, HorizontalOverflow: any, VerticalOverflow: any;
declare namespace Camera { enum Type { Perspective, Orthographic } enum DeviceProperty { None } }
declare class Camera extends Component { aspect: number; fov: number; enableClearDepth: boolean; devicePropertyUsage: any; type: any; size: number; near: number; far: number; renderTarget: Texture; enableClearColor: boolean; renderLayer: LayerSet; renderOrder: number; maskTexture: Texture; screenSpaceToWorldSpace(p: vec2, depth: number): vec3; }
declare class Head extends Component { faceIndex: number; onLandmarksUpdate: { add(cb: (points: vec2[]) => void): any }; }
declare class mat4 { multiplyPoint(p: vec3): vec3; }
declare class Transform { getInvertedWorldTransform(): mat4; getWorldPosition(): vec3; setWorldPosition(p: vec3): void; getWorldRotation(): quat; setLocalPosition(p: vec3): void; setLocalRotation(q: quat): void; setWorldRotation(q: quat): void; }
declare class Image extends Component { getRenderOrder(): number; setRenderOrder(n: number): void; mainMaterial: Material; mainPass: any; }
declare class Text extends Component { outlineSettings: { enabled: boolean; size: number; fill: { color: vec4 } }; text: string; size: number; font: Font; textFill: any; horizontalAlignment: any; verticalAlignment: any; horizontalOverflow: any; verticalOverflow: any; setRenderOrder(n: number): void; }
declare class AudioComponent extends Component {
  audioTrack: AudioTrackAsset; volume: number; position: number; playbackMode: any;
  play(loops: number): void; stop(fade: boolean): void; isPlaying(): boolean;
}
declare const Audio: { PlaybackMode: { LowLatency: any; Single: any; LowPower: any } };
// its own members too: a private one of ours with the same name does not compile in Lens Studio
declare class BaseScriptComponent extends Component { name: string; uniqueIdentifier: string; sceneObject: SceneObject; destroy(): void; getTypeName(): string; isSame(o: any): boolean; isOfType(t: string): boolean; createEvent(name: string): SceneEvent; getSceneObject(): SceneObject; }
declare const global: {
  persistentStorageSystem: { store: { getInt(key: string): number; putInt(key: string, value: number): void; getString(key: string): string; putString(key: string, value: string): void } };
  touchSystem: { touchBlocking: boolean; enableTouchBlockingException(type: string, on: boolean): void };
  scene: { createSceneObject(n: string): SceneObject };
};
declare class MultiplayerSession { activeUsersInfo: ConnectedLensModule.UserInfo[]; sendMessageWithTimeout(message: string, timeoutMs: number): void; }
declare class ConnectedLensSessionOptions { static create(): ConnectedLensSessionOptions; matchmakingConfig: ConnectedLensModule.MatchmakingConfig;
  onConnected: (s: MultiplayerSession, info: { localUserInfo: ConnectedLensModule.UserInfo }) => void; onDisconnected: (s: MultiplayerSession, why: string) => void; onError: (s: MultiplayerSession, code: string, why: string) => void;
  onMessageReceived: (s: MultiplayerSession, id: string, text: string, from: ConnectedLensModule.UserInfo) => void; onUserJoinedSession: (s: MultiplayerSession, u: ConnectedLensModule.UserInfo) => void; onUserLeftSession: (s: MultiplayerSession, u: ConnectedLensModule.UserInfo) => void; }
declare class ConnectedLensModule extends Asset { createSession(o: ConnectedLensSessionOptions): void; leaveSession(s?: MultiplayerSession): void; getMultiplayerSupportInfo(cb: (i: { matchmakingAvailability: ConnectedLensModule.MatchmakingAvailability }) => void): void; }
declare namespace ConnectedLensModule { interface UserInfo { userId: string; connectionId: string; displayName: string; joinServerTimeMilliseconds: number; } enum MatchmakingAvailability { Supported, NotSupportedLensEntryPoint, ClientUnavailable }
  class MatchmakingConfig { static create(min: number, max: number, target?: number): MatchmakingConfig; lobbyMode: MatchmakingConfig.LobbyMode; } namespace MatchmakingConfig { enum LobbyMode { Unset, Open } } }
