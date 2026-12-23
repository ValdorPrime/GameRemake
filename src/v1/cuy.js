// Cuy de cuerpo continuo: reemplaza sólo el aspecto de Cuy; la partida usa la misma interfaz.
import { Cuy } from '../characters/Cuy.js';
import { VisualSink } from '../render/Sink.js';

const lin = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255].map((v) => Math.pow(v / 255, 2.2));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const PIVOT = [0, 0.45, -0.55];
let furTex = null;

function fur(T) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d'); x.fillStyle = '#e4e4e4'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const v = Math.random() < 0.5 ? 255 : 150; x.strokeStyle = `rgba(${v},${v},${v},.5)`;
    const a = Math.random() * 256, b = Math.random() * 256; x.beginPath(); x.moveTo(a, b); x.lineTo(a + 2, b + 9); x.stroke();
  }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; return t;
}

// Superficie continua a partir de secciones [z, centroY, radioX, radioY] suavizadas
function loft(T, keys, color, rings = 30, seg = 22) {
  const pos = [], uv = [], idx = [];
  const at = (u, k) => {
    const s = u * (keys.length - 1), i = Math.min(keys.length - 2, Math.floor(s)), t = s - i;
    const p = (n) => keys[Math.max(0, Math.min(keys.length - 1, n))][k];
    const a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2);
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  };
  for (let r = 0; r <= rings; r++) {
    const u = r / rings, z = at(u, 0), cy = at(u, 1), rx = Math.max(0.001, at(u, 2)), ry = Math.max(0.001, at(u, 3));
    for (let s = 0; s < seg; s++) {
      const a = s / seg * Math.PI * 2, x = Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
      pos.push(x, y, z); uv.push((x + y) * 0.8, z * 0.8);
      if (r < rings) { const i = r * seg + s, j = r * seg + (s + 1) % seg; idx.push(i, j, i + seg, j, j + seg, i + seg); }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const col = [];
  for (let i = 0; i < pos.length; i += 3) col.push(...color(pos[i], pos[i + 1], pos[i + 2], Math.sin((i / 3 % seg) / seg * Math.PI * 2)));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  return g;
}

function build(mats) {
  const T = this.T, t = this.type;
  if (!furTex) furTex = fur(T);
  const m = this.furMat; m.map = furTex; m.color.setScalar(1.12);
  // Borde suave iluminado: sugiere pelaje sin geometría extra
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.5) * 0.7;\n#include <opaque_fragment>'); };
  const base = lin(t.base), patch = lin(t.patch), belly = lin(t.belly), pink = lin(0xf2a0a8), dark = lin(0x120b09), white = [1, 1, 1];
  const seed = t.id.length * 1.7;
  const coat = (x, y, z, sy) => {
    let c = mix(base, patch, step(0.25, 0.55, Math.sin(z * 2.6 + seed) * Math.cos(x * 3.1 + y * 2 + seed) + Math.sin(y * 4 + z) * 0.25));
    return mix(c, belly, step(0.35, 0.85, -sy));
  };
  const sink = new VisualSink(T, mats, this.root);
  const S = (x, y, z, rx, ry, rz, tint, seg = 10) => sink.sphere(x, y, z, rx, ry, rz, 'furBase', { tint, seg, cast: true });
  const group = (parent, x = 0, y = 0, z = 0) => { const g = sink.beginGroup(); g.position.set(x, y, z); parent.add(g); return g; };
  const end = () => sink.endGroup();

  this.body = new T.Group(); this.root.add(this.body);
  this.tilt = new T.Group(); this.tilt.position.set(...PIVOT); this.body.add(this.tilt);
  this.torso = new T.Group(); this.torso.position.set(-PIVOT[0], -PIVOT[1], -PIVOT[2]); this.tilt.add(this.torso);
  const tg = loft(T, [[-1.22, 0.55, 0, 0], [-1.12, 0.6, 0.4, 0.38], [-0.7, 0.68, 0.68, 0.6], [-0.15, 0.66, 0.66, 0.56], [0.4, 0.68, 0.55, 0.5], [0.85, 0.76, 0.43, 0.42], [1.05, 0.8, 0, 0]], coat);
  this.coatColors = tg.attributes.color.array.slice();
  const p = tg.attributes.position.array, navy = lin(0x3d4a6e), red = lin(0xc4262c);
  this.suitColors = this.coatColors.slice();
  for (let i = 0; i < p.length; i += 3) {
    const x = Math.abs(p[i]), y = p[i + 1], z = p[i + 2];
    this.suitColors.set(z > 0.45 && x < 0.07 && y > 0.7 ? red : z > 0.55 && x < 0.24 && y > 0.66 ? white : navy, i);
  }
  this.torsoGeo = tg;
  this.torso.add(new T.Mesh(tg, m));

  // ---- Cabeza ----
  this.head = new T.Group(); this.head.position.set(0, 0.8, 0.84); this.torso.add(this.head);
  const face = (x, y, z, sy) => {
    const blaze = (1 - step(0.06, 0.17 + Math.max(0, z - 0.3) * 0.3, Math.abs(x))) * step(-0.1, 0.25, z);
    return mix(mix(mix(base, patch, step(0.18, 0.3, Math.abs(x)) * (1 - step(0.2, 0.5, z)) * step(-0.05, 0.2, y)), belly, step(0.3, 0.8, -sy)), belly, blaze);
  };
  this.head.add(new T.Mesh(loft(T, [[-0.34, 0, 0, 0], [-0.22, 0.02, 0.36, 0.35], [0.1, 0.05, 0.46, 0.42], [0.4, -0.02, 0.37, 0.32], [0.65, -0.09, 0.25, 0.22], [0.8, -0.1, 0.14, 0.13], [0.84, -0.1, 0, 0]], face, 24), m));
  const fx = group(this.head);
  S(0, -0.04, 0.81, 0.085, 0.05, 0.045, lin(0xb8656c), 8);
  S(0, -0.19, 0.72, 0.045, 0.05, 0.02, lin(0xfff1c4), 6);
  end();
  this.eyes = group(this.head, 0, 0.1, 0.45);
  for (const s of [-1, 1]) {
    S(s * 0.29, 0, 0, 0.11, 0.13, 0.1, dark, 14);
    S(s * 0.325, 0.05, 0.085, 0.035, 0.04, 0.025, white, 8);
    S(s * 0.28, -0.045, 0.098, 0.017, 0.019, 0.012, white, 6);
  }
  end();
  this.ears = [-1, 1].map((s) => {
    const g = group(this.head, s * 0.34, 0.31, -0.02);
    S(s * 0.13, -0.02, 0, 0.2, 0.15, 0.055, mix(base, patch, 0.5), 14);
    S(s * 0.14, -0.035, 0.03, 0.14, 0.1, 0.04, pink, 12);
    end(); return g;
  });
  this.whisk = group(this.head);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) sink.beam(s * 0.14, -0.14 + k * 0.04, 0.68, s * 0.55, -0.2 + k * 0.1, 0.56, 0.006, 'whisk', { seg: 3 });
  end();

  // ---- Patas: las delanteras acompañan al torso (pasan a ser brazos al erguirse) ----
  this.legs = [[-0.36, 0.5, 0], [0.36, 0.5, 1], [-0.42, -0.62, 1], [0.42, -0.62, 0]].map(([x, z, grp]) => {
    const g = group(z > 0 ? this.torso : this.root, x, 0.42, z);
    S(0, -0.1, 0, 0.15, 0.24, 0.17, base, 12);
    S(0, -0.33, 0.08, 0.13, 0.075, 0.19, pink, 10);
    for (const k of [-1, 0, 1]) S(k * 0.065, -0.355, 0.25, 0.035, 0.03, 0.055, pink, 6);
    end(); g.userData.grp = grp; g.userData.front = z > 0; g.userData.x = x; return g;
  });

  this._buildGear(sink, { white });
  this.head.add(this.headGear, this.shades); this.torso.add(this.bodyGear, this.suit);
  this.root.add(this.gun); this.gun.scale.setScalar(1.25); // el arma se sostiene delante del pecho
  this.carrying = false; this.bip = 0;
  this.setArmed(false);
  sink.finalize();
  this.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
}

export function installCuy() {
  const P = Cuy.prototype, armed = P.setArmed, update = P.update;
  P._build = build;
  P.setOutline = function () {}; // sin contorno negro
  P.setArmed = function (on) {
    armed.call(this, on);
    if (this.suit) this.suit.visible = false; // el traje se pinta sobre el propio cuerpo
    const a = this.torsoGeo.attributes.color; a.array.set(on ? this.suitColors : this.coatColors); a.needsUpdate = true;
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
      g.rotation.x = g.rotation.x * (1 - k) - 0.4 * k; // al caminar erguido los brazos quedan sujetando
      g.position.set(g.position.x, 0.42 - 0.3 * k, 0.5 + 0.05 * k); g.scale.y = 1 + 0.45 * k;
    }
    this.gun.position.set(0, 1.3, 0.8); this.gun.rotation.x = this.muzzleT > 0 ? -0.2 : 0;
  };
}
