// Cuy de cuerpo continuo con ropa ajustada a su anatomía. Sólo cambia el aspecto de Cuy.
import { Cuy } from '../characters/Cuy.js';
import { VisualSink } from '../render/Sink.js';

export const CUY_SCALE = 0.72; // más pequeño frente a los muebles
const lin = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255].map((v) => Math.pow(v / 255, 2.2));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const PIVOT = [0, 0.45, -0.55];
const TAU = Math.PI * 2;
// Secciones [z, centroY, radioX, radioY]
const TORSO = [[-1.2, 0.67, 0.0, 0.0], [-1.1, 0.72, 0.42, 0.39], [-0.7, 0.8, 0.66, 0.58], [-0.15, 0.78, 0.63, 0.55], [0.4, 0.82, 0.55, 0.51], [0.85, 0.9, 0.44, 0.43], [1.05, 0.92, 0.0, 0.0]];
const HEAD = [[-0.38, 0, 0, 0], [-0.24, 0.02, 0.4, 0.38], [0.08, 0.05, 0.5, 0.45], [0.4, 0, 0.4, 0.35], [0.64, -0.07, 0.29, 0.26], [0.79, -0.08, 0.18, 0.17], [0.84, -0.08, 0, 0]];
const cache = new Map();

function spline(keys, u, k) {
  const s = u * (keys.length - 1), i = Math.min(keys.length - 2, Math.floor(s)), t = s - i;
  const p = (n) => keys[Math.max(0, Math.min(keys.length - 1, n))][k];
  const a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2);
  return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
}
const point = (keys, u, a, grow) => [Math.cos(a) * (Math.max(0, spline(keys, u, 2)) + grow), spline(keys, u, 1) + Math.sin(a) * (Math.max(0, spline(keys, u, 3)) + grow), spline(keys, u, 0)];

// Superficie continua (cuerpo) o cascarón ajustado encima de ella (prenda)
function shell(T, keys, { u0 = 0, u1 = 1, a0 = 0, a1 = TAU, grow = 0, rings = 28, seg = 24, color, tufts = 0 }) {
  const pos = [], uv = [], idx = [], col = [];
  for (let r = 0; r <= rings; r++) {
    const u = u0 + (u1 - u0) * r / rings;
    for (let s = 0; s <= seg; s++) {
      const a = a0 + (a1 - a0) * s / seg, p = point(keys, u, a, grow);
      pos.push(...p); uv.push(s / seg, r / rings);
      if (color) col.push(...color(p[0], p[1], p[2], Math.sin(a)));
      if (r < rings && s < seg) { const i = r * (seg + 1) + s, n = seg + 1; idx.push(i, i + 1, i + n, i + 1, i + n + 1, i + n); }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  if (!tufts) { g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); if (color) g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return g; }
  // Mechones: triángulos peinados hacia atrás que dan silueta de pelaje en la misma malla
  const nor = Array.from(g.attributes.normal.array);
  for (let i = 0; i < tufts; i++) {
    const u = 0.05 + ((i * 0.618034) % 1) * 0.9, a = (i * 2.399963) % TAU, p = point(keys, u, a, -0.005);
    const nx = Math.cos(a), ny = Math.sin(a), tx = -ny * 0.035, ty = nx * 0.035, len = 0.07 + (i % 5) * 0.012;
    const n0 = pos.length / 3, c = color(p[0], p[1], p[2], ny);
    pos.push(p[0] + tx, p[1] + ty, p[2], p[0] - tx, p[1] - ty, p[2], p[0] + nx * len * 0.6, p[1] + ny * len * 0.6, p[2] - len * 1.5);
    for (let k = 0; k < 3; k++) { nor.push(nx, ny, 0); col.push(...c); uv.push(0.5, 0.5); }
    idx.push(n0, n0 + 1, n0 + 2);
  }
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
}

// Texturas de tela. Lienzo: x = vuelta al cuerpo (128 = lomo, 384 = pecho), y = 0 cuello … 256 cola
function cloth(T, key, draw) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const x = c.getContext('2d');
  const R = (color, a, b, w, h) => { x.fillStyle = color; x.fillRect(a, b, w, h); };
  draw(x, R);
  for (let i = 0; i < 5000; i++) R(i % 2 ? 'rgba(0,0,0,.14)' : 'rgba(255,255,255,.08)', (i * 97) % 512, (i * 53) % 256, 2, 2); // trama
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; cache.set(key, t); return t;
}
const seams = (R, dark) => { R(dark, 0, 0, 512, 16); R(dark, 0, 238, 512, 18); for (let i = 0; i < 512; i += 14) { R('#ffffff55', i, 19, 7, 2); R('#ffffff55', i, 233, 7, 2); } R(dark, 252, 0, 5, 256); R(dark, 0, 0, 4, 256); };
const COATS = {
  firefighter: { main: '#a8241c', draw: (x, R) => { R('#a8241c', 0, 0, 512, 256); seams(R, '#6d150f'); for (const y of [60, 190]) { R('#f2c230', 0, y, 512, 30); R('#e9ecef', 0, y + 11, 512, 8); } R('#3a2b22', 364, 0, 40, 256); for (let y = 30; y < 240; y += 48) R('#f2c230', 376, y, 16, 12); } },
  builder: { main: '#f08a1c', draw: (x, R) => { R('#f4a21c', 0, 0, 512, 256); seams(R, '#a85a08'); for (const y of [88, 168]) R('#dfe6ea', 0, y, 512, 20); R('#dfe6ea', 60, 0, 22, 180); R('#dfe6ea', 176, 0, 22, 180); R('#5a3a20', 0, 204, 512, 26); R('#d9b44a', 370, 202, 30, 30); R('#7a4f2c', 300, 196, 48, 46); R('#3d5a86', 374, 0, 20, 200); } },
  ninja: { main: '#1d1d26', draw: (x, R) => { R('#1d1d26', 0, 0, 512, 256); seams(R, '#0c0c12'); x.strokeStyle = '#b0242a'; x.lineWidth = 16; x.beginPath(); x.moveTo(320, 0); x.lineTo(420, 150); x.moveTo(448, 0); x.lineTo(348, 150); x.stroke(); R('#b0242a', 0, 150, 512, 34); R('#6d1016', 0, 164, 512, 5); } },
  impostor: { main: '#232c4a', draw: (x, R) => { R('#232c4a', 0, 0, 512, 256); seams(R, '#141a30'); const tri = (c, a, b, d, e, f, g) => { x.fillStyle = c; x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.lineTo(f, g); x.fill(); }; tri('#10152a', 310, 0, 458, 0, 384, 170); tri('#f5f3ec', 334, 0, 434, 0, 384, 138); tri('#c4262c', 372, 4, 396, 4, 384, 22); tri('#c4262c', 384, 18, 368, 100, 384, 128); tri('#9c1a22', 384, 18, 400, 100, 384, 128); for (const y of [176, 204]) R('#d9b44a', 378, y, 12, 12); for (const a of [290, 440]) R('#10152a', a, 176, 46, 8); } },
  harness: { main: '#6a4326', draw: (x, R) => { R('#6a4326', 0, 0, 512, 256); seams(R, '#3f2614'); R('#d9b44a', 368, 90, 34, 60); R('#6a4326', 376, 100, 18, 40); } },
  cape: { main: '#a5151f', draw: (x, R) => { R('#a5151f', 0, 0, 512, 256); for (let i = 0; i < 512; i += 40) R('#7d0c15', i, 0, 9, 256); R('#e0b23a', 0, 196, 512, 7); R('#f4efe4', 0, 204, 512, 52); R('#f4efe4', 0, 0, 512, 34); R('#f4efe4', 0, 0, 30, 256); R('#f4efe4', 482, 0, 30, 256); for (let i = 12; i < 512; i += 38) { R('#17120f', i, 222, 8, 18); R('#17120f', i + 18, 10, 7, 14); } } },
};

function build(mats) {
  const T = this.T, t = this.type, style = this.style;
  this.gearMats = [];
  const M = (color, map = null, extra = {}) => { const m = new T.MeshLambertMaterial({ color, map, side: T.DoubleSide, ...extra }); this.gearMats.push(m); return m; };
  const add = (parent, geo, mat, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); parent.add(o); return o; };
  const m = this.furMat; m.side = T.DoubleSide; m.color.setScalar(1.05);
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.5) * 0.45;\n#include <opaque_fragment>'); };
  const base = lin(t.base), patch = lin(t.patch), belly = lin(t.belly), pink = lin(0xf2a0a8), dark = lin(0x0d0705), white = [1, 1, 1];
  const seed = t.id.length * 1.7;
  const grain = (x, y, z) => 0.82 + 0.3 * (Math.abs(Math.sin(x * 91 + y * 57 + z * 39)) % 1);
  const coat = (x, y, z, sy) => {
    let c = mix(base, patch, step(0.3, 0.45, Math.sin(z * 2.3 + seed) * Math.cos(x * 2.4 + y * 1.5 + seed) + Math.sin(y * 3 + z) * 0.22));
    c = mix(c, belly, Math.max(step(0.3, 0.75, -sy), 1 - step(0.14, 0.24, Math.abs(z - 0.45) + Math.abs(x) * 0.1)));
    return c.map((v) => v * grain(x, y, z));
  };
  const sink = new VisualSink(T, mats, this.root);
  const S = (x, y, z, rx, ry, rz, tint, seg = 10) => sink.sphere(x, y, z, rx, ry, rz, 'furBase', { tint, seg, cast: true });
  const group = (parent, x = 0, y = 0, z = 0) => { const g = sink.beginGroup(); g.position.set(x, y, z); parent.add(g); return g; };
  const end = () => sink.endGroup();

  this.root.scale.setScalar(CUY_SCALE);
  this.body = new T.Group(); this.root.add(this.body);
  this.tilt = new T.Group(); this.tilt.position.set(...PIVOT); this.body.add(this.tilt);
  this.torso = new T.Group(); this.torso.position.set(-PIVOT[0], -PIVOT[1], -PIVOT[2]); this.tilt.add(this.torso);
  const few = this.low ? 0.35 : 1;
  add(this.torso, shell(T, TORSO, { color: coat, tufts: Math.round(700 * few) }), m);

  // ---- Cabeza ----
  this.head = new T.Group(); this.head.position.set(0, 1.03, 0.86); this.torso.add(this.head);
  const face = (x, y, z, sy) => {
    const blaze = (1 - step(0.05, 0.13 + Math.max(0, z - 0.3) * 0.45, Math.abs(x))) * step(-0.1, 0.2, z);
    const mask = step(0.12, 0.24, Math.abs(x)) * (1 - step(0.5, 0.68, z));
    return mix(mix(mix(belly, mix(base, patch, 0.25 * mask), Math.max(mask, 1 - step(0.45, 0.65, z))), belly, step(0.35, 0.8, -sy)), white, blaze).map((v) => v * grain(x, y, z));
  };
  add(this.head, shell(T, HEAD, { color: face, tufts: Math.round(260 * few) }), m);
  group(this.head);
  S(0, -0.06, 0.82, 0.1, 0.065, 0.045, pink, 10);
  for (const s of [-1, 1]) S(s * 0.045, -0.055, 0.862, 0.022, 0.03, 0.012, lin(0x7a3038), 6);
  S(0, -0.13, 0.82, 0.008, 0.05, 0.012, lin(0x7a3038), 5);
  S(0, -0.2, 0.73, 0.075, 0.025, 0.05, lin(0xb8656c), 6);
  end();
  this.eyes = group(this.head, 0, 0.09, 0.4);
  for (const s of [-1, 1]) {
    S(s * 0.345, 0, 0, 0.115, 0.14, 0.125, dark, 16);
    S(s * 0.4, 0.06, 0.075, 0.038, 0.044, 0.03, white, 8);
    S(s * 0.385, -0.05, 0.1, 0.018, 0.02, 0.014, white, 6);
  }
  end();
  this.ears = [-1, 1].map((s) => {
    const g = group(this.head, s * 0.36, 0.32, -0.04);
    S(s * 0.1, -0.02, 0, 0.17, 0.11, 0.07, mix(base, patch, 0.35), 14);
    S(s * 0.22, -0.11, 0.02, 0.12, 0.15, 0.05, mix(base, pink, 0.35), 14);
    S(s * 0.2, -0.09, 0.055, 0.08, 0.1, 0.025, pink, 12);
    end(); return g;
  });
  this.whisk = group(this.head);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) sink.beam(s * 0.12, -0.12 + k * 0.025, 0.76, s * 0.58, -0.22 + k * 0.1, 0.66, 0.004, 'whisk', { seg: 3 });
  end();

  // ---- Patas ----
  this.legs = [[-0.34, 0.55, 0], [0.34, 0.55, 1], [-0.46, -0.62, 1], [0.46, -0.62, 0]].map(([x, z, grp]) => {
    const g = group(z > 0 ? this.torso : this.root, x, 0.42, z);
    S(0, -0.06, 0, 0.16, 0.28, z > 0 ? 0.16 : 0.24, base, 12);
    S(0, -0.3, 0.06, 0.09, 0.1, 0.1, mix(base, pink, 0.5), 8);
    S(0, -0.36, 0.11, 0.11, 0.055, 0.15, pink, 10);
    for (const k of [-1.5, -0.5, 0.5, 1.5]) S(k * 0.05, -0.375, 0.24, 0.024, 0.022, 0.06, pink, 6);
    end(); g.userData.grp = grp; g.userData.front = z > 0; g.userData.x = x; return g;
  });

  // El arma y las gafas vienen del diseño original; la ropa es nueva
  this.style = 'classic'; this._buildGear(sink, { white }); this.style = style;
  sink.finalize();
  for (const g of [this.headGear, this.bodyGear, this.suit]) g.removeFromParent();
  this.headGear = new T.Group(); this.bodyGear = new T.Group(); this.suit = new T.Group();
  this.head.add(this.headGear, this.shades); this.torso.add(this.bodyGear, this.suit);
  this.root.add(this.gun); this.gun.scale.setScalar(1.25);

  const garment = (parent, key, o) => add(parent, shell(T, TORSO, { grow: 0.1, rings: 14, seg: 28, ...o }), M(0xffffff, cloth(T, key, COATS[key].draw)));
  const collar = (parent, color, r = 0.53, z = 0.74) => { const c = add(parent, new T.TorusGeometry(r, 0.075, 8, 28), M(color), 0, 0.88, z); c.scale.set(1, 0.98, 1); return c; };
  const sleeves = (parent, color) => this.legs.filter((l) => l.userData.front).forEach((l) => {
    const s = new T.Group(); l.add(s); (parent.userData.sleeves ||= []).push(s);
    add(s, new T.CylinderGeometry(0.19, 0.15, 0.24, 12, 1, true), M(color), 0, -0.14, 0.01);
    add(s, new T.TorusGeometry(0.15, 0.025, 6, 16), M(0x1a1412), 0, -0.26, 0.01).rotation.x = Math.PI / 2;
  });
  const dome = (color, brim) => {
    const pts = [[0.001, 0.33], [0.17, 0.31], [0.3, 0.23], [0.37, 0.1], [0.39, 0], [brim, -0.035], [brim - 0.02, -0.06], [0.36, -0.035]].map(([a, b]) => new T.Vector2(a, b));
    const h = add(this.headGear, new T.LatheGeometry(pts, 24), M(color, null, { emissive: color, emissiveIntensity: 0.12 }), 0, 0.42, 0.02);
    h.rotation.x = -0.1;
    add(h, new T.TorusGeometry(0.34, 0.03, 6, 20, Math.PI), M(color), 0, 0.01, 0).rotation.y = Math.PI / 2;
    add(h, new T.CylinderGeometry(0.085, 0.085, 0.035, 16), M(0xf4d35e), 0, 0.14, 0.355).rotation.x = Math.PI / 2 - 0.45;
  };

  if (COATS[style]) {
    garment(this.bodyGear, style, { u0: 0.42, u1: 0.84 });
    collar(this.bodyGear, style === 'builder' ? 0x3d5a86 : COATS[style].main);
    sleeves(this.bodyGear, style === 'builder' ? 0x3d5a86 : COATS[style].main);
  }
  if (style === 'firefighter') { dome(0xc4261c, 0.5); add(this.bodyGear, new T.CapsuleGeometry(0.17, 0.3, 4, 12), M(0x8f1c16), 0, 1.43, -0.25).rotation.x = Math.PI / 2; }
  if (style === 'builder') dome(0xf7c51e, 0.47);
  if (style === 'ninja') {
    add(this.headGear, new T.CylinderGeometry(0.485, 0.5, 0.15, 28, 1, true), M(0x17171f), 0, 0.27, 0.07).scale.z = 0.95;
    add(this.headGear, new T.BoxGeometry(0.22, 0.09, 0.03), M(0x9aa3ad), 0, 0.28, 0.54);
    for (const s of [-1, 1]) { const tail = add(this.headGear, new T.BoxGeometry(0.09, 0.02, 0.45), M(0x17171f), s * 0.09, 0.22 - s * 0.04, -0.58); tail.rotation.set(-0.35, s * 0.25, 0); }
  }
  if (style === 'king') {
    garment(this.bodyGear, 'cape', { u0: 0.08, u1: 0.8, a0: -0.35, a1: Math.PI + 0.35, grow: 0.13 });
    collar(this.bodyGear, 0xf4efe4, 0.56, 0.68);
    const gold = M(0xf2c230, null, { emissive: 0x7a5200, emissiveIntensity: 0.5 });
    add(this.headGear, new T.CylinderGeometry(0.22, 0.2, 0.13, 20, 1, true), gold, 0, 0.53, 0.02);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; add(this.headGear, new T.ConeGeometry(0.055, 0.16, 8), gold, Math.sin(a) * 0.205, 0.66, 0.02 + Math.cos(a) * 0.205); add(this.headGear, new T.SphereGeometry(0.028, 8, 6), M(k % 2 ? 0xd1202c : 0x2f7bd6), Math.sin(a) * 0.22, 0.53, 0.02 + Math.cos(a) * 0.22); }
  }
  if (style === 'explorer') {
    garment(this.bodyGear, 'harness', { u0: 0.55, u1: 0.65, grow: 0.085 });
    collar(this.bodyGear, 0xc22a22, 0.52, 0.76).scale.z = 1.6; collar(this.bodyGear, 0xa81f1a, 0.55, 0.67);
    for (const s of [0, 1]) add(this.bodyGear, new T.BoxGeometry(0.17, 0.5, 0.05), M(s ? 0xc22a22 : 0xa81f1a), 0.18 + s * 0.19, 0.2 - s * 0.06, 0.9 - s * 0.05).rotation.set(-0.25, 0, 0.2 + s * 0.3);
    const pack = add(this.bodyGear, new T.CapsuleGeometry(0.26, 0.2, 4, 14), M(0x8a5a32), 0, 1.43, -0.22); pack.rotation.z = Math.PI / 2; pack.scale.set(0.85, 1, 1.15);
    add(this.bodyGear, new T.BoxGeometry(0.5, 0.05, 0.34), M(0x5f3b1f), 0, 1.67, -0.18);
  }
  // Impostor: americana con camisa y corbata dibujadas en la propia tela
  garment(this.suit, 'impostor', { u0: 0.3, u1: 0.84, grow: 0.11 });
  collar(this.suit, 0xf5f3ec, 0.52, 0.75); sleeves(this.suit, 0x232c4a);

  this.carrying = false; this.bip = 0;
  this.setArmed(false);
  this.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
}

export function installCuy() {
  const P = Cuy.prototype, armed = P.setArmed, update = P.update, alpha = P.setAlpha;
  P._build = build;
  P.setOutline = function () {}; // sin contorno negro
  P.setArmed = function (on) {
    armed.call(this, on);
    for (const [g, v] of [[this.suit, on], [this.bodyGear, !on]]) if (g) for (const s of g.userData.sleeves || []) s.visible = v;
  };
  P.setAlpha = function (a) {
    alpha.call(this, a);
    for (const m of this.gearMats || []) { if (m.transparent !== a < 1) m.needsUpdate = true; m.transparent = a < 1; m.opacity = a; }
  };
  P.update = function (dt, st) {
    update.call(this, dt, st);
    this.bip += ((this.armed || this.carrying ? 1 : 0) - this.bip) * Math.min(1, dt * 9);
    const k = this.bip;
    this.tilt.rotation.x = -1.0 * k; this.tilt.position.y = PIVOT[1] + 0.12 * k;
    this.head.rotation.x += 0.92 * k;
    for (const g of this.legs) {
      const front = g.userData.front;
      g.position.x = g.userData.x * (front ? 1 - 0.45 * k : 1 - 0.2 * k);
      if (!front) continue;
      g.rotation.x = g.rotation.x * (1 - k) - 0.4 * k;
      g.position.set(g.position.x, 0.42 - 0.3 * k, 0.55 + 0.05 * k); g.scale.y = 1 + 0.45 * k;
    }
    this.gun.position.set(0, 1.3, 0.8); this.gun.rotation.x = this.muzzleT > 0 ? -0.2 : 0;
  };
}
