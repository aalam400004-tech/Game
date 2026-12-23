// Turns any typed name into a signature: big first letter, small quick remainder, one tail growing out of the last letter.
// Pure maths, no Lens Studio API. A port of tools/sign.py (the version the approved pictures were made with).
import { FONTS, FontData } from "./GlyphData";

export type Pt = number[]; // [x, y, half thickness], y up
type Kind = "s" | "m" | "k"; // letter stroke, font mark (hamza), hand-made dot
interface Part { c: number; k: Kind; p: Pt[] }
interface Chain { a: number; b: number; p: Pt[]; tail: number } // letters a..b in one pen line; tail = points belonging to the tail
interface Opt {
    font: string; ink: number; med?: number; head?: number; big: number[]; cap?: number; bigink: number; dotr?: number; gap?: number;
    slant: number; rise: number; pen: number; tail: number[][]; soft: number; near: number; join: number; low: number;
}

const ONEWAY = "اأإآدذرزوؤةىء", ALEF = "اأإآ", KEEP_MARK = "أإآؤئء";
const DOTS: string[] = ["", "بجخذزضظغفن", "تقية", "ثش"];
const SWEEP = [[-.42, .26], [-.2, 0], [.3, -.08], [.75, .1], [1.2, .44]];
const DOUBLE = [[-.3, 0], [.1, -.22], [.65, -.2], [1.1, -.1], [.9, -.3], [.35, -.36]];
const CURL = [[-.3, -.04], [.08, -.3], [.46, -.26], [.62, -.12], [.55, -.05], [.49, -.17], [.7, -.33], [1.18, -.2]];
const EN: Opt[] = [
    { font: "MrDeHaviland-Regular", ink: 1.05, big: [1.3, 1.3], bigink: 1.1, slant: .08, rise: .09, pen: .017, tail: SWEEP, soft: 2.5, near: .03, join: .07, low: 0 },
    { font: "PinyonScript-Regular", ink: 1, big: [1.4, 1.4], bigink: 1.1, slant: 0, rise: .03, pen: .018, tail: DOUBLE, soft: 2.5, near: .03, join: .07, low: 0 },
    { font: "Waterfall-Regular", ink: 1.1, big: [1.45, 1.4], bigink: 1.1, slant: .12, rise: .04, pen: .017, tail: CURL, soft: 2.5, near: .03, join: .07, low: 0 },
];
const AR: Opt[] = [
    { font: "Lateef-Regular", ink: .6, med: .05, head: .6, big: [2.2, 2.8], cap: 1.05, bigink: 1.2, dotr: .02, gap: .06, slant: .42, rise: .1, pen: .014, tail: SWEEP, soft: 3.5, near: .12, join: .07, low: .09 },
    { font: "Mirza-Regular", ink: .55, med: .05, head: .6, big: [2.9, 3.8], cap: 1.7, bigink: 1.2, dotr: .021, gap: .07, slant: .28, rise: .03, pen: .018, tail: DOUBLE, soft: 2.5, near: .12, join: .13, low: .03 },
    { font: "Mirza-Regular", ink: .5, med: .05, head: .6, big: [3.6, 3.2], cap: 1.35, bigink: 1.2, dotr: .019, gap: .07, slant: .55, rise: 0, pen: .015, tail: CURL, soft: 4, near: .12, join: .13, low: .03 },
];

const has = (s: string, c: string) => c !== "" && s.indexOf(c) >= 0;
const isArabic = (c: string) => c >= "\u0621" && c <= "\u064A";
const isLatin = (c: string) => (c >= "A" && c <= "Z") || (c >= "a" && c <= "z");
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const dist = (a: Pt, b: Pt) => Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]));
const rev = (p: Pt[]) => p.slice().reverse();
const span = (n: number, a: number, b: number) => { const o: number[] = []; for (let i = 0; i < n; i++) o.push(a + ((b - a) * i) / (n - 1)); return o; };
const unit = (v: number[]) => { const l = Math.sqrt(v[0] * v[0] + v[1] * v[1]) || 1; return [v[0] / l, v[1] / l]; };
const dotCount = (c: string) => { for (let n = 1; n < 4; n++) if (has(DOTS[n], c)) return n; return 0; };

function each(parts: Part[], f: (q: Pt) => void) { for (const a of parts) for (const q of a.p) f(q); }
function bounds(parts: Part[]) {
    const b = { l: 1e9, r: -1e9, b: 1e9, t: -1e9 };
    each(parts, (q) => { b.l = Math.min(b.l, q[0]); b.r = Math.max(b.r, q[0]); b.b = Math.min(b.b, q[1]); b.t = Math.max(b.t, q[1]); });
    return b;
}
function nearest(q: Pt, set: Pt[]) { let d = 1e9, at = set[0]; for (const s of set) { const e = dist(q, s); if (e < d) { d = e; at = s; } } return { d, at }; }

// cubic spline through (n[i], y[i]); start slope given: clamped start + free end, otherwise not-a-knot
function spline(n: number[], y: number[], xs: number[], slope?: number): number[] {
    const N = n.length;
    if (N === 2) return xs.map((x) => y[0] + ((y[1] - y[0]) * (x - n[0])) / (n[1] - n[0]));
    const M: number[][] = [], h = (i: number) => n[i + 1] - n[i], s = (i: number) => (y[i + 1] - y[i]) / h(i); // unknowns: second derivatives
    for (let i = 0; i < N; i++) { const r: number[] = []; for (let j = 0; j <= N; j++) r.push(0); M.push(r); }
    for (let i = 1; i < N - 1; i++) { M[i][i - 1] = h(i - 1); M[i][i] = 2 * (h(i - 1) + h(i)); M[i][i + 1] = h(i); M[i][N] = 6 * (s(i) - s(i - 1)); }
    if (slope !== undefined) { M[0][0] = 2 * h(0); M[0][1] = h(0); M[0][N] = 6 * (s(0) - slope); M[N - 1][N - 1] = 1; }
    else if (N === 3) { M[0][0] = 1; M[0][1] = -1; M[2][1] = -1; M[2][2] = 1; }
    else {
        M[0][0] = h(1); M[0][1] = -(h(0) + h(1)); M[0][2] = h(0);
        M[N - 1][N - 3] = h(N - 2); M[N - 1][N - 2] = -(h(N - 3) + h(N - 2)); M[N - 1][N - 1] = h(N - 3);
    }
    for (let i = 0; i < N; i++) {
        let p = i; for (let j = i + 1; j < N; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j;
        const t = M[i]; M[i] = M[p]; M[p] = t;
        for (let j = 0; j < N; j++) if (j !== i) { const f = M[j][i] / M[i][i]; for (let k = i; k <= N; k++) M[j][k] -= f * M[i][k]; }
    }
    const m = M.map((r, i) => r[N] / r[i]); let i = 0;
    return xs.map((x) => {
        while (i < N - 2 && x > n[i + 1]) i++;
        const a = (n[i + 1] - x) / h(i), b = 1 - a;
        return a * y[i] + b * y[i + 1] + ((a * a * a - a) * m[i] + (b * b * b - b) * m[i + 1]) * h(i) * h(i) / 6;
    });
}
function knots(p: number[][], pow: number) { const n = [0]; for (let i = 1; i < p.length; i++) n.push(n[i - 1] + Math.pow(Math.max(1e-3, dist(p[i], p[i - 1])), pow)); return n; }
function headings(p: number[][]) { return p.map((_, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); }); }
function blur(v: number[], sg: number) {
    const R = Math.floor(4 * sg + .5), w: number[] = []; let t = 0;
    for (let i = -R; i <= R; i++) { const g = Math.exp((-i * i) / (2 * sg * sg)); w.push(g); t += g; }
    return v.map((_, i) => { let s = 0; for (let j = -R; j <= R; j++) s += w[j + R] * v[clamp(i + j, 0, v.length - 1)]; return s / t; });
}
function even(p: Pt[], step: number): Pt[] {
    const q: Pt[] = [], n: number[] = [];
    for (const a of p) { const d = q.length ? dist(a, q[q.length - 1]) : 0; if (!q.length || d > 1e-6) { n.push(q.length ? n[n.length - 1] + d : 0); q.push(a); } }
    if (q.length < 2) return p.map((a) => a.slice());
    const L = n[n.length - 1]; let i = 0;
    return span(Math.max(4, Math.floor(L / step)), 0, L).map((x) => { while (i < n.length - 2 && x > n[i + 1]) i++; const t = (x - n[i]) / (n[i + 1] - n[i]); return [0, 1, 2].map((k) => q[i][k] + (q[i + 1][k] - q[i][k]) * t); });
}
function soften(p: Pt[], sg: number): Pt[] {
    const N = p.length; if (N < 12) return p;
    const x = blur(p.map((q) => q[0]), sg), y = blur(p.map((q) => q[1]), sg), r = N > 30 ? blur(p.map((q) => q[2]), sg * 2) : p.map((q) => q[2]);
    return p.map((q, i) => { const k = clamp(Math.min(i, N - 1 - i) / (sg * 2.5), 0, 1); return [q[0] * (1 - k) + x[i] * k, q[1] * (1 - k) + y[i] * k, r[i]]; });
}
// dots the way a hand signs them: one touch, a short dash for two, a small tick for three
function quickDots(n: number, x: number, y: number, r: number): Pt[] {
    if (n === 1) return [[x + .012, y + .008, r * 1.25], [x, y, r * 1.35], [x - .014, y - .008, r]];
    const t = span(30, 0, 1);
    if (n === 2) return t.map((u) => [x + .075 - .15 * u, y + .02 * Math.sin(Math.PI * u) - .02 * u, r * (1.1 - .5 * u)]);
    const a = spline([0, .5, 1], [.085, 0, -.085], t), b = spline([0, .5, 1], [-.035, .05, -.04], t);
    return t.map((u, i) => [x + a[i], y + b[i], r * (1.1 - .5 * u)]);
}

interface Glyph { adv: number; s: Pt[][]; m: Pt[][]; d: Pt[][] }
const cache: { [k: string]: Glyph } = {};
function glyph(font: string, id: number): Glyph {
    const key = font + id; if (cache[key]) return cache[key];
    const g = FONTS[font].glyphs[id], f = (t: string) => (t === "" ? [] : t.split(";").map((s) => {
        const v = s.split(" "), o: Pt[] = []; let a = 0, b = 0, c = 0;
        for (let i = 0; i < v.length; i += 3) { a += +v[i]; b += +v[i + 1]; c += +v[i + 2]; o.push([a / 2000, b / 2000, c / 2000]); }
        return o;
    })), u = (g[1] as string).split("|");
    return (cache[key] = { adv: g[0], s: f(u[0]).map((p) => even(p, 3 / 420)), m: f(u[1]).map((p) => even(p, 3 / 420)), d: f(u[2]) });
}

/** Strokes in writing order: the name, its dots, then the tail. Points are [x, y, half thickness], y up, in the pen's direction. */
export function signature(name: string, style: number): number[][][] {
    // clean the name; a space only breaks the pen line
    const ch: string[] = [], brk: boolean[] = []; let ar = false, gapNext = false;
    for (let i = 0; i < name.length; i++) if (isArabic(name[i]) && name[i] !== "\u0640" || isLatin(name[i])) { if (!ch.length) ar = isArabic(name[i]); if (isArabic(name[i]) === ar) { ch.push(name[i]); brk.push(gapNext); gapNext = false; } } else gapNext = ch.length > 0;
    if (!ch.length) return [];
    const o = (ar ? AR : EN)[clamp(Math.floor(style) || 0, 0, 2)], F: FontData = FONTS[o.font], N = ch.length;
    const ownMeem = ar && N > 1 && ch[N - 1] === "م" && !brk[N - 1] && !has(ONEWAY, ch[N - 2]);
    const src = ch.slice(); if (ownMeem) src[N - 1] = "د";

    // letters -> tokens (lam-alef and the end of Allah are one shape) -> glyphs
    interface Tok { t: string; i: number }
    const tok: Tok[] = [];
    for (let i = 0; i < N; i++) { if (src[i] === "ل" && src[i + 1] === "ل" && src[i + 2] === "ه" && !brk[i + 1] && !brk[i + 2]) { tok.push({ t: "لله", i }); i += 2; } else if (src[i] === "ل" && i + 1 < N && !brk[i + 1] && has(ALEF, src[i + 1])) { tok.push({ t: src[i] + src[i + 1], i }); i++; } else tok.push({ t: src[i], i }); }
    const pos: { g: number; c: number; x: number; y: number }[] = []; let pen = 0;
    const order = tok.map((_, k) => k); if (ar) order.reverse(); // the fonts lay glyphs out left to right
    for (const k of order) {
        const T = tok[k], nxT = tok[k + 1], nb = nxT && brk[nxT.i], nx = nxT && !nb ? nxT.t[0] : "", pv = k > 0 && !brk[T.i] ? tok[k - 1].t : "";
        const j = ar && pv !== "" && !has(ONEWAY, pv[pv.length - 1]) && T.t !== "ء" ? 1 : 0, jn = ar && nx !== "" && nx !== "ء" && !has(ONEWAY, T.t[T.t.length - 1]) ? 1 : 0;
        const e = F.pairs[j + T.t + "|" + nx] || F.forms[j + T.t + jn] || F.forms["0" + T.t + jn] || F.forms["0" + T.t + "0"]; if (!e) continue;
        for (let a = 1; a < e.length; a += 4) pos.push({ g: e[a], c: T.i + e[a + 1], x: pen + e[a + 2] / 2000, y: e[a + 3] / 2000 });
        pen += e[0] / 2000 + (!ar && nb ? .3 : 0);
    }
    if (!pos.length) return [];
    let last = 0; for (const p of pos) last = Math.max(last, p.c);
    const joins = (i: number) => ar && i < last && !brk[i + 1] && !has(ONEWAY, ch[i]) && ch[i + 1] !== "ء";
    const grp: number[] = []; { let k = 0; for (let i = 0; i <= last; i++) { grp.push(k); k += joins(i) ? 0 : 1; } }

    // glyphs -> parts with pen pressure; thin the pen but keep filled heads as heads
    let P: Part[] = [];
    const med = o.med || .03, head = o.head || .9, press = (r: number) => Math.min(r, med) * o.ink + Math.max(r - med, 0) * head;
    pos.forEach((g, gi) => {
        const G = glyph(o.font, g.g), put = (k: Kind, p: Pt[]) => P.push({ c: g.c, k, p: p.map((q) => [q[0] + g.x, q[1] + g.y, press(q[2])]) });
        const base = !ar || !pos.some((q, qi) => q.c === g.c && qi !== gi && (glyph(o.font, q.g).adv > G.adv || (glyph(o.font, q.g).adv === G.adv && qi > gi)));
        for (const s of G.s) put(base ? "s" : "m", s); for (const s of G.m) put("m", s); for (const s of G.d) put("m", s);
    });
    const letter = (c: number) => P.filter((p) => p.c === c && p.k === "s");

    if (ar) { // a few letters are written by hand here, because calligraphic fonts fill or break them
        const own = (c: number, strokes: number[][][]) => {
            const rs: number[] = []; each(P.filter((p) => p.k === "s"), (q) => rs.push(q[2])); rs.sort((a, b) => a - b);
            const h = rs.length >> 1, r = rs.length % 2 ? rs[h] : (rs[h - 1] + rs[h]) / 2; P = P.filter((p) => !(p.c === c && p.k === "s"));
            strokes.forEach((pts, si) => {
                const n = [0]; for (let i = 1; i < pts.length; i++) n.push(n[i - 1] + Math.pow(dist(pts[i], pts[i - 1]), .6));
                const t = span(70, 0, n[n.length - 1]), x = spline(n, pts.map((q) => q[0]), t), y = spline(n, pts.map((q) => q[1]), t), f = x.map((v, i) => [v, y[i]]);
                const w = blur(headings(f).map((a) => r * (.6 + .75 * Math.abs(Math.sin(a - .5)))), 4);
                P.push({ c, k: "s", p: f.map((q, i) => [q[0], q[1], w[i] * (si === 0 && c === 0 ? clamp(.25 + i / 16, 0, 1) : 1)]) });
            });
        };
        const box = (c: number) => { let l = 1e9, r = -1e9, h = -1e9, y0 = 0; each(letter(c), (q) => { if (c === 0 && q[1] <= -.08) return; if (q[0] < l) { l = q[0]; y0 = q[1]; } r = Math.max(r, q[0]); h = Math.max(h, q[1]); }); return { l, r, h, y0 }; };
        if (ownMeem) {
            const b = box(last), k = Math.max(b.h, .2) * 1.15;
            own(last, [[[0, .04], [-.35, -.03], [-.8, .12], [-.82, .55], [-.45, .62], [-.3, .3], [-.62, 0], [-1, -.16], [-1.25, -.55], [-1.6, -.85]].map((q) => [b.r + k * q[0], k * q[1]])]);
        }
        if (joins(0) && has("بتثنيئ", ch[0]) && letter(0).length) {
            const b = box(0);
            if (dotCount(ch[0]) && !P.some((p) => p.c === 0 && p.k !== "s")) P.push({ c: 0, k: "m", p: [[b.l + .09, has("بي", ch[0]) ? b.y0 - .16 : .34, .02]] });
            own(0, [[[b.l + .17, b.h], [b.l + .165, b.h * .6], [b.l + .13, b.h * .2], [b.l + .06, b.y0 - .012], [b.l, b.y0]]]);
        }
        if (joins(0) && has("عغ", ch[0]) && letter(0).length) {
            const b = box(0), k = b.r - b.l, at = (q: number[]) => [b.l + k * q[0], b.h * q[1]];
            own(0, [[[.95, .82], [.68, 1], [.38, .84], [.36, .5], [.6, .3], [.98, .34]].map(at), [at([.98, .34]), at([.72, .12]), [b.l + k * .35, b.y0 - .01], [b.l, b.y0]]]);
        }
        for (let c = 0; c <= last; c++) {
            const M = P.filter((p) => p.c === c && p.k !== "s"); if (!M.length || has(KEEP_MARK, ch[c])) continue;
            P = P.filter((p) => !(p.c === c && p.k !== "s")); const n = dotCount(ch[c]), b = bounds(M);
            if (n) P.push({ c, k: "k", p: quickDots(n, (b.l + b.r) / 2, (b.b + b.t) / 2, o.dotr as number) });
        }
    }
    for (let c = 0; c <= last; c++) if (!letter(c).length) for (const p of P) if (p.c === c) p.k = "s"; // e.g. a lone hamza
    let firstC = 0; while (firstC < last && !letter(firstC).length) firstC++;

    // enlarge the first letter around the point where it joins the next one
    const first = P.filter((p) => p.c === firstC), ink: Pt[] = []; for (const p of first) if (p.k === "s") for (const q of p.p) ink.push(q);
    let ax = ar ? 1e9 : -1e9, ay = 0, top = -1e9; for (const q of ink) { top = Math.max(top, q[1]); if (ar ? q[0] < ax : q[0] > ax) { ax = q[0]; ay = q[1]; } }
    if (!ar && last > 0) { const nx = P.filter((p) => p.c === 1); if (nx.length) ax = bounds(nx).l; }
    if (!joins(firstC)) ay = 0;
    const bx = o.big[0], by = ar ? clamp((o.cap as number) / Math.max(.15, top - ay), 1.25, o.big[1]) : o.big[1];
    for (const p of first) if (p.k === "s") for (const q of p.p) { q[0] = ax + (q[0] - ax) * bx; q[1] = ay + (q[1] - ay) * by; q[2] *= o.bigink; } else {
        let mx = 0, my = 0; for (const q of p.p) { mx += q[0] / p.p.length; my += q[1] / p.p.length; }
        const nx = ax + (mx - ax) * bx, ny = ay + (my - ay) * by; for (const q of p.p) { q[0] = nx + (q[0] - mx) * 1.25; q[1] = ny + (q[1] - my) * 1.25; q[2] *= 1.2; }
    }
    for (const p of first) if (p.k !== "s") { // a bigger first letter must not leave its dot floating
        let best = nearest(p.p[0], ink), from = p.p[0]; for (const q of p.p) { const n = nearest(q, ink); if (n.d < best.d) { best = n; from = q; } }
        const far = best.d - .13; if (far > 0) { const u = unit([best.at[0] - from[0], best.at[1] - from[1]]); for (const q of p.p) { q[0] += u[0] * far; q[1] += u[1] * far; } }
    }

    // pull separate pieces together by real ink distance instead of font spacing
    if (ar) for (let g = 1; g <= grp[last]; g++) {
        const A = P.filter((p) => grp[p.c] === g - 1), B = P.filter((p) => grp[p.c] === g); if (!A.length || !B.length) continue;
        const gap = (o.gap as number) * (brk[grp.indexOf(g)] ? 2.5 : 1), Bq: Pt[] = []; each(B, (q) => Bq.push(q)); let sh = 1e9;
        each(A, (a) => { for (const b of Bq) { const dy = a[1] - b[1]; if (dy > gap || dy < -gap) continue; sh = Math.min(sh, a[0] - b[0] - Math.sqrt(gap * gap - dy * dy)); } });
        if (sh > 1e8) sh = bounds(A).l - gap - bounds(B).r; // no overlap in height: sit side by side
        sh = Math.max(sh, -1.5); for (const p of P) if (grp[p.c] >= g) for (const q of p.p) q[0] += sh;
    }

    // which end of the last letter the pen leaves from, and in which direction
    const L = ch[last]; let ls = letter(last); if (!ls.length) { ls = P.filter((p) => p.k === "s"); ls = [ls[ls.length - 1]]; }
    let e: Pt = [0, 0, 0], v = [ar ? -1 : 1, 0], home = ls[0], flip = false, bestKey = 1e9;
    for (const p of ls) for (let s = 0; s < 2; s++) {
        const n = p.p.length, a = s ? p.p[n - 1] : p.p[0], b = s ? p.p[Math.max(0, n - 10)] : p.p[Math.min(9, n - 1)];
        const k = !ar ? -a[0] + .5 * Math.abs(a[1]) : has("عغجحخم", L) ? a[1] : has(ALEF, L) ? a[1] * (last > 0 && grp[last] === grp[last - 1] ? -1 : 1) : a[0];
        if (k < bestKey) { bestKey = k; e = a; v = [a[0] - b[0], a[1] - b[1]]; home = p; flip = !s; }
    }
    let onStroke = true;
    if (ar && has("ةه", L)) { for (const p of ls) if (p.p.length > home.p.length) home = p; e = home.p[0]; for (const q of home.p) if (q[1] < e[1]) e = q; v = [-1, -.12]; onStroke = e === home.p[home.p.length - 1] || e === home.p[0]; flip = e === home.p[0]; }
    if (ar && has("دذ", L)) {
        const q = flip ? rev(home.p) : home.p, h = q.length >> 1; let low = h; for (let i = h; i < q.length; i++) if (q[i][1] < q[low][1]) low = i;
        home.p = q.slice(0, Math.min(q.length - 1, low + 3) + 1); flip = false; e = home.p[home.p.length - 1]; v = [-1, -.1];
    }
    if (flip && onStroke) home.p = rev(home.p);
    v = unit(v);

    // slant and climb
    const sl = o.slant, rise = o.rise * (ar ? -1 : 1), warp = (q: number[]) => { const x = q[0] + q[1] * sl; q[1] += x * rise; q[0] = x; };
    each(P, warp); warp(v); v = unit(v);
    let l = 1e9, r = -1e9, b = 1e9, t = -1e9;
    for (const p of P) if (p.k === "s") for (const q of p.p) { const f = q[1] - q[0] * rise; l = Math.min(l, q[0]); r = Math.max(r, q[0]); b = Math.min(b, f); t = Math.max(t, f); }
    for (const p of P) if (p.k !== "s") for (const q of p.p) b = Math.min(b, q[1] - q[0] * rise - q[2]);
    const W = r - l, H = t - b;
    if (ar && (ch.some((c, i) => i < N - 1 && has("بيجإ", c)) || ch[N - 1] === "ي")) b -= o.low;

    // the tail: u = 0 at the end of the name, 1 at its start; w = height against the lowest ink
    const U = .8 * H + .2 * W, hU = Math.max(H, .3 * W), d = ar ? -1 : 1, fin = ar ? l : r;
    const pts = [[e[0], e[1]]]; for (const q of o.tail) { const x = q[0] > 0 ? fin - d * q[0] * W : fin - d * q[0] * U * 1.4; pts.push([x, b + q[1] * hU + x * rise]); }
    const n = knots(pts, .62), sp = (1.15 * dist(pts[1], pts[0])) / n[1], S = 260, ts = span(S, 0, n[n.length - 1]);
    const tx = spline(n, pts.map((q) => q[0]), ts, v[0] * sp), ty = spline(n, pts.map((q) => q[1]), ts, v[1] * sp), R = o.pen;
    const raw = headings(tx.map((x, i) => [x, ty[i]])).map((a, i) => R * (.38 + .62 * Math.pow(Math.abs(Math.sin(a - .9)), 1.3)) * (1 - .25 * Math.sin((Math.PI * i) / (S - 1))));
    const r0 = ar && has("ةه", L) ? R * .35 : Math.max(e[2], R * .4);
    const tail: Pt[] = raw.map((_, i) => {
        let w = 0; for (let j = -12; j <= 12; j++) w += raw[clamp(i + j, 0, S - 1)] / 25;
        const s = i / (S - 1), k = clamp(s / .1, 0, 1); return [tx[i], ty[i], (r0 * (1 - k) + w * k) * Math.pow(clamp((1 - s) / .22, .12, 1), .7)];
    });

    // one continuous pen line: chain letters end to end, the tail continues the stroke it starts from
    let C: Chain[] = [];
    for (const p of P) if (p.k === "s") C.push(p === home && onStroke ? { a: p.c, b: p.c, p: p.p.slice(0, -1).concat(tail), tail: S } : { a: p.c, b: p.c, p: p.p, tail: 0 });
    if (!onStroke) C.push({ a: 99, b: 99, p: tail, tail: S });
    const G = (c: number) => (c === 99 ? -1 : ar ? grp[c] : 0);
    for (;;) {
        let best = o.join, hit: { i: number; j: number; a: Pt[]; b: Pt[] } | null = null;
        for (let i = 0; i < C.length; i++) if (!C[i].tail) for (let j = 0; j < C.length; j++) {
            if (i === j || C[i].b + 1 !== C[j].a || G(C[i].b) !== G(C[j].a)) continue;
            for (let f = 0; f < 4; f++) {
                if (C[j].tail && f & 1) continue;
                const pa = C[i].p, pb = C[j].p, ea = f & 2 ? pa[0] : pa[pa.length - 1], eb = f & 1 ? pb[pb.length - 1] : pb[0], D = dist(ea, eb);
                if (D < best) { best = D; hit = { i, j, a: f & 2 ? rev(pa) : pa, b: f & 1 ? rev(pb) : pb }; }
            }
        }
        if (!hit) break;
        const m = hit, ca = Math.max(1, Math.min(3, m.a.length - 2)), cb = Math.max(0, Math.min(3, m.b.length - 2));
        const N2: Chain = { a: C[m.i].a, b: C[m.j].b, p: m.a.slice(0, -ca).concat(m.b.slice(cb)), tail: C[m.j].tail }; C = C.filter((_, k) => k !== m.i && k !== m.j); C.push(N2);
    }
    for (const c of C) {
        const len = (p: Pt[]) => { let s = 0; for (let i = 1; i < p.length; i++) s += dist(p[i], p[i - 1]); return s; };
        const share = c.tail ? len(c.p.slice(-c.tail)) / (len(c.p) || 1) : 0;
        c.p = soften(even(c.p, .008), o.soft); c.tail = Math.round(share * (c.p.length - 1));
    }
    C.forEach((c, i) => { // close hairline gaps where a stroke should touch another one
        const near: Pt[] = []; C.forEach((q, j) => { if (j !== i && (G(q.a) === G(c.a) || G(q.b) === G(c.a) || G(q.a) === G(c.b))) for (const s of q.p) near.push(s); });
        if (!near.length) return;
        for (let s = 0; s < 2; s++) { const end = s ? c.p[c.p.length - 1] : c.p[0], f = nearest(end, near); if (f.d > .004 && f.d < o.near) { const q = [f.at[0], f.at[1], Math.min(f.at[2], end[2])]; if (s) { c.p = c.p.concat([q]); if (c.tail) c.tail++; } else c.p = [q].concat(c.p); } }
    });

    // writing order: the name from its beginning, the dots, then the tail from where it leaves the last letter
    const body: Pt[][] = [], end: Pt[][] = [];
    for (const c of C) {
        if (!c.tail) { const q = c.p; body.push((q[0][0] < q[q.length - 1][0]) === ar ? rev(q) : q); continue; }
        const at = c.p.length - 1 - c.tail; if (at > 0) body.push(c.p.slice(0, at + 1)); end.push(c.p.slice(Math.max(0, at)));
    }
    const side = (p: Pt[]) => (ar ? -p[0][0] : p[0][0]); body.sort((a, z) => side(a) - side(z));
    const dots = P.filter((p) => p.k !== "s").map((p) => p.p).sort((a, z) => side(a) - side(z));
    return body.concat(dots, end);
}
