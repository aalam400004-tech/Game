'use strict';
/* ================= core: helpers, storage, audio, fx, view ================= */
const $ = (s, r) => (r || document).querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const sum = (a) => a.reduce((x, y) => x + y, 0);
const TAU = Math.PI * 2;
const GAMES = [];
const byId = (id) => GAMES.find((g) => g.id === id) || null;
const rs = getComputedStyle(document.documentElement);
const tok = (n) => rs.getPropertyValue(n).trim();
const C = { water: tok('--water'), waterDeep: tok('--water-deep'), cap: tok('--cap'), ink: tok('--ink'), sun: tok('--sun'), ok: tok('--ok') };
const reduceMotion = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const clean = (s, n) => String(s == null ? '' : s)
  .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '').trim().slice(0, n);

function rr(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function disc(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); }
function el(tag, props, ...kids) {
  const e = document.createElement(tag);
  if (props) for (const k in props) {
    const v = props[k];
    if (v === false || v == null) continue;
    if (k === 'class') e.className = v;
    else if (k === 'on') { for (const ev in v) e.addEventListener(ev, v[ev]); }
    else if (k === 'value') e.value = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c instanceof Node ? c : String(c));
  return e;
}

/* ---------- storage ---------- */
const rawGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const rawSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const PREF = { assist: rawGet('bf-assist') !== '0', sound: rawGet('bf-sound') !== '0', nick: rawGet('bf-nick') || '' };
let WAL = {};
function loadWallets() {
  try { WAL = JSON.parse(rawGet('bf2-w') || 'null') || null; } catch (e) { WAL = null; }
  if (!WAL) {
    WAL = {};
    let old = {}; try { old = JSON.parse(rawGet('bf-wallet') || '{}') || {}; } catch (e) {}
    WAL.bottle = { coins: +old.coins || 0, own: Array.isArray(old.own) ? old.own : [0], use: +old.use || 0, best: +rawGet('bf-best') || 0, plays: 0 };
  }
}
loadWallets();
function wal(id) {
  const w = WAL[id] || (WAL[id] = {});
  if (!Number.isFinite(w.coins)) w.coins = 0;
  if (!Array.isArray(w.own) || !w.own.length) w.own = [0];
  if (!Number.isFinite(w.use)) w.use = 0;
  if (!Number.isFinite(w.best)) w.best = 0;
  if (!Number.isFinite(w.plays)) w.plays = 0;
  return w;
}
const saveWallets = () => rawSet('bf2-w', JSON.stringify(WAL));
const totalPlays = () => GAMES.reduce((s, g) => s + wal(g.id).plays, 0);
const LEVEL_STEP = 20;

/* ---------- audio ---------- */
let AC = null, NB = null;
function audio() {
  if (!PREF.sound) return null;
  try {
    if (!AC) {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      NB = AC.createBuffer(1, AC.sampleRate * 0.5, AC.sampleRate);
      const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (AC.state === 'suspended') AC.resume();
  } catch (e) { return null; }
  return AC;
}
function tone(f, t0, dur, type, gain, f2) {
  const ac = audio(); if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + t0;
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.03);
}
function whoosh() {
  const ac = audio(); if (!ac) return;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
  s.buffer = NB; f.type = 'bandpass'; f.Q.value = 1.2;
  f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(2600, t + 0.32);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
  s.connect(f); f.connect(g); g.connect(ac.destination); s.start(t); s.stop(t + 0.4);
}
const sfx = {
  whoosh,
  thud: (v) => tone(150, 0, 0.16, 'sine', Math.min(0.4, v / 2200), 55),
  tick: (v) => tone(900 + Math.random() * 300, 0, 0.05, 'square', Math.min(0.08, v / 6000)),
  clack: (v) => tone(420, 0, 0.06, 'triangle', Math.min(0.2, v / 2000), 220),
  win: () => { tone(660, 0, 0.16, 'triangle', 0.16); tone(880, 0.09, 0.16, 'triangle', 0.16); tone(1320, 0.18, 0.3, 'triangle', 0.14); },
  fail: () => tone(240, 0, 0.32, 'sawtooth', 0.05, 110)
};

/* ---------- view (world <-> screen) ---------- */
const cv = $('#c'), ctx = cv.getContext('2d');
const View = { w: 400, h: 700, dpr: 1, scale: 1, ox: 0, LW: 720, LH: 470, portrait: false };
View.screen = (c) => c.setTransform(View.dpr, 0, 0, View.dpr, 0, 0);
View.world = (c, sx, sy) => c.setTransform(View.dpr * View.scale, 0, 0, View.dpr * View.scale, View.dpr * (View.ox + (sx || 0)), View.dpr * (sy || 0));
View.toWorld = (px, py) => ({ x: (px - View.ox) / View.scale, y: py / View.scale });

/* ---------- fx: particles + shake ---------- */
const FX = {
  parts: [], shakeV: 0,
  splash(x, y, n, power, color) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, s = (0.4 + Math.random()) * power;
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .7 + Math.random() * .4, max: 1, size: 2 + Math.random() * 2.2, color: color || C.water });
    }
  },
  confetti(x, y) {
    const cols = [C.sun, C.water, C.cap, '#ffffff', C.waterDeep];
    for (let i = 0; i < 48; i++) {
      const a = -Math.PI / 2 + (Math.random() - .5) * 2.6, s = 260 + Math.random() * 420;
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1.5 + Math.random() * .7, max: 2, size: 3 + Math.random() * 3.5, color: cols[i % cols.length], rect: true, rot: Math.random() * 6, vr: (Math.random() - .5) * 14 });
    }
  },
  dust(x, y, n, color) {
    for (let i = 0; i < n; i++) this.parts.push({ x, y, vx: (Math.random() - .5) * 160, vy: -Math.random() * 120, life: .4 + Math.random() * .3, max: .7, size: 2 + Math.random() * 3, color: color || '#ffffff' });
  },
  shake(v) { if (!reduceMotion) this.shakeV = Math.max(this.shakeV, v); },
  clear() { this.parts = []; this.shakeV = 0; },
  update(dt) {
    for (const p of this.parts) {
      p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.rect) { p.rot += p.vr * dt; p.vx *= 0.99; }
    }
    this.parts = this.parts.filter((p) => p.life > 0);
    this.shakeV = Math.max(0, this.shakeV - dt * 22);
  },
  draw(c) {
    for (const p of this.parts) {
      c.globalAlpha = Math.max(0, Math.min(1, p.life / p.max * 1.6)); c.fillStyle = p.color;
      if (p.rect) { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillRect(-p.size, -p.size * .5, p.size * 2, p.size); c.restore(); }
      else { disc(c, p.x, p.y, p.size); c.fill(); }
    }
    c.globalAlpha = 1;
  }
};

/* ---------- host hooks games can call (filled in by the shell) ---------- */
const host = {
  hintOff: () => false,
  skin: () => null,          // my equipped skin of the current game
  streak: () => 0,
  solo: () => true,
  // duel info for games with a second role (the penalty keeper); the shell fills these in
  mode: () => 'solo', botLvl: () => null, round: () => 1, myIdx: () => 0, shotIdx: () => 0,
  myTurn: () => false, oppTurn: () => false, ready: () => true, side: () => {}, oppSide: () => null
};

/* shared pull-drag constants */
const MAXD = 260;
