// @ts-nocheck
// The sheets of the Mehta house. They are drawn from plan.js, the same file the 3D house is built from.
import { GROUND, UPPER, ROOMS, ROOMS_UP, DRUM, COURT, GALLERY, PLOT, RAIL, SERVICE, SWING, H } from "./plan.js";
/** Pixels in a metre. Each drawing sets its own scale. */
let S = 40;
const INK = "#17362d", MID = "#5d7367", SOFT = "#a9b8a6", GREEN = "#1f5a43", CLAY = "#c0643c";
const n = (v) => +v.toFixed(2);
const P = (x, y) => [n(x * S), n(-y * S)];
const pts = (a) => a.map(([x, y]) => P(x, y).join(",")).join(" ");
const line = (a, b, c, d, w = 1, col = INK, extra = "") => { const [x, y] = P(a, b), [X, Y] = P(c, d); return `<path d="M${x} ${y}L${X} ${Y}" stroke="${col}" stroke-width="${w}" fill="none" ${extra}/>`; };
const poly = (a, fill = "none", col = "none", w = 1, extra = "") => `<polygon points="${pts(a)}" fill="${fill}" stroke="${col}" stroke-width="${w}" ${extra}/>`;
const rect = (x0, y0, x1, y1, fill = "none", col = MID, w = 1, r = 0, extra = "") => { const [a, b] = P(Math.min(x0, x1), Math.max(y0, y1)); return `<rect x="${a}" y="${b}" width="${n(Math.abs(x1 - x0) * S)}" height="${n(Math.abs(y1 - y0) * S)}" rx="${r * S}" fill="${fill}" stroke="${col}" stroke-width="${w}" ${extra}/>`; };
const circ = (x, y, r, fill = "none", col = MID, w = 1, extra = "") => { const [a, b] = P(x, y); return `<circle cx="${a}" cy="${b}" r="${n(r * S)}" fill="${fill}" stroke="${col}" stroke-width="${w}" ${extra}/>`; };
const text = (x, y, t, s = 13, col = INK, w = 500, a = "middle", extra = "") => { const [X, Y] = P(x, y); return `<text x="${X}" y="${Y}" font-size="${s}" fill="${col}" font-weight="${w}" text-anchor="${a}" ${extra}>${t}</text>`; };
const arc = (cx, cy, r, a0, a1) => { const A = P(cx + r * Math.cos(a0), cy + r * Math.sin(a0)), B = P(cx + r * Math.cos(a1), cy + r * Math.sin(a1)); return [A, B, r * S, Math.abs(a1 - a0) > Math.PI ? 1 : 0, a1 > a0 ? 0 : 1]; };
const arcPath = (cx, cy, r, a0, a1, w = 1, col = INK, extra = "") => { const [A, B, R, big, sw] = arc(cx, cy, r, a0, a1); return `<path d="M${A}A${R} ${R} 0 ${big} ${sw} ${B}" stroke="${col}" stroke-width="${w}" fill="none" ${extra}/>`; };
const band = (cx, cy, r0, r1, a0, a1, fill, col = "none") => { const [A, B, R, big, s1] = arc(cx, cy, r1, a0, a1), [C, D, Q, , s2] = arc(cx, cy, r0, a1, a0); return `<path d="M${A}A${R} ${R} 0 ${big} ${s1} ${B}L${C}A${Q} ${Q} 0 ${big} ${s2} ${D}Z" fill="${fill}" stroke="${col}"/>`; };

function wall([x1, y1, x2, y2, t, open]) {
  const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, vx = -uy, vy = ux, h = t / 2;
  const q = (s, v) => [x1 + ux * s + vx * v, y1 + uy * s + vy * v], strip = (a, b) => poly([q(a, -h), q(b, -h), q(b, h), q(a, h)], INK, INK, 0.6);
  let out = "", at = -h;
  for (const [kind, m, w, hinge] of open) {
    const a = m - w / 2, b = m + w / 2; out += strip(at, a); at = b;
    const across = (v, sw = 1, col = INK, ex = "") => { const A = q(a, v), B = q(b, v); return line(...A, ...B, sw, col, ex); };
    if (kind === "window" || kind === "wide") out += poly([q(a, -h), q(b, -h), q(b, h), q(a, h)], "#fdfefb", INK, 0.8) + across(0, 1.4, GREEN);
    if (kind === "jali") for (let i = 0; i < 9; i++) { const s = a + (w * (i + 0.5)) / 9; out += poly([q(s - 0.075, -h), q(s + 0.075, -h), q(s + 0.075, h), q(s - 0.075, h)], INK); }
    if (kind === "round") out += poly([q(a, -h), q(b, -h), q(b, h), q(a, h)], "#fdfefb", INK, 0.8) + across(0, 1.4, GREEN);
    if (kind === "arch" || kind === "open") out += across(-h, 0.7, MID, 'stroke-dasharray="5 4"') + across(h, 0.7, MID, 'stroke-dasharray="5 4"');
    if (kind === "bay") { const d = 0.75; out += poly([q(a, h), q(a + 0.45, h + d), q(b - 0.45, h + d), q(b, h)].map((p) => p), "#fdfefb", INK, 2.4) + across(-h, 0.7, MID); }
    if (kind === "door") { const [e, s] = SWING[hinge]; const c = q(e > 0 ? a : b, 0), tip = q(e > 0 ? a : b, s * w), end = q(e > 0 ? b : a, 0); const [A, B] = [P(...tip), P(...end)]; const cross = (tip[0] - c[0]) * (end[1] - c[1]) - (tip[1] - c[1]) * (end[0] - c[0]); out += line(...c, ...tip, 2, INK) + `<path d="M${A}A${w * S} ${w * S} 0 0 ${cross > 0 ? 0 : 1} ${B}" stroke="${MID}" fill="none" stroke-width=".8"/>`; }
    if (kind === "double") for (const k of [0, 1]) { const c = q(k ? b : a, 0), tip = q(k ? b : a, w / 2), end = q(m, 0), A = P(...tip), B = P(...end), cross = (tip[0] - c[0]) * (end[1] - c[1]) - (tip[1] - c[1]) * (end[0] - c[0]); out += line(...c, ...tip, 2.4, INK) + `<path d="M${A}A${(w / 2) * S} ${(w / 2) * S} 0 0 ${cross > 0 ? 0 : 1} ${B}" stroke="${MID}" fill="none" stroke-width=".8"/>`; }
  }
  return out + strip(at, L + h);
}
const drum = () => { const { x, y, r } = DRUM; const a = Math.PI / 2; return band(x, y, r, r + 0.3, -a, a, "#fdfefb", INK) + [[-90, -52], [-38, -12], [12, 38], [52, 90]].map(([p, q]) => band(x, y, r, r + 0.3, (p * Math.PI) / 180, (q * Math.PI) / 180, INK)).join("") + arcPath(x, y, r + 0.15, -a, a, 1, GREEN); };
function stair(upto = 1, down = false) {
  const { x, y, inner, outer, risers } = DRUM; let s = ""; const k = risers - 1;
  for (let i = 0; i <= k; i++) { const a = -Math.PI / 2 + (Math.PI * i) / k, late = i / k > 0.62; s += line(x + inner * Math.cos(a), y + inner * Math.sin(a), x + outer * Math.cos(a), y + outer * Math.sin(a), 0.9, INK, late && !down ? 'stroke-dasharray="4 3"' : ""); }
  s += arcPath(x, y, inner, -Math.PI / 2, Math.PI / 2, 1.6) + arcPath(x, y, outer, -Math.PI / 2, Math.PI / 2, 0.8) + arcPath(x, y, 1.6, -Math.PI / 2, Math.PI / 2 - 0.12, 0.9, GREEN);
  const [a, b] = P(x + 0.12, y + 1.6); return s + `<path d="M${a} ${b}l9 -5v10z" fill="${GREEN}"/>` + text(x - 0.3, y - 1.72, down ? "Down" : "Up", 12, GREEN, 600, "end");
}
const tree = (x, y, r, seed = 1) => { let s = "", R = seed * 9301 + 49297; const rnd = () => (R = (R * 233 + 49297) % 233280) / 233280; const ring = (k) => Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2, q = r * k * (0.9 + 0.1 * Math.sin(a * 7 + seed) + 0.07 * rnd()); return [x + q * Math.cos(a), y + q * Math.sin(a)]; }); s += poly(ring(1), "#dfe9d6", "#7d9276", 0.9, 'fill-opacity=".82"') + poly(ring(0.62), "none", "#9fb196", 0.7); for (let i = 0; i < 9; i++) { const a = i * 2.4; s += line(x, y, x + r * 0.8 * Math.cos(a), y + r * 0.8 * Math.sin(a), 0.6, "#9fb196"); } return s + circ(x, y, 0.13, "#7d9276", "none"); };
const chair = (x, y, a = 0) => { const [X, Y] = P(x, y); return `<g transform="translate(${X} ${Y}) rotate(${a}) scale(${S / 40})"><rect x="-9" y="-9" width="18" height="18" rx="4" fill="#fff" stroke="${MID}"/><path d="M-9 -11h18" stroke="${MID}" stroke-width="2.4"/></g>`; };

function furniture(rev = "B") {
  let s = "";
  // living: a sofa along the west wall, a swing, a rug
  s += rect(-7.75, -6.15, -4.7, -2.75, "#eef3e8", SOFT, 0.8) + rect(-8.45, -6.0, -7.5, -2.9, "#fff", MID, 1.1, 0.12) + [0, 1, 2].map((i) => rect(-8.2, -5.95 + i, -7.52, -4.98 + i, "#fff", MID, 0.8, 0.08)).join("") + circ(-6.35, -4.55, 0.48, "#fff") + rect(-5.2, -5.4, -4.6, -3.7, "#fff", MID, 1, 0.08) + line(-5.2, -5.25, -4.6, -5.25, 0.8, MID) + line(-5.2, -3.85, -4.6, -3.85, 0.8, MID);
  // dining for six
  s += rect(-7.35, -0.35, -5.25, 0.65, "#fff", MID, 1.1, 0.1) + [-6.95, -6.3, -5.65].map((x) => chair(x, 0.95, 0) + chair(x, -0.65, 180)).join("");
  // kitchen, Rev B: the longer island
  s += rect(-8.55, 6.45, -4.05, 7.05, "#fff", MID, 1.1) + rect(-8.55, 3.6, -7.95, 6.45, "#fff", MID, 1.1) + (rev === "A" ? rect(-6.825, 4.45, -5.275, 5.31, "#fff", INK, 1.3, 0.06) : rect(-7.15, 4.45, -5.05, 5.31, "#fff", INK, 1.3, 0.06)) + rect(-6.9, 6.6, -6.2, 6.92, "none", MID, 0.9, 0.05) + [[-8.38, 5.3], [-8.12, 5.3], [-8.38, 5], [-8.12, 5]].map(([x, y]) => circ(x, y, 0.09)).join("") + (rev === "A" ? [-6.4, -5.7] : [-6.75, -6.1, -5.45]).map((x) => circ(x, 4.21, 0.17, "#fff")).join("");
  // study
  s += rect(4.35, 6.5, 6.0, 6.95, "none", "none") + rect(7.75, 3.1, 8.22, 6.8, "#fff", MID, 1.1) + [3.9, 4.8, 5.7].map((y) => line(7.75, y, 8.22, y, 0.8, MID)).join("") + rect(5.17, 5.15, 6.93, 5.95, "#fff", MID, 1.1, 0.04) + chair(6.0, 6.28, 0) + rect(4.22, 4.12, 4.98, 4.88, "#fff", MID, 1, 0.1) + circ(4.3, 6.85, 0.2, "#dfe9d6", "#7d9276");
  // bedroom 1, bath, wardrobe
  s += rect(4.6, -7.0, 6.4, -5.15, "#fff", MID, 1.1, 0.06) + rect(4.7, -6.95, 5.45, -6.5, "#fff", MID, 0.8, 0.08) + rect(5.55, -6.95, 6.3, -6.5, "#fff", MID, 0.8, 0.08) + rect(4.1, -2.75, 4.1, -2.75) + rect(5.45, -3.9, 5.9, -2.3, "#fff", MID, 1) + rect(7.6, -2.75, 8.2, -2.3, "#fff", MID, 1, 0.1) + circ(8.0, -3.55, 0.2, "#fff") + rect(6.15, -2.7, 7.0, -2.28, "#fff", MID, 0.9, 0.06);
  // utility and wc
  s += rect(-3.7, 7.4, -2.6, 8.35, "#e6eddf", MID, 0.8) + line(-3.7, 8.0, -2.6, 8.0, 0.8, MID) + rect(-2.65, 6.47, -0.75, 7.02, "#fff", MID, 1) + circ(-1.2, 6.76, 0.18) + rect(-2.55, 6.58, -2.05, 6.95, "none", MID, 0.8, 0.05) + circ(0.45, 6.6, 0.2, "#fff") + rect(-0.45, 6.35, -0.1, 6.95, "#fff", MID, 0.9, 0.08);
  return s;
}
const courtyard = () => {
  let s = rect(-GALLERY + 0.15, -GALLERY + 0.15, GALLERY - 0.15, GALLERY - 0.15, "#f3f6ee", "none") + rect(-COURT.x, -COURT.y, COURT.x, COURT.y, "#e6eddf", INK, 1.2) + rect(-COURT.x + 0.25, -COURT.y + 0.25, COURT.x - 0.25, COURT.y - 0.25, "none", MID, 0.6);
  for (let v = -1.8; v < 2; v += 0.6) s += line(v, -2.15, v, 2.15, 0.4, SOFT) + line(-2.15, v, 2.15, v, 0.4, SOFT);
  s += rect(-1.75, -0.65, 0.35, 1.45, "#dfe9d6", MID, 0.8, 0.1) + tree(-0.7, 0.4, 1.95, 3);
  for (const x of [-2.4, -0.8, 0.8, 2.4]) for (const y of [-2.4, 2.4]) s += circ(x, y, 0.13, INK, INK);
  for (const y of [-0.8, 0.8]) for (const x of [-2.4, 2.4]) s += circ(x, y, 0.13, INK, INK);
  return s;
};
const verandahEdge = (r = 0) => { const a = P(-3.9, -7.2), b = P(3.9, -7.2), R = 7.2; return `M${a}A${R * S} ${R * S} 0 0 0 ${b}`; };
const verandah = () => { const f = verandahEdge(); let s = `<path d="${f}L${P(3.9, -4)}L${P(-3.9, -4)}Z" fill="#f3f6ee" stroke="${INK}" stroke-width="1.2"/>`; const cy = -7.2 + Math.sqrt(7.2 ** 2 - 3.9 ** 2); for (const t of [-28, -13, 13, 28]) { const a = ((t - 90) * Math.PI) / 180; s += circ(6.95 * Math.cos(a), cy + 6.95 * Math.sin(a), 0.14, INK, INK); } for (let i = 1; i < 4; i++) s += arcPath(0, cy, 7.2 + 0.32 * i, (-90 - 9) * Math.PI / 180, (-90 + 9) * Math.PI / 180, 0.9); s += rect(-3.7, -6.9, -3.25, -4.6, "#fff", MID, 1) + rect(3.25, -6.9, 3.7, -4.6, "#fff", MID, 1); return s; };
const dims = (list, y, base, tick = 0.18) => list.slice(1).map((x, i) => line(list[i], y, x, y, 0.7, MID) + text((list[i] + x) / 2, y + 0.12, Math.round((x - list[i]) * 1000).toLocaleString("en-IN").replace(",", " "), 12, MID)).join("") + list.map((x) => line(x, base, x, y + tick, 0.5, SOFT) + line(x - 0.09, y - 0.09, x + 0.09, y + 0.09, 1.1, INK)).join("");
const dimsV = (list, x, base) => list.slice(1).map((y, i) => { const [X, Y] = P(x - 0.12, (list[i] + y) / 2); return line(x, list[i], x, y, 0.7, MID) + `<text transform="translate(${X} ${Y}) rotate(-90)" font-size="12" fill="${MID}" text-anchor="middle">${Math.round((y - list[i]) * 1000)}</text>`; }).join("") + list.map((y) => line(base, y, x - 0.18, y, 0.5, SOFT) + line(x - 0.09, y - 0.09, x + 0.09, y + 0.09, 1.1, INK)).join("");
const names = (r) => r.map(([t, x, y, d]) => { const w = t.length * 7.6 + 10, [X, Y] = P(x, y); return `<rect x="${X - w / 2}" y="${Y - 12}" width="${w}" height="${d ? 30 : 16}" fill="#fdfefb" fill-opacity=".86"/>` + text(x, y, t, 13.5, INK, 600) + (d ? text(x, y - 0.36, d, 12, MID, 450) : ""); }).join("");
const garden = () => { let s = rect(PLOT.x0, PLOT.y0, PLOT.x1, PLOT.y1, "#f7faf2", INK, 2.2); const g = (a, b, w) => rect(a, PLOT.y0 - 0.12, b, PLOT.y0 + 0.12, "#fdfefb", "none"); s += g(-1.1, 1.1); for (let i = 0; i < 7; i++) { const y = -12.1 + i * 0.62, x = 0.22 * Math.sin(i * 1.1); s += rect(x - 0.75, y, x + 0.75, y + 0.48, "#e6eddf", SOFT, 0.8, 0.08); } for (const [x, y, r, k] of [[-10.2, 8.3, 1.3, 1], [-10.0, -10.4, 1.4, 2], [10.5, 8.2, 1.3, 4], [10.4, -10.4, 1.4, 5], [6.2, -10.6, 1.0, 6], [-6.0, -10.8, 1.1, 7], [2.2, 8.8, 0.8, 8]]) s += tree(x, y, r, k); for (let i = 0; i < 16; i++) { s += circ(-11.2, -7.6 + i * 0.92, 0.36, "#dfe9d6", "#7d9276", 0.7) + circ(11.5, -7.6 + i * 0.92, 0.36, "#dfe9d6", "#7d9276", 0.7); } return s; };
const cut = (t) => [-9.55, 10.08].map((x) => line(x - 0.3, 0.3, x + 0.25, 0.3, 1.8, CLAY) + text(x, 0.5, t, 15, CLAY, 700)).join("");

const ROOMS_A = [["Living and dining", -6.3, -1.6, ""], ...ROOMS.filter(([n]) => !["Living", "Dining", "Stair hall", "Court"].includes(n)), ["Hall", 5.35, 0.3, ""]];
/** First pass: one long room, and the stair on the west side of the court, over the mango's roots. */
const early = () => { let s = rect(-3.75, -1.6, -2.55, 3.6, "#fdfefb", INK, 1.2); for (let i = 1; i < 19; i++) s += line(-3.75, -1.6 + i * 0.274, -2.55, -1.6 + i * 0.274, 0.8, INK, i > 12 ? 'stroke-dasharray="4 3"' : ""); s += line(-3.15, -1.45, -3.15, 3.2, 0.9, GREEN) + poly([[-3.15, 3.4], [-3.26, 3.12], [-3.04, 3.12]], GREEN) + text(-3.15, -1.95, "Up", 12, GREEN, 600); s += circ(-0.7, 0.4, 2.5, "none", CLAY, 1.4, 'stroke-dasharray="7 5"') + names([["Root line", 0.55, -1.75, ""]]); return s; };
function ground(rev = "B") {
  const a = rev === "A", walls = a ? GROUND.map((w) => (w[0] === -3.9 && w[2] === -3.9 && w[1] === -3.9 ? [...w.slice(0, 5), [["arch", 1.2, 1.8]]] : w[0] === 3.9 && w[1] === -2.1 && w[3] === 2.7 ? [...w.slice(0, 5), [["arch", 2.4, 2.4]]] : w)) : GROUND;
  const body = garden() + rect(-8.7, -7.2, -3.9, 7.2, "#fdfefb", "none") + rect(3.9, -7.2, 8.4, 7.2, "#fdfefb", "none") + rect(-3.9, 3.9, 3.9, 7.2, "#fdfefb", "none") + (a ? "" : circ(DRUM.x, DRUM.y, DRUM.r, "#fdfefb", "none")) + verandah() + courtyard() + furniture(rev) + walls.map(wall).join("");
  return body + (a ? wall([8.4, -2.1, 8.4, 2.7, 0.3, [["window", 2.4, 1.8]]]) + early() + names(ROOMS_A) : drum() + stair() + spiral() + names(ROOMS) + cut("A")) + dims([-8.7, -3.9, 3.9, 8.4], 8.45, 7.4) + dims([-8.7, 8.4], 9.1, 8.5) + dimsV([-7.2, -2.1, 2.7, 7.2], 10.75, 8.6);
}
/** The steel stair from the yard to the terrace. */
const spiral = () => { const { x, y, r } = SERVICE; let s = circ(x, y, r, "#fdfefb", MID); for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; s += line(x, y, x + r * Math.cos(a), y + r * Math.sin(a), 0.8, MID); } return s; };
function first() {
  let s = rect(-8.7, -7.2, -3.9, 7.2, "#f4e6dc", INK, 1.4); for (let i = 1; i < 12; i++) { const x = -6.3 + 2.4 * Math.sin(((i - 6) / 6) * (Math.PI / 2)); s += line(x, -7.2, x, 7.2, 0.5, "#d79a7c"); }
  const f = verandahEdge(); s += `<path d="${f}L${P(3.9, -3.9)}L${P(-3.9, -3.9)}Z" fill="#f4e6dc" stroke="${CLAY}"/>`;
  s += poly([[-3.9, 3.9], [3.9, 3.9], [2.2, 2.2], [-2.2, 2.2]], "#f4e6dc", CLAY, 0.8) + poly([[-3.9, -3.9], [3.9, -3.9], [2.2, -2.2], [-2.2, -2.2]], "#f4e6dc", CLAY, 0.8) + poly([[-3.9, -3.9], [-3.9, 3.9], [-2.2, 2.2], [-2.2, -2.2]], "#f4e6dc", CLAY, 0.8) + poly([[3.9, -3.9], [3.9, 3.9], [2.2, 2.2], [2.2, -2.2]], "#f4e6dc", CLAY, 0.8);
  for (let k = 0.24; k < 1.7; k += 0.24) { const q = 3.9 - k; s += rect(-q, -q, q, q, "none", "#d79a7c", 0.4); }
  s += rect(-2.2, -2.2, 2.2, 2.2, "#f7faf2", CLAY, 1) + tree(-0.7, 0.4, 2.1, 3) + rect(-3.9, 3.9, 0.9, 7.2, "#e6eddf", INK, 1.4) + rect(0.9, 3.9, 3.9, 7.2, "#fdfefb") + rect(3.9, -7.2, 8.4, 7.2, "#fdfefb", "none") + circ(DRUM.x, DRUM.y, DRUM.r, "#fdfefb", "none");
  s += rect(RAIL, -1.95, 7.2, 1.3, "#eef3e8", MID, 0.8, 0, 'stroke-dasharray="5 4"') + line(RAIL, -2, RAIL, 1.3, 2, GREEN) + line(RAIL, 1.3, 7.2, 1.3, 2, GREEN);
  s += rect(5.2, 5.0, 7.1, 7.0, "#fff", MID, 1.1, 0.06) + rect(4.1, -2.1, 4.1, -2.1) + rect(5.35, -7.0, 7.15, -5.15, "#fff", MID, 1.1, 0.06) + rect(5.45, -3.9, 5.9, -2.3, "#fff", MID, 1) + rect(2.05, 6.58, 3.65, 7.03, "#fff", MID, 1) + circ(2.45, 6.8, 0.17, "#fff", MID) + circ(3.25, 6.8, 0.17, "#fff", MID) + rect(1.09, 5.2, 1.91, 6.9, "#fff", MID, 1, 0.2) + rect(2.15, 5.1, 2.55, 5.66, "#fff", MID, 1, 0.12);
  // the other bath, the gallery seat, wardrobe, desks and the terrace
  s += rect(6.15, -2.78, 6.95, -2.3, "#fff", MID, 1) + circ(6.55, -2.55, 0.18, "#fff", MID) + rect(7.35, -2.85, 7.75, -2.3, "#fff", MID, 1, 0.12) + rect(7.3, -3.93, 8.2, -3.07, "#fff", MID, 1) + rect(4.05, -1.3, 4.55, 1.9, "#fff", MID, 1) + rect(6.3, 2.84, 8.2, 3.4, "#fff", MID, 1) + rect(5.4, 2.88, 6.17, 3.63, "#fff", MID, 1, 0.1) + rect(7.75, 4.2, 8.21, 5.7, "#fff", MID, 1) + rect(7.72, -6.02, 8.24, -4.68, "#fff", MID, 1);
  s += rect(-3.5, 4.3, -1.6, 5.2, "#fff", "#7d9276", 1) + circ(-0.75, 6.35, 0.28, "#fff", "#7d9276") + circ(0.25, 6.15, 0.28, "#fff", "#7d9276") + circ(-0.25, 5.85, 0.22, "#fff", "#7d9276") + spiral();
  s += circ(-3.1, 6.3, 0.56, "#fff", "#7d9276") + circ(0.5, 5.45, 0.25, "#dfe9d6", "#7d9276");
  return s + UPPER.map(wall).join("") + drum() + stair(1, true) + names(ROOMS_UP.filter(([n]) => n !== "Gallery")) + (([x, y]) => `<text transform="translate(${x} ${y}) rotate(-90)" font-size="13.5" font-weight="600" fill="${INK}" text-anchor="middle">Gallery</text>`)(P(5.1, 0.3)) + dims([-8.7, -3.9, 3.9, 8.4], 9.1, 7.4);
}
const vaultPath = (x0, x1, y, t = 0) => { const r = (x1 - x0) / 2 + t, a = P(x0 - t, y), b = P(x1 + t, y); return `M${a}A${r * S} ${r * S} 0 0 1 ${b}`; };
const person = (x, y, c = CLAY) => { const [X, Y] = P(x, y); return `<g transform="translate(${X} ${Y}) scale(${S / 40})" fill="${c}"><circle cy="-61" r="5.6"/><path d="M-7 -53q7 -5 14 0l3 26h-5l-1 27h-3l-1 -24l-1 24h-3l-1 -27h-5z"/></g>`; };
function section() { // A-A, looking north, y is height above the court floor
  const g = -H.plinth, F = H.floor; let s = rect(-12, g - 0.9, 12, g, "#dfe7d8", "none") + line(-12, g, 12, g, 2.2, INK);
  s += rect(-8.85, g, 9.75, 0, INK, INK, 0.6) + rect(-2.4, -0.15, 2.4, 0.02, "#fdfefb", "none") + rect(-1.75, g - 0.5, 0.35, -0.1, "#8ea384", "none");
  s += tree(-0.7, 4.7, 2.5, 3) + line(-0.7, 0, -0.55, 3.2, 7, "#8a7a5c") + line(-0.6, 2.4, -1.6, 4.2, 4, "#8a7a5c") + line(-0.6, 2.4, 0.4, 4.4, 4, "#8a7a5c");
  // hall
  for (const x of [-8.7, -3.9]) s += rect(x - 0.15, 0, x + 0.15, H.hall, INK, INK, 0.5);
  s += `<path d="${vaultPath(-8.7, -3.9, H.hall, 0.15)}L${P(-4.05, H.hall)}A${2.25 * S} ${2.25 * S} 0 0 0 ${P(-8.55, H.hall)}Z" fill="${INK}"/>` + `<path d="${vaultPath(-8.1, -4.5, H.hall)}Z" fill="#eaf1f0" stroke="${MID}"/>` + [-7.2, -6.3, -5.4].map((x) => line(x, H.hall, x, H.hall + Math.sqrt(1.8 ** 2 - (x + 6.3) ** 2), 0.8, MID)).join("");
  s += rect(-8.4, 0, -4.2, 2.1, "#f7faf2", "none") + rect(-7.35, 0, -5, 0.9, "#fff", MID) + rect(-8.3, 1.3, -4.3, 2.0, "#e4ece4", MID, 0.8);
  // gallery roofs, clay tile
  for (const k of [-1, 1]) { s += poly([[k * 3.9, 3.35], [k * 2.05, 2.45], [k * 2.05, 2.32], [k * 3.9, 3.2]], CLAY, INK, 0.6) + rect(k * 2.4 - 0.12, 0, k * 2.4 + 0.12, 2.42, "#fff", INK, 1.2) + rect(k * 2.4 - 0.2, 2.2, k * 2.4 + 0.2, 2.42, "#fff", INK, 1) + rect(k * 2.4 - 0.2, 0, k * 2.4 + 0.2, 0.18, "#fff", INK, 1); }
  s += rect(-3.75, 0, -2.5, 2.4, "none", "none") + [-0.8, 0.8].map((x) => rect(x - 0.1, 0, x + 0.1, 2.4, "none", SOFT, 0.8)).join("");
  // beyond: north wing and the terrace
  s = s + rect(-3.75, F, 0.9, F + 0.9, "none", SOFT, 0.8) + rect(0.9, F, 3.9, F + H.upper, "none", SOFT, 0.9);
  // east wing, stair hall, drum
  s += rect(3.75, 0, 4.05, 0.02) + rect(3.75, H.floor - 0.15, RAIL, H.floor, INK, INK) + rect(3.75, H.door + 0.3, 4.05, F, INK, INK) + rect(3.8, F, 4.0, F + 0.95, "none", GREEN, 1.4) + line(RAIL, F, RAIL, F + 0.95, 2, GREEN);
  s += rect(9.45, 0, 9.75, 7.1, INK, INK) + rect(9.45, 1.1, 9.75, 2.9, "#fdfefb", GREEN, 1) + rect(9.45, 4.2, 9.75, 6.0, "#fdfefb", GREEN, 1) + rect(4.95, 7.0, 9.95, 7.2, INK, INK) + `<path d="M${P(6.2, 7.2)}Q${P(7.4, 8.1)} ${P(8.6, 7.2)}Z" fill="#eaf1f0" stroke="${GREEN}" stroke-width="1.4"/>`;
  s += rect(3.75, F + 2.1, 4.05, F + H.upper, INK, INK) + `<path d="${vaultPath(3.9, 8.4, F + H.upper, 0.15)}" fill="none" stroke="${SOFT}" stroke-width="1.2"/>` + rect(3.75, F + H.upper, 5.1, F + H.upper + 0.15, INK, INK) + rect(4.95, F + H.upper, 5.1, 7.1, INK, INK);
  const { x, y, outer, inner, risers } = DRUM, rise = F / risers;
  let hand = []; for (let i = 0; i < risers - 1; i++) { const a = -Math.PI / 2 + (Math.PI * (i + 0.5)) / (risers - 1), r = 1.6, X = x + r * Math.cos(a); if (Math.sin(a) > -1) s += rect(X - 0.24 - 0.3 * Math.abs(Math.sin(a)), (i + 1) * rise - 0.06, X + 0.24 + 0.3 * Math.abs(Math.sin(a)), (i + 1) * rise, CLAY, INK, 0.5); hand.push(P(x + inner * Math.cos(a), (i + 1) * rise + 0.92)); }
  s += `<polyline points="${hand.join(" ")}" fill="none" stroke="${GREEN}" stroke-width="2.4"/>`;
  s += person(-5.0, 0) + person(4.6, 0, GREEN) + person(4.55, F, CLAY) + tree(-10.7, 2.6, 1.3, 2) + line(-10.7, g, -10.7, 2, 4, "#8a7a5c") + tree(11, 2.4, 1.1, 5) + line(11, g, 11, 1.8, 4, "#8a7a5c");
  const lv = (yy, t) => line(-12.2, yy, -11.6, yy, 0.8, MID) + text(-12.3, yy - 0.1, t, 11, MID, 500, "end"); s += lv(0, "+0.45") + lv(F, "+3.75") + lv(H.hall + 2.4, "+5.55") + lv(F + H.upper + 2.25, "+8.40") + lv(g, "0.00");
  const lab = (a, b, t) => text(a, b, t, 12.5, INK, 600); return s + lab(-6.3, 2.35, "Dining") + lab(0.95, 1.2, "Court") + lab(5.5, 2.55, "Stair hall") + lab(6.0, 6.35, "") ;
}
function south() { // from the lane
  const g = -H.plinth, F = H.floor, wallC = "#f6efe6", tile = "#cf7a52"; let s = rect(-12, g - 0.9, 12, g, "#dfe7d8", "none");
  // east wing, two storeys, higher vault, drum behind
  s += rect(8.4, 0, 9.75, 7.2, "#efe4d6", INK, 1) + rect(8.75, 4.2, 9.35, 6.0, "#dfeaea", MID, 0.9) + rect(8.75, 1.1, 9.35, 2.9, "#dfeaea", MID, 0.9);
  s += `<path d="M${P(3.75, g)}V${P(0, F + H.upper)[1]}A${2.4 * S} ${2.4 * S} 0 0 1 ${P(8.55, F + H.upper)}V${P(0, g)[1]}Z" fill="${wallC}" stroke="${INK}" stroke-width="1.6"/>` + `<path d="${vaultPath(3.9, 8.4, F + H.upper, 0.42)}L${P(8.55, F + H.upper)}A${2.4 * S} ${2.4 * S} 0 0 0 ${P(3.75, F + H.upper)}Z" fill="${tile}" stroke="${INK}"/>`;
  s += `<path d="${vaultPath(4.65, 7.65, F + H.upper)}V${P(0, F + 0.9)[1]}H${P(4.65, 0)[0]}Z" fill="#dfeaea" stroke="${INK}" stroke-width="1.2"/>` + [5.4, 6.15, 6.9].map((x) => line(x, F + 0.9, x, F + H.upper + Math.sqrt(1.5 ** 2 - (x - 6.15) ** 2), 1, INK)).join("") + line(4.65, F + H.upper, 7.65, F + H.upper, 1.4) + rect(4.4, F + 0.55, 7.9, F + 0.9, tile, INK, 0.8);
  s += rect(4.95, 0.75, 7.35, 2.3, "#dfeaea", INK, 1.2) + line(6.15, 0.75, 6.15, 2.3, 1) + poly([[4.55, 2.55], [7.75, 2.55], [7.95, 2.3], [4.35, 2.3]], tile, INK, 0.9);
  // tree over the court
  s = tree(-0.7, 5.2, 2.7, 3) + s;
  // west wing, the hall gable
  s += `<path d="M${P(-8.85, g)}V${P(0, H.hall)[1]}A${2.55 * S} ${2.55 * S} 0 0 1 ${P(-3.75, H.hall)}V${P(0, g)[1]}Z" fill="${wallC}" stroke="${INK}" stroke-width="1.6"/>` + `<path d="${vaultPath(-8.7, -3.9, H.hall, 0.45)}L${P(-3.75, H.hall)}A${2.55 * S} ${2.55 * S} 0 0 0 ${P(-8.85, H.hall)}Z" fill="${tile}" stroke="${INK}"/>`;
  s += `<path d="${vaultPath(-8.1, -4.5, H.hall)}Z" fill="#dfeaea" stroke="${INK}" stroke-width="1.2"/>` + [-7.2, -6.3, -5.4].map((x) => line(x, H.hall, x, H.hall + Math.sqrt(1.8 ** 2 - (x + 6.3) ** 2), 1, INK)).join("") + rect(-7.8, 0, -4.8, 2.25, "#dfeaea", INK, 1.2) + [-7.05, -6.3, -5.55].map((x) => line(x, 0, x, 2.25, 1, INK)).join("");
  // verandah
  s += rect(-3.75, 0, 3.75, 3.2, "#efe4d6", INK, 0.8) + rect(-0.75, 0, 0.75, 2.2, "#8a4b2e", INK, 1.2) + line(0, 0, 0, 2.2, 1, "#f6efe6") + [-1, 1].map((k) => `<path d="M${P(k * 2.4 - 0.5, 0.9)}V${P(0, 1.7)[1]}A${0.5 * S} ${0.5 * S} 0 0 1 ${P(k * 2.4 + 0.5, 1.7)}V${P(0, 0.9)[1]}Z" fill="#dfeaea" stroke="${INK}"/>`).join("");
  s += poly([[-3.75, 3.35], [3.75, 3.35], [4.05, 2.35], [-4.05, 2.35]], tile, INK, 1.2) + Array.from({ length: 30 }, (_, i) => { const t = (i + 0.5) / 30; return line(-3.75 + 7.5 * t, 3.35, -4.05 + 8.1 * t, 2.35, 0.5, "#a9542f"); }).join("") + [-3.4, -1.65, 1.65, 3.4].map((x) => rect(x - 0.13, 0, x + 0.13, 2.35, "#fdfefb", INK, 1.2) + rect(x - 0.22, 2.15, x + 0.22, 2.35, "#fdfefb", INK, 1)).join("") + rect(-4.1, g, 4.1, 0, "#d9d2c4", INK, 1) + rect(-1.3, g, 1.3, g + 0.15, "#efe9dc", INK, 0.8) + rect(-1.2, g + 0.15, 1.2, g + 0.3, "#efe9dc", INK, 0.8);
  s += line(-12, g, 12, g, 2.2) + person(-0.2, 0, CLAY) + person(2.3, g, GREEN) + tree(-10.5, 2.4, 1.4, 2) + line(-10.5, g, -10.5, 1.6, 4, "#8a7a5c") + tree(10.9, 2.0, 1.2, 5) + line(10.9, g, 10.9, 1.4, 4, "#8a7a5c");
  return s;
}

/** Puts a drawing on the sheet: its window in metres, its scale, and where its top left corner goes. */
const place = (draw, scale, [x0, y0, x1, y1], px, py) => { const before = S; S = scale; const w = n((x1 - x0) * S), h = n((y1 - y0) * S), [a, b] = P(x0, y1), body = draw(); S = before; return `<svg x="${px}" y="${py}" width="${w}" height="${h}" viewBox="${a} ${b} ${w} ${h}" overflow="hidden">${body}</svg>`; };
/** Words on the paper, in sheet pixels. */
const say = (x, y, t, s = 16, col = INK, w = 450, a = "start") => `<text x="${x}" y="${y}" font-size="${s}" fill="${col}" font-weight="${w}" text-anchor="${a}">${t}</text>`;
const rule = (x, y, w, col = "#d3ddcc") => `<path d="M${x} ${y}h${w}" stroke="${col}"/>`;
const table = (x, y, w, head, rows, step = 32) => say(x, y, head, 18, INK, 600) + rows.map(([a, b], i) => rule(x, y + 16 + i * step, w) + say(x, y + 37 + i * step, a, 15.5, INK, 500) + say(x + w, y + 37 + i * step, b, 15.5, MID, 450, "end")).join("");
const notes = (x, y, head, rows, step = 24) => say(x, y, head, 18, INK, 600) + rows.map((t, i) => say(x, y + 30 + i * step, t, 15.5, SUB)).join("");
const SUB = "#4c6459";
const compass = (x, y) => `<g transform="translate(${x} ${y})"><circle r="22" fill="none" stroke="${MID}"/><path d="M0 -19L8 13 0 7 -8 13Z" fill="${INK}"/>${say(0, -30, "N", 15, INK, 600, "middle")}</g>`;
/** A size with its two ticks. Vertical when only y changes. */
const size = (x0, y0, x1, y1, t) => { const [a, b] = P(x0, y0), [c, d] = P(x1, y1), up = a === c; return `<path d="M${a} ${b}L${c} ${d}" stroke="${MID}" stroke-width=".8"/>` + [[a, b], [c, d]].map(([p, q]) => `<path d="M${p - 4} ${q + 4}l8 -8" stroke="${INK}" stroke-width="1.3"/>`).join("") + `<text ${up ? `transform="translate(${a - 7} ${(b + d) / 2}) rotate(-90)"` : `x="${(a + c) / 2}" y="${b - 7}"`} font-size="13" fill="${MID}" text-anchor="middle">${t}</text>`; };

const PLAN = [31.4, [-10.8, -9.3, 11.1, 9.8], 36, 30];
/** Where a point of the plan lands on the sheet, in percent. */
export const pinOnPlan = (x, y) => [((PLAN[2] + (x - PLAN[1][0]) * PLAN[0]) / 1200) * 100, ((PLAN[3] + (PLAN[1][3] - y) * PLAN[0]) / 750) * 100];

const kitchenPlan = (rev) => () => { const b = rev === "B"; let s = rect(-8.55, 2.9, -4.05, 7.05, "#fdfefb", "none"); for (let i = 0; i < 10; i++) for (let j = 0; j < 9; j++) if ((i + j) % 2) s += rect(-8.55 + i * 0.45, 2.95 + j * 0.45, -8.1 + i * 0.45, 3.4 + j * 0.45, "#eef3e8", "none");
  s += [GROUND[1], GROUND[2], GROUND[5]].map(wall).join("") + rect(-4.05, 2.9, -3.75, 3.9, INK, INK);
  s += rect(-8.55, 6.42, -4.05, 7.05, "#fff", INK, 1.2) + rect(-8.55, 3.62, -7.95, 6.42, "#fff", INK, 1.2) + rect(-6.91, 6.53, -6.19, 6.95, "#eef3e8", MID, 1, 0.05) + circ(-6.55, 6.92, 0.04, b ? "#c08a2e" : MID, "none") + rect(-8.51, 4.84, -8.01, 5.46, "#eef3e8", MID, 1, 0.04) + [[-8.4, 5.31], [-8.12, 5.31], [-8.4, 4.99], [-8.12, 4.99]].map(([x, y]) => circ(x, y, 0.085)).join("") + rect(-4.75, 6.38, -4.09, 7.03, "#fff", INK, 1.2, 0.04) + text(-4.42, 6.62, "Fridge", 12, MID);
  const [cx, w] = b ? [-6.1, 2.1] : [-6.05, 1.55]; s += rect(cx - w / 2, 4.45, cx + w / 2, 5.31, b ? "#e4e6d8" : "#f4ead6", INK, 1.8, 0.03) + text(cx, 4.81, "Island", 15, INK, 600) + (b ? [-6.75, -6.1, -5.45] : [-6.4, -5.7]).map((x) => circ(x, 4.21, 0.17, "#fff", INK, 1)).join("");
  return s + size(cx - w / 2, 3.72, cx + w / 2, 3.72, Math.round(w * 1000)) + size(-8.55, 3.12, -4.05, 3.12, "4500") + size(cx + w / 2 + 0.24, 4.45, cx + w / 2 + 0.24, 5.31, "860") + size(cx + w / 2 + 0.24, 5.31, cx + w / 2 + 0.24, 6.42, "1110"); };
const kitchenWall = (rev) => () => { const b = rev === "B"; let s = rect(-8.55, 0, -4.05, 2.7, "#fdfefb", INK, 1.2) + rect(-8.7, -0.12, -3.9, 0, INK, INK);
  // counter, doors, the wall behind it, window, shelves, tap, fridge
  if (b) for (let i = 0; i < 13; i++) for (let j = 0; j < 4; j++) s += rect(-8.55 + i * 0.3, 0.92 + j * 0.135, Math.min(-8.25 + i * 0.3, -4.75), 1.055 + j * 0.135, j % 2 ? "#e9e8dc" : "#dfe2d3", MID, 0.6); else for (let i = 0; i < 21; i++) s += rect(-8.55 + i * 0.181, 0.92, -8.369 + i * 0.181, 1.46, i % 2 ? "#ecd2b0" : "#e6c79e", CLAY, 0.6);
  s += rect(-8.55, 0, -4.75, 0.08, "#dfe7d8", MID, 0.8) + Array.from({ length: 7 }, (_, i) => rect(-8.5 + i * 0.535, 0.1, -8.0 + i * 0.535, 0.84, b ? "#e2eedf" : "#f6efdf", INK, 0.9) + line(-8.36 + i * 0.535, 0.73, -8.14 + i * 0.535, 0.73, 2, b ? "#c08a2e" : MID)).join("") + rect(-8.55, 0.86, -4.75, 0.92, INK, INK);
  s += rect(-7.65, 1.5, -5.55, 2.4, "#eaf1f0", INK, 1.6) + [-6.95, -6.25].map((x) => line(x, 1.5, x, 2.4, 1)).join("") + [[-8.4, -7.8], [-5.42, -4.85]].map(([p, q]) => [1.5, 1.95].map((h) => rect(p, h, q, h + 0.04, "#e6c79e", INK, 0.9) + [0, 1, 2].map((i) => rect(p + 0.08 + i * 0.17, h + 0.04, p + 0.18 + i * 0.17, h + 0.15 + 0.03 * (i % 2), "#fff", MID, 0.8)).join("")).join("")).join("") + rect(-4.75, 0, -4.09, 1.9, "#fff", INK, 1.2, 0.03) + line(-4.75, 1.25, -4.09, 1.25, 1) + line(-4.67, 1.33, -4.67, 1.7, 2, MID) + line(-4.67, 0.75, -4.67, 1.15, 2, MID);
  const [tx, ty] = P(-6.55, 0.92), q = S / 100; s += `<path d="M${tx} ${ty}v${-28 * q}q0 ${-12 * q} ${12 * q} ${-12 * q}t${12 * q} ${12 * q}v${5 * q}" fill="none" stroke="${b ? "#a8741c" : MID}" stroke-width="4"/>`;
  return s + size(-8.86, 0, -8.86, 0.92, "920") + size(-8.86, 0.92, -8.86, 1.46, "540") + size(-8.55, -0.42, -4.75, -0.42, "3800") + size(-4.75, -0.42, -4.05, -0.42, "700"); };
const kitchen = (rev) => { const b = rev === "B"; return say(56, 70, "Plan", 18, INK, 600) + place(kitchenPlan(rev), 100, [-8.95, 2.8, -3.75, 7.45], 44, 92) + say(620, 70, "North wall", 18, INK, 600) + place(kitchenWall(rev), 100, [-9.15, -0.62, -3.85, 2.8], 604, 96) + notes(620, 492, b ? "Rev B" : "Rev A", b ? ["Stone splashback, 300 x 135 courses.", "Island 2100 long, stone top, three stools.", "Brass tap and pulls."] : ["Timber splashback, 180 boards.", "Island 1550 long, pale top, two stools.", "Lighter oak doors."]); };

const stairPlan = () => rect(3.9, -2.1, 7.2, 2.7, "#fdfefb", "none") + circ(DRUM.x, DRUM.y, DRUM.r, "#fdfefb", "none") + [GROUND[12], GROUND[16], GROUND[18]].map(wall).join("") + drum() + stair() + size(DRUM.x, -2.75, DRUM.x + DRUM.inner, -2.75, "1050") + size(DRUM.x + DRUM.inner, -2.75, DRUM.x + DRUM.outer, -2.75, "1100") + text(5.2, 0.45, "Stair hall", 16, INK, 600);
const flight = () => { const k = DRUM.risers, r = H.floor / k, t = 0.28, slab = (x, y, w, h, c, ex) => rect(x, y, x + w, y - h, c, INK, ex ?? 1); let s = rect(-0.9, 0, 6.1, -0.14, INK, INK) + rect(k * t - t, H.floor, 6.1, H.floor - 0.15, INK, INK), hand = [];
  for (let i = 1; i < k; i++) { const x = (i - 1) * t, y = i * r, low = i <= 11; if (!low) s += poly([[x, y - 0.045], [x + 0.03, y - 0.045], [x + 0.03, y - r], [x, y - r]], "#e6c79e", INK, 0.8); s += slab(x - 0.02, y, t + 0.05, 0.045, "#e0b489") + line(x + t / 2, y, x + t / 2, y + 0.9, 1.1, MID); hand.push(P(x + t / 2, y + 0.9)); }
  s += `<polyline points="${hand.join(" ")}" fill="none" stroke="${CLAY}" stroke-width="5" stroke-linecap="round"/>` + `<polyline points="${Array.from({ length: k - 1 }, (_, i) => P(i * t + t / 2, (i + 1) * r - 0.13)).join(" ")}" fill="none" stroke="${INK}" stroke-width="3"/>`;
  s += [5.35, 5.6, 5.85].map((x) => line(x, H.floor, x, H.floor + 0.9, 1.1, MID)).join("") + line(5.2, H.floor + 0.9, 6.0, H.floor + 0.9, 5, CLAY) + person(-0.5, 0, GREEN);
  s += size(4 * t, 0.36, 5 * t, 0.36, "280") + size(5.95, 0, 5.95, H.floor, "3300") + size(-0.02, r, -0.02, r + 0.9, "900");
  return s + text(1.2, 2.6, "Open risers", 14, GREEN, 600) + line(1.2, 2.5, 1.62, 1.38, 1, GREEN) + text(3.2, 0.95, "Closed risers", 14, SUB, 600) + line(3.4, 1.12, 3.72, 2.24, 1, SUB); };
const stairSheet = () => say(56, 70, "Plan", 18, INK, 600) + place(stairPlan, 74, [3.5, -3.05, 10, 2.95], 40, 92) + say(590, 70, "The flight, opened flat along the middle of the tread", 18, INK, 600) + place(flight, 80, [-1.05, -0.3, 6.25, 4.45], 572, 100) + notes(590, 530, "Materials", ["Teak treads on a steel string, teak handrail at 900.", "19 risers of 174, 280 on the walking line.", "Lower flight open, so light from the drum windows reaches the hall."]);

const shelves = () => { const w = "#fdfefb", D = "#a8683a"; let s = rect(2.9, 0, 7.05, 2.7, w, INK, 1.2) + rect(2.75, -0.12, 7.2, 0, INK, INK) + rect(4.05, 0.95, 5.85, 2.3, "#eaf1f0", INK, 1.8) + [4.65, 5.25].map((x) => line(x, 0.95, x, 2.3, 1)).join(""); const hs = [0.1, 0.47, 0.84, 1.21, 1.56, 1.9, 2.22, 2.52]; let k = 7; const rnd = () => (k = (k * 233 + 49297) % 233280) / 233280;
  const bay = (a, b, list) => { s += rect(a, 0.03, b, list.at(-1), "none", D, 2.2); list.forEach((h, i) => { s += line(a, h, b, h, 2.2, D); if (i === list.length - 1) return; let x = a + 0.05; const room = list[i + 1] - h - 0.06; while (x < b - 0.12) { const t = 0.03 + rnd() * 0.035; if (rnd() < 0.84) s += rect(x, h + 0.01, x + t, h + room * (0.66 + 0.3 * rnd()), ["#1f5a43", "#c0643c", "#e8d9b8", "#dfe9d6", "#e0a63a"][Math.floor(rnd() * 5)], INK, 0.5); x += t + 0.004; } }); };
  bay(2.92, 3.48, hs); bay(3.48, 4.04, hs); bay(5.86, 6.42, hs); bay(6.42, 7.0, hs); bay(4.04, 4.95, [0.1, 0.46, 0.82]); bay(4.95, 5.86, [0.1, 0.46, 0.82]);
  return s + size(2.6, 0, 2.6, 0.82, "820") + size(2.6, 0.82, 2.6, 2.52, "1700") + size(2.92, -0.42, 4.04, -0.42, "1120") + size(4.04, -0.42, 5.86, -0.42, "1820") + size(5.86, -0.42, 7.0, -0.42, "1140"); };
const studyPlan = () => rect(3.9, 2.7, 8.4, 7.2, "#fdfefb", "none") + [GROUND[12 + 0], GROUND[13], GROUND[14], GROUND[15], GROUND[16], GROUND[17]].filter(Boolean).map(wall).join("") + rect(7.8, 2.9, 8.2, 7.0, "#f0dcc4", INK, 1.2) + [3.48, 4.04, 4.95, 5.86, 6.42].map((y) => line(7.8, y, 8.2, y, 0.9)).join("") + rect(4.6, 4.3, 7.5, 6.4, "#f7ece4", CLAY, 0.8) + rect(5.18, 5.15, 6.93, 5.95, "#fff", INK, 1.2, 0.03) + chair(6.0, 6.3, 0) + rect(4.2, 4.15, 4.95, 4.9, "#fff", INK, 1.1, 0.14) + circ(4.42, 5.35, 0.24, "#fff") + circ(4.4, 6.75, 0.28, "#dfe9d6", "#7d9276") + text(6.35, 4.6, "Study", 16, INK, 600) + size(4.05, 2.22, 8.25, 2.22, "4200");
const study = () => say(56, 70, "Plan", 18, INK, 600) + place(studyPlan, 88, [3.7, 2.15, 8.85, 8.1], 56, 86) + say(610, 70, "East wall", 18, INK, 600) + place(shelves, 108, [2.25, -0.62, 7.25, 2.8], 594, 96) + notes(610, 520, "Study wall", ["Teak shelves 400 deep, either side of the window.", "Desk faces the court. A ladder runs on a brass rail.", "Stands as drawn until the puja room is agreed."]);

const paving = () => { let s = rect(-3.9, -3.9, 3.9, 3.9, "#f3f6ee", "none") + rect(-2.4, -2.4, 2.4, 2.4, "#e6eddf", INK, 1.6) + rect(-2.25, -2.25, 2.25, 2.25, "none", GREEN, 5); for (let v = -1.8; v < 2; v += 0.6) s += line(v, -2.2, v, 2.2, 0.8, "#8fa38f") + line(-2.2, v, 2.2, v, 0.8, "#8fa38f");
  s += circ(-0.5, 0.4, 1.18, "#f2e3d3", CLAY, 1.4) + circ(-0.5, 0.4, 0.96, "#d9e6cd", MID, 1) + tree(-0.5, 0.4, 0.85, 3); for (const x of [-2.4, -0.8, 0.8, 2.4]) for (const y of [-2.4, -0.8, 0.8, 2.4]) if (Math.abs(x) > 2 || Math.abs(y) > 2) s += circ(x, y, 0.13, INK, INK);
  for (const [x, y, X, Y] of [[1.0, 0.4, 1.9, 0.4], [-0.5, -1.0, -0.5, -1.9], [-1.75, 0.4, -2.1, 0.4], [-0.5, 1.7, -0.5, 2.1]]) { const a = Math.atan2(-(Y - y), X - x) * 57.3, [p, q] = P(X, Y); s += line(x, y, X, Y, 1.8, GREEN) + `<path transform="translate(${p} ${q}) rotate(${a})" d="M4 0l-11 -5v10z" fill="${GREEN}"/>`; }
  return s + rect(1.05, 0.52, 1.85, 0.78, "#e6eddf", "none") + text(1.45, 0.57, "1 : 100", 13, GREEN, 600) + size(-2.4, -2.85, 2.4, -2.85, "4800") + size(-2.85, -2.4, -2.85, 2.4, "4800") + size(0.6, -1.5, 1.2, -1.5, "600"); };
const slot = () => { let s = rect(-1.1, -0.9, 1.1, -0.06, "#e8e2d4", "none") + rect(-1.1, -0.18, -0.12, -0.03, "#d6e0d2", INK, 1) + rect(0.12, -0.18, 1.1, -0.03, "#d6e0d2", INK, 1) + poly([[-0.24, -0.18], [-0.12, -0.18], [-0.12, -0.55], [0.12, -0.55], [0.12, -0.18], [0.24, -0.18], [0.24, -0.67], [-0.24, -0.67]], "#b9c2b2", INK, 1) + rect(-0.03, -0.03, 0.03, -0.18, "#fff", GREEN, 1.4); return s + size(-0.12, 0.12, 0.12, 0.12, "240"); };
const court = () => say(56, 70, "Court, set out from the south west pillar", 18, INK, 600) + place(paving, 88, [-3.25, -3.2, 3.0, 2.75], 48, 88) + say(680, 70, "Slot drain", 18, INK, 600) + place(slot, 200, [-1.1, -0.72, 1.1, 0.3], 680, 90) + table(680, 344, 460, "Stone and falls", [["Kota, leather finish", "600 x 600 x 30"], ["Joints", "6, grey grout"], ["Fall to the slot", "1 in 100"], ["Planter, brick with a stone top", "1180 radius"]]) + notes(680, 544, "Keep the mango opening unpaved.", ["Confirm the falls on site before the first stone is laid."]);

const elevation = () => { const g = -H.plinth, lv = (y, t) => line(10.3, y, 10.85, y, 0.9, MID) + text(10.95, y - 0.09, t, 13, MID, 500, "start"); return south().replace(tree(10.9, 2.0, 1.2, 5), "").replace(line(10.9, g, 10.9, 1.4, 4, "#8a7a5c"), "") + lv(0, "+0.45") + lv(H.floor, "+3.75") + lv(H.floor + H.upper, "+6.15") + lv(H.floor + H.upper + 2.67, "+8.82"); };

const SHEETS = {
  "A-101": (rev) => place(() => ground(rev), ...PLAN) + compass(1128, 84) + table(784, 76, 280, "Rooms", rev === "A" ? [["Living and dining", "4.5 x 10.1"], ["Kitchen", "4.5 x 4.2"], ["Court", "4.8 x 4.8"], ["Study", "4.2 x 4.2"], ["Bedroom 1", "4.2 x 3.0"]] : [["Living", "4.5 x 5.9"], ["Dining", "4.5 x 4.2"], ["Kitchen", "4.5 x 4.2"], ["Court", "4.8 x 4.8"], ["Verandah", "7.5 x 3.3"], ["Study", "4.2 x 4.2"], ["Bedroom 1", "4.2 x 3.0"], ["Utility", "3.1 x 3.0"], ["Sit-out", "2.7 x 3.0"]]) + (rev === "A" ? notes(784, 330, "First pass", ["Living and dining share one room.", "The stair sits on the west side of the", "court, inside the mango’s root line."]) : notes(784, 462, "Rev B", ["Three arches open the living room to", "the court. The stair moves east, into", "its own drum, clear of the mango roots."])) + say(784, 622, "Sizes on the plan are in millimetres, rooms in metres.", 13.5, MID),
  "A-102": () => place(first, ...PLAN) + compass(1128, 84) + table(784, 76, 280, "Rooms", [["Bedroom 2", "4.2 x 4.2"], ["Bedroom 3", "4.2 x 3.0"], ["Terrace", "4.5 x 3.0"], ["Bath", "2.7 x 2.0"], ["Gallery", "over the stair hall"]]) + notes(784, 330, "Roofs", ["Clay tile vaults over the hall and", "the east wing, lean-to tiles around", "the court, which stays open to the sky."]) + say(784, 622, "Finished floor +3.75", 13.5, MID),
  "A-201": () => place(elevation, 42, [-12.4, -1.35, 12.4, 9.0], 79, 62) + notes(80, 560, "From the lane", ["A deep verandah between the two vaulted wings. The boundary wall stays below", "eye level, so the mango can be seen over the roof."]) + say(1120, 590, "Levels in metres", 13.5, MID, 450, "end"),
  "A-302": () => place(section, 42, [-13.2, -1.35, 12.2, 8.9], 66, 62) + notes(80, 560, "Section A-A, looking north", ["The court is open to the sky and one step below the gallery. Rain leaves the tiles", "for the slot drain along the edge of the stone."]) + say(1120, 590, "Levels in metres", 13.5, MID, 450, "end"),
  "A-301": stairSheet,
  "ID-04": kitchen,
  "ID-05": study,
  "L-01": court,
};
/** The drawing on a sheet as SVG, or nothing when this house has no such sheet. */
export const drawSheet = (no, rev = "Rev A") => SHEETS[no]?.(rev.slice(-1));
