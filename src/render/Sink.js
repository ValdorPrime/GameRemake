// Sumidero visual: recibe primitivas del constructor del mundo y las fusiona por material
// (una malla por material y grupo). Cajas biseladas, sombreado por cara y UV por escala de mundo.
const SHADE = { top: 1.0, bottom: 0.5, nx: 0.84, px: 0.9, nz: 0.78, pz: 0.95 };

class Bucket {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.idx = []; }
  vert(p, n, uv, c) {
    this.pos.push(p[0], p[1], p[2]); this.nor.push(n[0], n[1], n[2]); this.uv.push(uv[0], uv[1]);
    if (typeof c === 'number') this.col.push(c, c, c); else this.col.push(c[0], c[1], c[2]);
    return this.pos.length / 3 - 1;
  }
  // Quad con normal por vértice (superficies suaves). Corrige el sentido de giro según las normales.
  quadN(a, b, c, d, na, nb, nc, nd, uvs, shade) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const sum = [na[0] + nb[0] + nc[0] + nd[0], na[1] + nb[1] + nc[1] + nd[1], na[2] + nb[2] + nc[2] + nd[2]];
    if (g[0] * sum[0] + g[1] * sum[1] + g[2] * sum[2] < 0) { [a, b, c, d] = [a, d, c, b]; [na, nb, nc, nd] = [na, nd, nc, nb]; uvs = [uvs[0], uvs[3], uvs[2], uvs[1]]; }
    const i = this.vert(a, na, uvs[0], shade); this.vert(b, nb, uvs[1], shade); this.vert(c, nc, uvs[2], shade); this.vert(d, nd, uvs[3], shade);
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  quad(a, b, c, d, n, uvs, shade) {
    const i = this.vert(a, n, uvs[0], shade); this.vert(b, n, uvs[1], shade); this.vert(c, n, uvs[2], shade); this.vert(d, n, uvs[3], shade);
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  // Quad cuya orientación y normal se calculan de la geometría, apuntando lejos de `inside`.
  quadOut(a, b, c, d, uvs, shade, inside) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    n = norm(n);
    const cx = (a[0] + b[0] + c[0] + d[0]) / 4 - inside[0], cy = (a[1] + b[1] + c[1] + d[1]) / 4 - inside[1], cz = (a[2] + b[2] + c[2] + d[2]) / 4 - inside[2];
    if (n[0] * cx + n[1] * cy + n[2] * cz < 0) { this.quad(a, d, c, b, [-n[0], -n[1], -n[2]], [uvs[0], uvs[3], uvs[2], uvs[1]], shade); }
    else this.quad(a, b, c, d, n, uvs, shade);
  }
  tri(a, b, c, n, uvs, shade) {
    const i = this.vert(a, n, uvs[0], shade); this.vert(b, n, uvs[1], shade); this.vert(c, n, uvs[2], shade);
    this.idx.push(i, i + 1, i + 2);
  }
}

function norm(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }

export class VisualSink {
  constructor(THREE, mats, parent) {
    this.THREE = THREE; this.mats = mats; this.parent = parent;
    this.groups = []; // pila de grupos activos
    this.root = { object: parent, buckets: new Map() };
    this.cur = this.root;
    this.all = [this.root];
    this.stats = { tris: 0, meshes: 0 };
  }

  beginGroup() {
    const object = new this.THREE.Group();
    this.parent.add(object);
    const g = { object, buckets: new Map() };
    this.groups.push(this.cur); this.cur = g; this.all.push(g);
    return object;
  }
  endGroup() { this.cur = this.groups.pop(); }

  _b(mat, o) {
    const m = this.mats[mat];
    if (!m) throw new Error('Material desconocido: ' + mat);
    const key = `${mat}|${o.cast === false ? 0 : 1}|${o.receive === false ? 0 : 1}`;
    let b = this.cur.buckets.get(key);
    if (!b) { b = new Bucket(); b.mat = m; b.cast = o.cast !== false; b.receive = o.receive !== false; this.cur.buckets.set(key, b); }
    return b;
  }

  // Caja con bisel opcional. UV: escala de mundo por defecto o 0..1 por cara ('face').
  box(x0, y0, z0, x1, y1, z1, mat, o = {}) {
    const b = this._b(mat, o);
    const tile = this.mats[mat].userData.tile || 6;
    const face = o.uv === 'face';
    const w = x1 - x0, h = y1 - y0, d = z1 - z0;
    const r = Math.min(o.radius || 0, Math.min(w, h, d) * 0.3);
    const uvf = (u, v, uSize, vSize) => (face ? [u / uSize, v / vSize] : [u / tile, v / tile]);
    const S = SHADE;

    // Cara superior/inferior (XZ), frontales (XY), laterales (ZY), encogidas por el bisel
    const ax0 = x0 + r, ax1 = x1 - r, ay0 = y0 + r, ay1 = y1 - r, az0 = z0 + r, az1 = z1 - r;
    const U = (x, z) => uvf(x - x0, z - z0, w, d);
    b.quad([ax0, y1, az1], [ax1, y1, az1], [ax1, y1, az0], [ax0, y1, az0], [0, 1, 0], [U(ax0, az1), U(ax1, az1), U(ax1, az0), U(ax0, az0)], S.top);
    b.quad([ax0, y0, az0], [ax1, y0, az0], [ax1, y0, az1], [ax0, y0, az1], [0, -1, 0], [U(ax0, az0), U(ax1, az0), U(ax1, az1), U(ax0, az1)], S.bottom);
    const Fz = (x, y) => uvf(x - x0, y - y0, w, h);
    b.quad([ax0, ay0, z1], [ax1, ay0, z1], [ax1, ay1, z1], [ax0, ay1, z1], [0, 0, 1], [Fz(ax0, ay0), Fz(ax1, ay0), Fz(ax1, ay1), Fz(ax0, ay1)], S.pz);
    b.quad([ax1, ay0, z0], [ax0, ay0, z0], [ax0, ay1, z0], [ax1, ay1, z0], [0, 0, -1], [Fz(ax1, ay0), Fz(ax0, ay0), Fz(ax0, ay1), Fz(ax1, ay1)], S.nz);
    const Fx = (z, y) => uvf(z - z0, y - y0, d, h);
    b.quad([x1, ay0, az1], [x1, ay0, az0], [x1, ay1, az0], [x1, ay1, az1], [1, 0, 0], [Fx(az1, ay0), Fx(az0, ay0), Fx(az0, ay1), Fx(az1, ay1)], S.px);
    b.quad([x0, ay0, az0], [x0, ay0, az1], [x0, ay1, az1], [x0, ay1, az0], [-1, 0, 0], [Fx(az0, ay0), Fx(az1, ay0), Fx(az1, ay1), Fx(az0, ay1)], S.nx);
    this.stats.tris += 12;
    if (r <= 0.001) return;

    // Biseles: 12 aristas y 8 esquinas
    const sh = (n) => (n[1] > 0.5 ? S.top : n[1] < -0.5 ? S.bottom : 0.5 * (S.nx + S.px) * 0.95 + (n[2] > 0 ? 0.04 : -0.04));
    const edge = (p0, p1, p2, p3, n) => { b.quad(p0, p1, p2, p3, norm(n), [[0, 0], [1, 0], [1, 1], [0, 1]].map((v) => [v[0] * 0.02, v[1] * 0.02]), sh(norm(n))); this.stats.tris += 2; };
    // aristas superior/inferior paralelas a X
    edge([ax0, y1 - r, z1], [ax1, y1 - r, z1], [ax1, y1, az1], [ax0, y1, az1], [0, 1, 1]);
    edge([ax1, y1 - r, z0], [ax0, y1 - r, z0], [ax0, y1, az0], [ax1, y1, az0], [0, 1, -1]);
    edge([ax0, y0 + r, z1], [ax0 + 0, y0, az1], [ax1, y0, az1], [ax1, y0 + r, z1], [0, -1, 1]);
    edge([ax1, y0 + r, z0], [ax1, y0, az0], [ax0, y0, az0], [ax0, y0 + r, z0], [0, -1, -1]);
    // aristas paralelas a Z
    edge([x1, y1 - r, az1], [x1, y1 - r, az0], [ax1, y1, az0], [ax1, y1, az1], [1, 1, 0]);
    edge([x0, y1 - r, az0], [x0, y1 - r, az1], [ax0, y1, az1], [ax0, y1, az0], [-1, 1, 0]);
    // aristas verticales
    edge([ax1, ay0, z1], [x1, ay0, az1], [x1, ay1, az1], [ax1, ay1, z1], [1, 0, 1]);
    edge([x1, ay0, az0], [ax1, ay0, z0], [ax1, ay1, z0], [x1, ay1, az0], [1, 0, -1]);
    edge([ax0, ay0, z0], [x0, ay0, az0], [x0, ay1, az0], [ax0, ay1, z0], [-1, 0, -1]);
    edge([x0, ay0, az1], [ax0, ay0, z1], [ax0, ay1, z1], [x0, ay1, az1], [-1, 0, 1]);
    // aristas inferiores laterales
    edge([x1, y0 + r, az0], [x1, y0 + r, az1], [ax1, y0, az1], [ax1, y0, az0], [1, -1, 0]);
    edge([x0, y0 + r, az1], [x0, y0 + r, az0], [ax0, y0, az0], [ax0, y0, az1], [-1, -1, 0]);
    // esquinas
    const cor = (c, sx, sy, sz) => {
      const [cx, cy, cz] = c;
      const a = [cx + sx * r, cy, cz], bb = [cx, cy + sy * r, cz], cc = [cx, cy, cz + sz * r];
      const n = norm([sx, sy, sz]);
      const flip = sx * sy * sz < 0;
      b.tri(a, flip ? cc : bb, flip ? bb : cc, n, [[0, 0], [0.02, 0], [0, 0.02]], sh(n));
      this.stats.tris += 1;
    };
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      cor([sx > 0 ? ax1 : ax0, sy > 0 ? ay1 : ay0, sz > 0 ? az1 : az0], sx, sy, sz);
    }
  }

  cyl(cx, y0, cz, r, h, mat, o = {}) {
    const b = this._b(mat, o), seg = o.seg || (r > 0.6 ? 14 : 8);
    const tile = this.mats[mat].userData.tile || 6;
    const y1 = y0 + h;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const sh = 0.8 + 0.18 * Math.cos(((a0 + a1) / 2) - 0.8);
      const u0 = (i / seg) * r * 6.28 / tile, u1 = ((i + 1) / seg) * r * 6.28 / tile;
      b.quad([cx + c0 * r, y0, cz + s0 * r], [cx + c0 * r, y1, cz + s0 * r], [cx + c1 * r, y1, cz + s1 * r], [cx + c1 * r, y0, cz + s1 * r],
        norm([Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)]), [[u0, 0], [u0, h / tile], [u1, h / tile], [u1, 0]], sh);
      b.tri([cx, y1, cz], [cx + c1 * r, y1, cz + s1 * r], [cx + c0 * r, y1, cz + s0 * r], [0, 1, 0], [[0, 0], [0, 0], [0, 0]], 1.0);
      this.stats.tris += 3;
    }
  }

  // Elipsoide con normales suaves. o.tint = [r,g,b] multiplica el color (personajes fusionados en una sola malla).
  sphere(cx, cy, cz, rx, ry, rz, mat, o = {}) {
    const b = this._b(mat, o), W = o.seg || 10, H = Math.max(4, Math.floor(W * 0.7));
    const tile = this.mats[mat].userData.tile || 6;
    const t = o.tint || [1, 1, 1];
    const p = (i, j) => { const th = (i / W) * Math.PI * 2, ph = (j / H) * Math.PI; return [Math.cos(th) * Math.sin(ph), Math.cos(ph), Math.sin(th) * Math.sin(ph)]; };
    const nn = (v) => norm([v[0] / rx, v[1] / ry, v[2] / rz]);
    const pt = (v) => [cx + v[0] * rx, cy + v[1] * ry, cz + v[2] * rz];
    const uv = (v) => [(v[0] * rx) / tile, (v[2] * rz) / tile];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const a = p(i, j), c = p(i + 1, j), d = p(i + 1, j + 1), e = p(i, j + 1);
      // sombreado suave por altura: arriba más claro (sólo con tinte; sin tinte se mantiene el aspecto previo)
      const y = (a[1] + d[1]) * 0.5;
      const k = o.tint ? 0.78 + 0.22 * y : 0.62 + 0.38 * (y * 0.5 + 0.5);
      b.quadN(pt(a), pt(c), pt(d), pt(e), nn(a), nn(c), nn(d), nn(e), [uv(a), uv(c), uv(d), uv(e)], [k * t[0], k * t[1], k * t[2]]);
      this.stats.tris += 2;
    }
  }

  // Tubo orientado entre dos puntos (patas de silla, bigotes, cuerdas, brazos de lámpara).
  beam(x0, y0, z0, x1, y1, z1, r, mat, o = {}) {
    const b = this._b(mat, o), seg = o.seg || 6;
    const t = o.tint || [1, 1, 1];
    const ax = [x1 - x0, y1 - y0, z1 - z0], L = Math.hypot(...ax) || 1;
    const w = [ax[0] / L, ax[1] / L, ax[2] / L];
    const ref = Math.abs(w[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let u = [w[1] * ref[2] - w[2] * ref[1], w[2] * ref[0] - w[0] * ref[2], w[0] * ref[1] - w[1] * ref[0]]; u = norm(u);
    const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
    const ring = (cx, cy, cz, k) => { const th = (k / seg) * Math.PI * 2; const c = Math.cos(th), s = Math.sin(th); return [[cx + r * (c * u[0] + s * v[0]), cy + r * (c * u[1] + s * v[1]), cz + r * (c * u[2] + s * v[2])], [c * u[0] + s * v[0], c * u[1] + s * v[1], c * u[2] + s * v[2]]]; };
    for (let k = 0; k < seg; k++) {
      const [a0, n0] = ring(x0, y0, z0, k), [a1, n1] = ring(x0, y0, z0, k + 1), [b0] = ring(x1, y1, z1, k), [b1] = ring(x1, y1, z1, k + 1);
      const sh = 0.72 + 0.26 * Math.max(0, n0[1] * 0.5 + 0.5);
      b.quadN(a0, a1, b1, b0, n0, n1, n1, n0, [[0, 0], [1, 0], [1, 1], [0, 1]], [sh * t[0], sh * t[1], sh * t[2]]);
      this.stats.tris += 2;
    }
    // tapa en los extremos
    for (const [px, py, pz, sgn] of [[x1, y1, z1, 1], [x0, y0, z0, -1]]) {
      for (let k = 0; k < seg; k++) {
        const [p0] = ring(px, py, pz, k), [p1] = ring(px, py, pz, k + 1);
        const n = [w[0] * sgn, w[1] * sgn, w[2] * sgn];
        const c0 = [px, py, pz];
        const e1 = [p0[0] - px, p0[1] - py, p0[2] - pz], e2 = [p1[0] - px, p1[1] - py, p1[2] - pz];
        const g = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
        const flip = g[0] * n[0] + g[1] * n[1] + g[2] * n[2] < 0;
        b.tri(c0, flip ? p1 : p0, flip ? p0 : p1, n, [[0, 0], [0, 0], [0, 0]], [t[0], t[1], t[2]]);
      }
    }
  }

  // Cuña visual: pendiente entre yLow (lado bajo) y yHigh (lado alto). Orientación calculada hacia fuera.
  wedge(x0, x1, z0, z1, yLow, yHigh, highSide, mat, o = {}) {
    const b = this._b(mat, o), tile = this.mats[mat].userData.tile || 6;
    const alongX = highSide.endsWith('x'), highAtStart = highSide.startsWith('-');
    const n = o.steps || 12, bump = (yHigh - yLow) / (n * 2);
    const hAt = (t) => yLow + bump + (yHigh - yLow - bump) * (highAtStart ? 1 - t : t);
    const inside = [(x0 + x1) / 2, (yLow + yHigh) / 2 - 0.01, (z0 + z1) / 2];
    const seg = 8, UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const uvT = UV.map((v) => [v[0] * (x1 - x0) / tile, v[1] * (z1 - z0) / tile]);
    for (let i = 0; i < seg; i++) {
      const t0 = i / seg, t1 = (i + 1) / seg, ya = hAt(t0), yb = hAt(t1);
      if (alongX) {
        const xa = x0 + (x1 - x0) * t0, xb = x0 + (x1 - x0) * t1;
        b.quadOut([xa, ya, z0], [xb, yb, z0], [xb, yb, z1], [xa, ya, z1], uvT, 0.95, inside);
        b.quadOut([xa, yLow, z0], [xb, yLow, z0], [xb, yb, z0], [xa, ya, z0], UV, 0.8, inside);
        b.quadOut([xa, yLow, z1], [xb, yLow, z1], [xb, yb, z1], [xa, ya, z1], UV, 0.9, inside);
      } else {
        const za = z0 + (z1 - z0) * t0, zb = z0 + (z1 - z0) * t1;
        b.quadOut([x0, ya, za], [x1, ya, za], [x1, yb, zb], [x0, yb, zb], uvT, 0.95, inside);
        b.quadOut([x0, yLow, za], [x0, yLow, zb], [x0, yb, zb], [x0, ya, za], UV, 0.8, inside);
        b.quadOut([x1, yLow, za], [x1, yLow, zb], [x1, yb, zb], [x1, ya, za], UV, 0.9, inside);
      }
      this.stats.tris += 6;
    }
    // Cara trasera (lado alto) y base
    if (alongX) { const x = highAtStart ? x0 : x1; b.quadOut([x, yLow, z0], [x, yLow, z1], [x, yHigh, z1], [x, yHigh, z0], UV, 0.85, inside); }
    else { const z = highAtStart ? z0 : z1; b.quadOut([x0, yLow, z], [x1, yLow, z], [x1, yHigh, z], [x0, yHigh, z], UV, 0.85, inside); }
    b.quadOut([x0, yLow, z0], [x1, yLow, z0], [x1, yLow, z1], [x0, yLow, z1], UV, 0.5, inside);
    this.stats.tris += 4;
  }

  // Barrotes de la jaula (cilindros finos alrededor del perímetro, con hueco para la puerta)
  bars({ x0, x1, z0, z1, y0, y1, door, step }) {
    const o = { seg: 6, cast: true };
    const h = y1 - y0;
    for (let x = x0 + step; x < x1; x += step) { this.cyl(x, y0, z0 + 0.15, 0.07, h, 'cageMetal', o); this.cyl(x, y0, z1 - 0.15, 0.07, h, 'cageMetal', o); }
    for (let z = z0 + step; z < z1; z += step) {
      this.cyl(x1 - 0.15, y0, z, 0.07, h, 'cageMetal', o);
      if (z < door.z0 - 0.2 || z > door.z1 + 0.2) this.cyl(x0 + 0.15, y0, z, 0.07, h, 'cageMetal', o);
      else this.cyl(x0 + 0.15, y0 + 6, z, 0.07, h - 6, 'cageMetal', o);
    }
  }

  // Construye las mallas finales. Llamar una vez al terminar el mundo.
  finalize() {
    const T = this.THREE;
    for (const g of this.all) {
      for (const b of g.buckets.values()) {
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(b.pos, 3));
        geo.setAttribute('normal', new T.Float32BufferAttribute(b.nor, 3));
        geo.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2));
        geo.setAttribute('color', new T.Float32BufferAttribute(b.col, 3));
        geo.setIndex(b.idx);
        geo.computeBoundingSphere();
        const mesh = new T.Mesh(geo, b.mat);
        mesh.castShadow = b.cast && !b.mat.transparent;
        mesh.receiveShadow = b.receive;
        mesh.matrixAutoUpdate = false; mesh.updateMatrix();
        if (b.mat.transparent) mesh.renderOrder = 2;
        g.object.add(mesh);
        this.stats.meshes++;
      }
      g.buckets.clear();
    }
  }
}
