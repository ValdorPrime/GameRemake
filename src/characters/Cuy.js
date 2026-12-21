// Modelo 3D del cuy (cobaya) con animaciones procedurales: reposo, andar, correr, salto, caída y aterrizaje.
// Proporciones: ~1 unidad de largo (1 unidad ≈ 8 cm → un cuy real de 25 cm ≈ 3 unidades; aquí se estiliza más compacto).

export const CUY_TYPES = [
  { id: 'veloz', name: 'El veloz', base: 0xd98a3a, patch: 0xfaf3e8, belly: 0xfaf3e8, desc: 'Impulso de velocidad (fase 2)' },
  { id: 'excavador', name: 'El excavador', base: 0x9a6a3e, patch: 0x6b4426, belly: 0xd9b98a, desc: 'Pasadizos estrechos (fase 2)' },
  { id: 'escurridizo', name: 'El escurridizo', base: 0x8e8a86, patch: 0x3a3028, belly: 0xc9c4bd, desc: 'Se oculta un instante (fase 2)' },
  { id: 'saltador', name: 'El saltador', base: 0xf0d9b0, patch: 0xd98a3a, belly: 0xfff3dc, desc: 'Salto especial (fase 2)' },
  { id: 'astuto', name: 'El astuto', base: 0xfaf3e8, patch: 0x3a3028, belly: 0xffffff, desc: 'Crea un señuelo (fase 2)' },
];

const geoCache = new Map();

export class Cuy {
  constructor(THREE, type = CUY_TYPES[0]) {
    this.THREE = THREE;
    this.type = type;
    this.root = new THREE.Group();
    this.phase = 0;
    this.blink = 2 + Math.random() * 2;
    this.earT = 3 + Math.random() * 3;
    this.earKick = 0;
    this.landSquash = 0;
    this.stretch = 0;
    this.t = Math.random() * 10;
    this.build();
  }

  _geo(key, make) {
    let g = geoCache.get(key);
    if (!g) { g = make(); geoCache.set(key, g); }
    return g;
  }

  _mat(color, extra = {}) {
    return new this.THREE.MeshLambertMaterial({ color, ...extra });
  }

  _ellipsoid(parent, mat, sx, sy, sz, x, y, z, rx = 0, ry = 0, rz = 0) {
    const T = this.THREE;
    const geo = this._geo('sph', () => new T.SphereGeometry(1, 14, 10));
    const m = new T.Mesh(geo, mat);
    m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    parent.add(m);
    return m;
  }

  build() {
    const T = this.THREE, t = this.type;
    const fur = this._mat(t.base), patch = this._mat(t.patch), belly = this._mat(t.belly);
    const pink = this._mat(0xf0a8a8), eye = new T.MeshBasicMaterial({ color: 0x15110f }), white = new T.MeshBasicMaterial({ color: 0xffffff });
    const nose = this._mat(0x7a4040);

    this.body = new T.Group(); this.root.add(this.body);
    this.body.position.y = 0.36;
    this._ellipsoid(this.body, fur, 0.4, 0.37, 0.58, 0, 0, 0);
    this._ellipsoid(this.body, belly, 0.3, 0.2, 0.46, 0, -0.17, 0.03);
    this._ellipsoid(this.body, patch, 0.2, 0.15, 0.24, 0.18, 0.2, -0.14); // mancha del lomo
    this._ellipsoid(this.body, patch, 0.15, 0.12, 0.2, -0.16, 0.12, 0.22);

    this.head = new T.Group(); this.body.add(this.head);
    this.head.position.set(0, 0.1, 0.5);
    this._ellipsoid(this.head, fur, 0.3, 0.29, 0.32, 0, 0.06, 0.04);
    this._ellipsoid(this.head, patch, 0.17, 0.12, 0.14, 0, 0.26, 0.0); // copete
    this._ellipsoid(this.head, belly, 0.17, 0.15, 0.17, 0, -0.03, 0.27); // hocico
    this._ellipsoid(this.head, nose, 0.05, 0.04, 0.04, 0, 0.02, 0.43);
    this._ellipsoid(this.head, belly, 0.08, 0.05, 0.06, -0.06, -0.09, 0.38);
    this._ellipsoid(this.head, belly, 0.08, 0.05, 0.06, 0.06, -0.09, 0.38);
    this.eyes = [];
    for (const s of [-1, 1]) {
      const e = this._ellipsoid(this.head, eye, 0.055, 0.065, 0.045, s * 0.15, 0.12, 0.26);
      e.castShadow = false;
      const h = this._ellipsoid(this.head, white, 0.016, 0.016, 0.016, s * 0.155 + s * 0.012, 0.145, 0.296);
      h.castShadow = false;
      this.eyes.push(e);
    }
    this.ears = [];
    for (const s of [-1, 1]) {
      const g = new T.Group(); g.position.set(s * 0.21, 0.2, -0.04); this.head.add(g);
      this._ellipsoid(g, pink, 0.1, 0.13, 0.04, s * 0.06, 0.06, 0, 0, 0, -s * 0.55);
      this._ellipsoid(g, patch, 0.085, 0.11, 0.035, s * 0.06, 0.06, -0.02, 0, 0, -s * 0.55);
      this.ears.push(g);
    }

    this.legs = [];
    const legDefs = [[-0.2, 0.3, 0], [0.2, 0.3, 1], [-0.2, -0.3, 1], [0.2, -0.3, 0]]; // x, z, grupo diagonal
    for (const [x, z, grp] of legDefs) {
      const g = new T.Group(); g.position.set(x, -0.12, z); this.body.add(g);
      this._ellipsoid(g, fur, 0.1, 0.2, 0.11, 0, -0.06, 0);
      this._ellipsoid(g, pink, 0.085, 0.07, 0.12, 0, -0.2, 0.04);
      g.userData.grp = grp; g.userData.front = z > 0;
      this.legs.push(g);
    }
    this.accessory = new T.Group(); this.head.add(this.accessory); // sombreros y accesorios (fase 5)
    this.root.traverse((o) => { o.frustumCulled = true; });
  }

  // st: { speed, onGround, vy, landImpact, run }
  update(dt, st) {
    this.t += dt;
    const walkRef = 5.5;
    const sp = Math.min(st.speed / walkRef, 1.9);
    const moving = st.speed > 0.4 && st.onGround;
    this.phase += dt * (moving ? 5 + st.speed * 1.35 : 0);

    // Patas: diagonales alternas; en el aire se recogen o estiran
    for (const g of this.legs) {
      const dir = g.userData.grp ? 1 : -1;
      let swing = 0, lift = 0;
      if (st.onGround) {
        swing = moving ? Math.sin(this.phase) * dir * (0.5 + 0.35 * Math.min(sp, 1.5)) : 0;
        lift = moving ? Math.max(0, Math.cos(this.phase) * dir) * 0.05 : 0;
      } else if (st.vy > 0) {
        swing = g.userData.front ? -0.9 : 0.8;   // salto: delanteras adelante, traseras atrás
      } else {
        swing = g.userData.front ? -0.5 : 0.4;
      }
      g.rotation.x += (swing - g.rotation.x) * Math.min(1, dt * 18);
      g.position.y = -0.12 + lift;
    }

    // Cuerpo: rebote al andar, respiración en reposo, estiramiento en el aire, aplastamiento al aterrizar
    if (st.landImpact > 0) this.landSquash = Math.min(1, st.landImpact / 22);
    this.landSquash = Math.max(0, this.landSquash - dt * 4.2);
    const targetStretch = st.onGround ? 0 : Math.max(-0.12, Math.min(0.18, st.vy * 0.012));
    this.stretch += (targetStretch - this.stretch) * Math.min(1, dt * 12);
    const bob = moving ? Math.abs(Math.sin(this.phase)) * 0.05 * Math.min(sp, 1.5) : 0;
    const breathe = moving ? 0 : Math.sin(this.t * 2.2) * 0.012;
    const sq = this.landSquash * 0.25;
    this.body.position.y = 0.36 + bob - sq * 0.25;
    this.body.scale.set(1 + sq * 0.5 - this.stretch * 0.4, 1 - sq + this.stretch + breathe, 1 + sq * 0.5 + this.stretch * 0.6);
    this.body.rotation.x = moving ? Math.sin(this.phase * 2) * 0.03 : -Math.max(-0.4, Math.min(0.4, st.vy * 0.02)) * (st.onGround ? 0 : 1);
    this.body.rotation.z = moving ? Math.sin(this.phase) * 0.05 : 0;

    // Cabeza y orejas
    this.head.rotation.x = st.onGround ? (moving ? Math.sin(this.phase * 2) * 0.04 : Math.sin(this.t * 1.1) * 0.05) : (st.vy > 0 ? -0.25 : 0.2);
    this.earT -= dt;
    if (this.earT <= 0) { this.earKick = 1; this.earT = 2.5 + Math.random() * 4; }
    this.earKick = Math.max(0, this.earKick - dt * 5);
    const flap = moving ? Math.sin(this.phase * 2) * 0.12 * sp : 0;
    this.ears[0].rotation.z = -flap - this.earKick * 0.4 * Math.sin(this.earKick * 12);
    this.ears[1].rotation.z = flap + (!st.onGround ? 0.4 : 0);
    if (!st.onGround) { this.ears[0].rotation.z -= 0.4; }

    // Parpadeo
    this.blink -= dt;
    const closed = this.blink < 0.12 && this.blink > 0;
    if (this.blink <= 0) this.blink = 2 + Math.random() * 3.5;
    for (const e of this.eyes) e.scale.y = closed ? 0.012 : 0.065;
  }
}
