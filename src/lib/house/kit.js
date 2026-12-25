// @ts-nocheck
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
// Small parts are collected by group, shape and material, then drawn together.
// style "blocks" makes every round thing out of boxes. style "true" keeps its real shape.
export function kit(style) {
  const truly = style === "true", bins = new Map(), loose = [], o = new T.Object3D(), col = new T.Color();
  let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, r = (a, b) => a + (b - a) * rnd(), pick = (a) => a[Math.floor(rnd() * a.length)];
  const mats = {
    solid: new T.MeshLambertMaterial(), leaf: new T.MeshLambertMaterial({ side: T.DoubleSide }),
    glass: new T.MeshLambertMaterial({ transparent: true, opacity: 0.3, depthWrite: false }), sheer: new T.MeshLambertMaterial({ transparent: true, opacity: 0.72, side: T.DoubleSide }),
    lit: new T.MeshBasicMaterial(), shine: new T.MeshLambertMaterial({ emissive: 0x3a2200 }),
  };
  const geo = {}, G = (k, f) => (geo[k] ??= f());
  const box = () => G("box", () => new T.BoxGeometry()), soft = () => G("soft", () => new RoundedBoxGeometry(1, 1, 1, 3, 0.16)), bevel = () => G("bevel", () => new RoundedBoxGeometry(1, 1, 1, 1, 0.045));
  const cylG = (k, seg) => G("cyl" + k + "_" + seg, () => new T.CylinderGeometry(k, 1, 1, seg)), ballG = () => G("ball", () => new T.SphereGeometry(1, 20, 14));
  const leafG = () => G("leaf", () => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute([0, 0, 0, 0.32, 0.5, 0.09, 0, 1.15, 0, 0, 0, 0, 0, 1.15, 0, -0.32, 0.5, 0.09], 3)); g.computeVertexNormals(); return g; });
  const K = { style, truly, rnd, r, pick, T, group: "all", loose, mats };
  K.tint = (c, amt = 0.05) => { const h = {}; col.set(c).getHSL(h); return new T.Color().setHSL(h.h + r(-amt, amt) * 0.08, Math.min(1, h.s * (1 + r(-amt, amt))), Math.min(1, Math.max(0, h.l * (1 + r(-amt, amt))))); };
  function put(g, m, c, shadow = true) { const key = K.group + "|" + g.uuid + "|" + m + "|" + shadow; let b = bins.get(key); if (!b) bins.set(key, (b = { group: K.group, g, m, shadow, at: [], c: [] })); o.updateMatrix(); b.at.push(K.base ? K.base.clone().multiply(o.matrix) : o.matrix.clone()); b.c.push(new T.Color(c)); }
  const place = (x, y, z, a, b, c, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.scale.set(a, b, c); o.rotation.set(rx, ry, rz, "YXZ"); };
  /** A box standing on y. */
  K.box = (x, y, z, w, h, d, c, q = {}) => { place(x, y + h / 2, z, w, h, d, q.rx, q.ry, q.rz); put(truly && q.soft ? soft() : truly && q.bevel ? bevel() : box(), q.m || "solid", c, q.shadow); };
  /** A round post standing on y, or lying along x or z. q.top is the top radius as a share of r. */
  K.cyl = (x, y, z, R, h, c, q = {}) => {
    const lie = q.along === "x" ? [0, 0, Math.PI / 2] : q.along === "z" ? [Math.PI / 2, 0, 0] : [0, q.ry || 0, 0], cy = q.along ? y : y + h / 2;
    if (truly) { place(x, cy, z, R, h, R, ...lie); return put(cylG(q.top ?? 1, R > 0.35 ? 40 : R > 0.08 ? 20 : 10), q.m || "solid", c, q.shadow); }
    const t = ((q.top ?? 1) + 1) / 2, D = 2 * R * t, sizes = R < 0.07 ? [[1.72, 1.72]] : [[2, 0.86], [0.86, 2], [1.5, 1.5]];
    for (const [a, b] of sizes) { place(x, cy, z, (D * a) / 2, h * (a === 1.5 ? 1 : 0.995), (D * b) / 2, ...lie); put(box(), q.m || "solid", c, q.shadow); }
  };
  K.ball = (x, y, z, R, c, q = {}) => {
    const sy = q.sy ?? 1; if (truly) { place(x, y, z, R, R * sy, R, 0, q.ry || 0, 0); return put(ballG(), q.m || "solid", c, q.shadow); }
    for (const [a, b] of [[1.9, 0.9], [1.45, 1.55], [0.95, 1.95]]) { place(x, y, z, R * a, R * b * sy, R * a, 0, q.ry || 0, 0); put(box(), q.m || "solid", c, q.shadow); }
  };
  const A = new T.Vector3(), B = new T.Vector3(), up = new T.Vector3(0, 1, 0);
  K.beam = (a, b, w, c, q = {}) => { A.set(...a); B.set(...b).sub(A); const L = B.length(); o.position.copy(A).addScaledVector(B, 0.5); o.quaternion.setFromUnitVectors(up, B.normalize()); const rd = truly && q.round; o.scale.set(rd ? w / 2 : w, L + (q.over ?? 0), rd ? w / 2 : q.d ?? w); put(rd ? cylG(1, 10) : box(), q.m || "solid", c, q.shadow); };
  K.path = (p, w, c, q) => p.slice(1).forEach((b, i) => K.beam(p[i], b, w, c, { over: w * 0.5, ...q }));
  /** A turned shape. prof is [[radius, height], ...] */
  K.turn = (x, y, z, prof, c, q = {}) => {
    if (truly) { const g = new T.LatheGeometry(prof.map(([a, b]) => new T.Vector2(Math.max(a, 0.0005), b)), q.seg || 28); const m = new T.Mesh(g, q.mat || new T.MeshLambertMaterial({ color: c, side: T.DoubleSide, emissive: q.m === "shine" ? 0x3a2200 : 0 })); m.position.set(x, y, z); if (K.base) m.applyMatrix4(K.base); m.castShadow = m.receiveShadow = true; m.userData.group = K.group; loose.push(m); return; }
    for (let i = 1; i < prof.length; i++) { const [a, h0] = prof[i - 1], [b, h1] = prof[i]; if (h1 - h0 > 0.004) K.cyl(x, y + h0, z, (a + b) / 2, h1 - h0, c, q); }
  };
  K.mesh = (g, c, q = {}) => { const m = new T.Mesh(g, q.mat || new T.MeshLambertMaterial({ color: c, side: q.side ?? T.FrontSide })); if (K.base) m.applyMatrix4(K.base); m.castShadow = m.receiveShadow = true; m.userData.group = K.group; loose.push(m); return m; };
  /** Any shape, repeated. */
  K.inst = (g, x, y, z, c, q = {}) => { place(x, y, z, q.s ?? 1, q.sy ?? q.s ?? 1, q.s ?? 1, q.rx, q.ry, q.rz); put(g, q.m || "solid", c, q.shadow); };
  /** Leaves on a ball. */
  K.leaves = (x, y, z, R, cs, n, size = 0.16, sy = 0.8) => { for (let i = 0; i < n; i++) { const u = r(-1, 1), a = r(0, 6.283), k = Math.sqrt(1 - u * u), q = R * r(0.55, 1.02), s = size * r(0.7, 1.3); const X = x + k * Math.cos(a) * q, Y = y + u * q * sy, Z = z + k * Math.sin(a) * q; if (truly) { o.position.set(X, Y, Z); o.quaternion.setFromEuler(new T.Euler(r(-1.1, 1.1), a, r(-1.2, 1.2))); o.scale.set(s, s, s); put(leafG(), "leaf", K.tint(pick(cs), 0.12)); } else K.box(X, Y, Z, s * 1.15, s * 0.75, s * 1.15, K.tint(pick(cs), 0.12), { ry: r(0, 1.5) }); } };
  /** Long blades from one point: palms, snake plants, grass. */
  K.blades = (x, y, z, n, len, w, cs, lean = 0.7) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + r(-0.3, 0.3), l = len * r(0.75, 1.1), t = lean * r(0.5, 1.1), c = K.tint(pick(cs), 0.12); let p = [x, y, z]; for (let k = 1; k <= 4; k++) { const u = k / 4, q = [x + Math.cos(a) * l * t * u * u, y + l * (u - 0.35 * t * u * u * u), z + Math.sin(a) * l * t * u * u]; K.beam(p, q, w * (1.15 - u * 0.75), c, { d: w * 0.28, over: 0.02 }); p = q; } } };
  K.bake = (scene) => {
    const groups = {}, at = (n) => (groups[n] ??= scene.add(Object.assign(new T.Group(), { name: n })).children.at(-1)); let parts = 0, tris = 0;
    for (const b of bins.values()) { const m = new T.InstancedMesh(b.g, mats[b.m], b.at.length); b.at.forEach((x, i) => { m.setMatrixAt(i, x); m.setColorAt(i, b.c[i]); }); m.castShadow = b.shadow !== false && !["glass", "lit"].includes(b.m); m.receiveShadow = b.m !== "lit"; m.computeBoundingSphere(); at(b.group).add(m); parts += b.at.length; tris += ((b.g.index ? b.g.index.count : b.g.attributes.position.count) / 3) * b.at.length; }
    for (const m of loose) { at(m.userData.group).add(m); parts++; tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }
    bins.clear(); loose.length = 0; return { groups, parts, tris: Math.round(tris) };
  };
  K.at = (x, y, z, ry, f) => { const was = K.base, m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromAxisAngle(up, ry), new T.Vector3(1, 1, 1)); K.base = was ? was.clone().multiply(m) : m; f(); K.base = was; };
  return K;
}
export const INKED = 0x17362d, TEAK = 0xa8632f, DARKWOOD = 0x5e3522, BRASS = 0xe8ad3c, CREAM = 0xf7f0df, KOTA = 0x7f9c8c, MARBLE = 0xf2f3ec, OXIDE = 0xa33f2b, GREENS = [0x3f7d3f, 0x5d9b46, 0x2f6a45, 0x86b84d];
export const WALL = { white: { wall: 0xf6f0e2, low: 0xc0603a, trim: 0xc9683f, cap: 0x17362d } };
