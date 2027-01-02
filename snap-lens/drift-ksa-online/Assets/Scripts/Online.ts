// Online.ts — other people in the same streets. What is sent, how the other cars move between two messages, and the session itself.
// Uses only ConnectedLensModule. Sent: where the car is, how it moves, which car and paint. The name comes from Snapchat (display name). No words, no pictures, nothing about the person.

import { wrap } from "./Drive";

/** A session has room for so many; Snapchat looks for people while there are fewer than `target` */
export const PEOPLE = { least: 2, target: 6, most: 8 };
/** Snapchat allows 350 messages in 5 seconds. We stay below that even if the messages of everybody count together. */
const MOST_A_SECOND = 56, FASTEST = 10;
/** The others are shown a little late, so there is always a message before and one after */
const LATE = 0.16, GUESS = 0.35, JUMP = 14, SILENT = 6;
const VERSION = 1;
/** seconds before every new search by itself; alone in a session for so long: a new one, for nobody may come into this one any more */
const AGAIN = [1, 2, 4, 8, 15], EMPTY = 12, PATIENCE = 90;

/** One car at one moment. t: seconds on the clock of its own phone. slide: 0..1, smoke and sound. here: false while it chooses a car */
export interface Shot { t: number; x: number; y: number; head: number; vx: number; vy: number; wheel: number; slide: number; car: number; paint: number; here: boolean; /** the last reaction, 1 to 4, and how many there were: a lost message does no harm */ kind: number; n: number; }

export function pack(s: Shot): string {
  const r = (v: number, k: number) => Math.round(v * k);
  return [VERSION, r(s.t, 1000), r(s.x, 100), r(s.y, 100), r(wrap(s.head), 1000), r(s.vx, 50), r(s.vy, 50), r(s.wheel, 50), r(s.slide, 9), s.car, s.paint, s.here ? 1 : 0, s.kind, s.n].join(",");
}
/** null for everything that is not a good message: it comes from another phone */
export function unpack(text: string, cars: number, paints: number): Shot {
  if (typeof text !== "string" || text.length > 120) return null;
  const n = text.split(",").map(Number);
  if (n.length < 14 || n[0] !== VERSION || !n.every(Number.isFinite)) return null;
  const s: Shot = { t: n[1] / 1000, x: n[2] / 100, y: n[3] / 100, head: n[4] / 1000, vx: n[5] / 50, vy: n[6] / 50, wheel: n[7] / 50, slide: n[8] / 9, car: n[9], paint: n[10], here: n[11] === 1, kind: n[12], n: n[13] };
  const good = Math.abs(s.x) < 3000 && Math.abs(s.y) < 3000 && Math.abs(s.head) < 4 && Math.hypot(s.vx, s.vy) < 60 && Math.abs(s.wheel) <= 1.01 && s.slide >= 0 && s.slide <= 1 && Number.isInteger(s.car) && s.car >= 0 && s.car < cars && Number.isInteger(s.paint) && s.paint >= 0 && s.paint < paints && Number.isInteger(s.kind) && s.kind >= 0 && s.kind <= 4;
  return good ? s : null;
}

/** Another player's car */
export class Other {
  x = 0; y = 0; head = 0; vx = 0; vy = 0; wheel = 0; slide = 0; rolled = 0; car = 0; paint = 0;
  /** it is on the street and we hear of it */
  here = false;
  /** not solid: it came just now, or it stood in our car. Solid again when there is room between the two */
  ghost = true;
  /** its last reaction; talks: we heard of it at all */
  kind = 0; n = 0; talks = false;
  private shots: Shot[] = [];
  private gap = Infinity; // its clock and ours
  private gaps: number[] = [];
  private heard = -99;
  constructor(public id: string, public name: string) { }
  take(s: Shot, now: number) {
    const last = this.shots[this.shots.length - 1];
    if (last && s.t <= last.t) { if (last.t - s.t < 5) return; this.shots = []; this.gaps = []; this.gap = Infinity; } // an old message; or its lens began anew
    this.gaps.push(now - s.t);
    if (this.gaps.length > 10) this.gaps.shift();
    const best = Math.min(...this.gaps), more = best - this.gap; // the quickest of the last messages tells it best
    this.gap = !(more > 0) || more > 0.5 ? best : this.gap + more * 0.15; // its clock stood still, or the way got longer: follow, a small step without a jerk
    this.heard = now;
    this.kind = s.kind; this.n = s.n; this.talks = true;
    this.shots.push(s);
    if (this.shots.length > 12) this.shots.shift();
  }
  step(dt: number, now: number) {
    const q = this.shots, was = this.here;
    if (!q.length || now - this.heard > SILENT) { this.here = false; return; }
    const t = now - this.gap - LATE;
    while (q.length > 2 && q[1].t <= t) q.shift();
    let a = q[0], b = q[1], x: number, y: number;
    if (b && t >= b.t) { a = b; b = null; }
    if (b && Math.hypot(b.x - a.x, b.y - a.y) > JUMP + 60 * Math.max(0, b.t - a.t)) { a = b; b = null; } // it began again somewhere else
    if (b) {
      const T = b.t - a.t, u = Math.max(0, Math.min(1, (t - a.t) / T)), u2 = u * u, u3 = u2 * u, A = 2 * u3 - 3 * u2 + 1, B = (u3 - 2 * u2 + u) * T, C = 3 * u2 - 2 * u3, D = (u3 - u2) * T;
      if (T > 0.6) { x = a.x + (b.x - a.x) * u; y = a.y + (b.y - a.y) * u; } else { x = A * a.x + B * a.vx + C * b.x + D * b.vx; y = A * a.y + B * a.vy + C * b.y + D * b.vy; }
      this.head = a.head + wrap(b.head - a.head) * u; this.vx = a.vx + (b.vx - a.vx) * u; this.vy = a.vy + (b.vy - a.vy) * u; this.wheel = a.wheel + (b.wheel - a.wheel) * u;
    } else {
      const u = Math.max(0, Math.min(GUESS, t - a.t)); // nothing newer: a little further on the same way, then it waits
      x = a.x + a.vx * u; y = a.y + a.vy * u; this.head = a.head; this.wheel = a.wheel; const on = t - a.t < GUESS ? 1 : 0; this.vx = a.vx * on; this.vy = a.vy * on;
    }
    this.here = a.here;
    if (!was || Math.hypot(x - this.x, y - this.y) > JUMP) this.ghost = true;
    this.x = x; this.y = y; this.slide = b || t - a.t < GUESS ? a.slide : 0; this.car = a.car; this.paint = a.paint;
    this.rolled += (this.vx * Math.cos(this.head) + this.vy * Math.sin(this.head)) * dt;
  }
}

/** off: not possible here. search: Snapchat asks the player and looks for people. on: with people. alone: nobody, or the player said no; a button looks again */
export type State = "off" | "search" | "on" | "alone";
export interface News { /** we are in: our place among those who are there */ joined(place: number): void; came(o: Other): void; }

export class Party {
  state: State = "off";
  me = "";
  /** for the test lines */
  sent = 0; got = 0; note = "";
  readonly others: { [id: string]: Other } = {};
  private session: MultiplayerSession = null;
  private mine = ""; // our id
  private gone: { [id: string]: boolean } = {}; // who left: a message that comes after that does not bring it back
  private due = 0;
  private still = 0;
  private turn = 0; // callbacks of a session we left are not heard
  private tries = 0; // searches by itself since there were people
  private wait = 0; // seconds to the next one
  private asked = 0; // seconds since this search began
  private empty = 0; // seconds alone in a session
  /** direct: for two previews of Lens Studio when there is no matchmaking there */
  constructor(private module: ConnectedLensModule, private news: News, private limits: number[], private clock: () => number, private direct = false) { }
  get list(): Other[] { return Object.keys(this.others).map((k) => this.others[k]); }
  get count(): number { return Object.keys(this.others).length; }

  /** Something new to tell: do not wait */
  soon() { this.due = 0; }

  /** Looks for people. The player drives meanwhile. */
  find() {
    if (!this.module || this.state === "search") return;
    this.tries = 0;
    this.seek();
  }
  private seek() {
    this.wait = this.empty = this.asked = 0;
    this.leave();
    this.state = "search";
    const turn = ++this.turn;
    try {
      this.module.getMultiplayerSupportInfo((i) => { if (turn === this.turn) this.open(turn, i.matchmakingAvailability === ConnectedLensModule.MatchmakingAvailability.Supported); });
    } catch (e) { this.fail("support: " + e, "off"); }
  }

  private open(turn: number, random: boolean) {
    if (!random && !this.direct) { this.fail("no matchmaking here", "off"); return; }
    try {
      const o = ConnectedLensSessionOptions.create(), ok = () => turn === this.turn;
      if (random) { const c = ConnectedLensModule.MatchmakingConfig.create(PEOPLE.least, PEOPLE.most, PEOPLE.target); try { c.lobbyMode = ConnectedLensModule.MatchmakingConfig.LobbyMode.Open; } catch (e) { /* an older Snapchat: nobody comes later */ } o.matchmakingConfig = c; }
      o.onConnected = (s, info) => {
        if (!ok()) { try { this.module.leaveSession(s); } catch (e) { /* an older Snapchat */ } return; } // a search we gave up: do not stand there as a ghost
        this.session = s; this.state = "on";
        const l = info.localUserInfo; this.mine = this.key(l); this.me = clean(l.displayName);
        const all = s.activeUsersInfo.slice(); if (!all.some((u) => this.key(u) === this.mine)) all.push(l);
        all.sort((a, b) => a.joinServerTimeMilliseconds - b.joinServerTimeMilliseconds || (this.key(a) < this.key(b) ? -1 : 1)); // everybody gets the same order
        for (const u of all) this.add(u);
        this.due = 0;
        this.news.joined(Math.max(0, all.findIndex((u) => this.key(u) === this.mine)));
      };
      o.onUserJoinedSession = (s, u) => { if (ok()) { delete this.gone[this.key(u)]; const n = this.add(u); this.due = 0; if (n) this.news.came(n); } };
      o.onUserLeftSession = (s, u) => { if (ok()) { delete this.others[this.key(u)]; this.gone[this.key(u)] = true; } };
      o.onMessageReceived = (s, id, text, u) => {
        if (!ok() || !u || this.key(u) === this.mine || this.gone[this.key(u)]) return;
        this.got++;
        const shot = unpack(text, this.limits[0], this.limits[1]);
        if (shot) { this.add(u); this.others[this.key(u)].take(shot, this.clock()); }
      };
      o.onDisconnected = (s, why) => { if (ok()) this.lost("disconnected: " + why); };
      o.onError = (s, code, why) => { if (ok()) { this.note = code + " " + why; if (this.state === "search") this.lost(this.note); } };
      this.module.createSession(o);
    } catch (e) { this.lost("session: " + e); }
  }

  private key(u: ConnectedLensModule.UserInfo): string { return u.connectionId || u.userId; }
  private add(u: ConnectedLensModule.UserInfo): Other {
    const k = this.key(u);
    if (k === this.mine || this.others[k]) return null;
    return (this.others[k] = new Other(k, clean(u.displayName)));
  }
  private fail(why: string, to: State) { this.note = why; this.turn++; this.forget(); this.state = to; print("DriftKSA online: " + why); }
  /** Nobody in time, or the line broke: Snapchat's first try often ends so. Look again by itself a few times, then by the button. Only after what may pass by itself: the player who said no is not asked again. */
  private lost(why: string) {
    const passes = /time|internal|disconnect|network|no answer/i.test(why) && !/reject|declin|denied|cancel/i.test(why);
    this.fail(why, !passes || this.tries >= AGAIN.length ? "alone" : "search");
    if (this.state === "search") this.wait = AGAIN[this.tries++];
  }
  private forget() { this.session = null; this.mine = ""; this.gone = {}; for (const k in this.others) delete this.others[k]; }
  private leave() { const s = this.session; this.turn++; this.forget(); if (s) try { this.module.leaveSession(s); } catch (e) { /* an older Snapchat */ } }

  /** Every frame: tells the others where we are, and moves their cars. */
  step(dt: number, shot: () => Shot) {
    const now = this.clock();
    for (const k in this.others) this.others[k].step(dt, now);
    if (this.wait > 0 && (this.wait -= dt) <= 0) this.seek();
    else if (this.state === "search" && this.wait <= 0 && (this.asked += dt) > PATIENCE) this.lost("no answer");
    if (this.state === "on") {
      if (this.count) this.tries = this.empty = 0;
      else if ((this.empty += dt) > EMPTY && this.tries < AGAIN.length) { this.tries++; this.seek(); }
    }
    if (this.state !== "on" || !this.count) return;
    this.due -= dt;
    if (this.due > 0) return;
    const s = shot(), moves = s.here && (Math.hypot(s.vx, s.vy) > 0.05 || s.slide > 0);
    this.still = moves ? 0 : this.still + 1;
    this.due = this.still > 3 ? 1 : 1 / Math.min(FASTEST, MOST_A_SECOND / (this.count + 1)); // a car that stands needs no more than one a second
    try { this.session.sendMessageWithTimeout(pack(s), 300); this.sent++; } catch (e) { this.note = "send: " + e; }
  }
}

/** The name as Snapchat gives it: one line, not too long */
export function clean(name: string): string {
  const s = Array.from(String(name || "").replace(/[\u0000-\u001f\u007f\u200b\u202a-\u202e\u2060-\u206f\ufeff]/g, " ").replace(/\s+/g, " ").trim());
  return s.length > 18 ? s.slice(0, 17).join("") + "…" : s.join("");
}
