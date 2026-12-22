// Elementos animados del dormitorio y la sala (sólo visuales, sin colisión): ventilador, cortinas, péndulo,
// planta que se mece, peces y burbujas, móvil colgante, haces de luz, pantalla de la tele y lámpara de pie.
import { LOUNGE } from './zones/Lounge.js';

export class Ambient {
  constructor(THREE, scene, mats) {
    const T = THREE;
    this.T = T; this.parts = [];
    const root = this.root = new T.Group(); scene.add(root);
    const lam = (c, e = 0) => new T.MeshLambertMaterial({ color: c, emissive: e });
    const tmap = (name, extra = {}) => new T.MeshLambertMaterial({ map: mats[name].map, ...extra });
    const glow = (c, op) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });

    // --- Ventilador de techo del salón ---
    const fan = new T.Group(); fan.position.set(...LOUNGE.fan);
    const rod = new T.Mesh(new T.CylinderGeometry(0.15, 0.15, 2.4, 6), lam(0x8d949c)); rod.position.y = 1.2; fan.add(rod);
    const hub = new T.Mesh(new T.CylinderGeometry(0.9, 0.9, 0.6, 12), lam(0x8d949c)); fan.add(hub);
    this.fanBlades = new T.Group(); fan.add(this.fanBlades);
    for (let i = 0; i < 4; i++) {
      const bl = new T.Mesh(new T.BoxGeometry(5.6, 0.12, 1.3), tmap('woodLight'));
      const g = new T.Group(); bl.position.x = 3.6; g.add(bl); g.rotation.y = i * Math.PI / 2; this.fanBlades.add(g);
    }
    root.add(fan);

    // --- Cortinas de las dos ventanas (se mecen) ---
    const cmat = tmap('curtain', { side: T.DoubleSide });
    this.curtains = [];
    const mkCurtain = (x, y, z, w, h, axis) => {
      const g = new T.Group(); g.position.set(x, y + h, z);
      const m = new T.Mesh(new T.BoxGeometry(axis === 'x' ? w : 0.5, h, axis === 'x' ? 0.5 : w), cmat); m.position.y = -h / 2;
      g.add(m); root.add(g); this.curtains.push({ g, ph: Math.random() * 6, axis });
    };
    mkCurtain(-8.2, 11, -24.2, 3.2, 17, 'x'); mkCurtain(8.2, 11, -24.2, 3.2, 17, 'x');
    const C = LOUNGE.curtains;
    mkCurtain(C.x, C.y0, C.z0 + 1.6, 3.2, C.y1 - C.y0, 'z'); mkCurtain(C.x, C.y0, C.z1 - 1.6, 3.2, C.y1 - C.y0, 'z');

    // --- Reloj de pared con péndulo ---
    const [cx, cy, cz] = LOUNGE.clock;
    const face = new T.Mesh(new T.CircleGeometry(2.2, 24), new T.MeshLambertMaterial({ map: mats.clockFace.map })); face.rotation.y = Math.PI / 2; face.position.set(cx + 0.1, cy, cz);
    root.add(face);
    this.pend = new T.Group(); this.pend.position.set(cx + 0.2, cy - 2.4, cz);
    const rodP = new T.Mesh(new T.BoxGeometry(0.1, 3.4, 0.12), lam(0xb08a4a)); rodP.position.y = -1.7;
    const bob = new T.Mesh(new T.CylinderGeometry(0.7, 0.7, 0.2, 14), lam(0xd9b45a, 0x302008)); bob.rotation.z = Math.PI / 2; bob.position.y = -3.5;
    this.pend.add(rodP); this.pend.add(bob); root.add(this.pend);

    // --- Planta grande con hojas que se mecen ---
    const [px, , pz] = LOUNGE.plant;
    this.leaves = [];
    const leafMat = tmap('leafTex', { side: T.DoubleSide });
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2, tilt = 0.6 + (i % 3) * 0.28, len = 6 + (i % 4) * 1.2;
      const g = new T.Group(); g.position.set(px, 4.8, pz); g.rotation.y = a;
      const stem = new T.Mesh(new T.CylinderGeometry(0.08, 0.12, len * 0.6, 5), lam(0x3c8a4a)); stem.position.set(len * 0.2, len * 0.28, 0); stem.rotation.z = -0.9;
      const leaf = new T.Mesh(new T.SphereGeometry(1, 10, 6), leafMat); leaf.scale.set(2.6, 0.18, 1.7); leaf.position.set(len * 0.55, len * 0.46, 0); leaf.rotation.z = -0.35;
      const pivot = new T.Group(); pivot.rotation.z = 0; pivot.add(stem); pivot.add(leaf); g.add(pivot);
      pivot.rotation.z = (tilt - 1) * 0.3; root.add(g); this.leaves.push({ g: pivot, ph: i * 0.9, base: (tilt - 1) * 0.3 });
    }

    // --- Acuario: peces y burbujas ---
    const K = LOUNGE.tank;
    this.fish = [];
    const fishMat = [0xff8a3c, 0xffd23c, 0xe0504a, 0x7ad0ff];
    for (let i = 0; i < 4; i++) {
      const g = new T.Group();
      const body = new T.Mesh(new T.SphereGeometry(0.55, 10, 8), lam(fishMat[i], 0x201008)); body.scale.set(1.5, 0.9, 0.6);
      const tail = new T.Mesh(new T.CylinderGeometry(0.0, 0.5, 0.7, 4), lam(fishMat[i])); tail.rotation.z = Math.PI / 2; tail.position.x = -0.95;
      g.add(body); g.add(tail); root.add(g);
      this.fish.push({ g, ph: i * 1.7, r: 1.8 + i * 0.5, y: K.y0 + 3.4 + i * 0.9, cx: (K.x0 + K.x1) / 2, cz: (K.z0 + K.z1) / 2, sp: 0.5 + i * 0.12 });
    }
    const nb = 18, bp = new Float32Array(nb * 3); this.bubSeed = [];
    for (let i = 0; i < nb; i++) { bp[i * 3] = K.x0 + 1 + Math.random() * 1.4; bp[i * 3 + 1] = K.y0 + 2 + Math.random() * 5; bp[i * 3 + 2] = K.z0 + 1 + Math.random() * 6; this.bubSeed.push(Math.random() * 5); }
    const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(bp, 3));
    this.bubbles = new T.Points(bg, new T.PointsMaterial({ color: 0xdff6ff, size: 0.3, transparent: true, opacity: 0.8, depthWrite: false })); this.bubbles.frustumCulled = false; root.add(this.bubbles);
    this.tank = K;

    // --- Móvil colgante del salón ---
    this.mobile = new T.Group(); this.mobile.position.set(...LOUNGE.mobile);
    const string = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 5, 4), lam(0xeeeeee)); string.position.y = 2.5; this.mobile.add(string);
    const bar = new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 6, 5), lam(0xd9b45a)); bar.rotation.z = Math.PI / 2; this.mobile.add(bar);
    [[-3, 0xe0604a], [-1, 0x58c2b0], [1, 0xffd24a], [3, 0x8e7cd6]].forEach(([x, c], i) => {
      const s = new T.Mesh(new T.SphereGeometry(0.7, 10, 8), lam(c, 0x181008)); s.position.set(x, -1.6 - (i % 2) * 0.8, 0);
      const line = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 1.5 + (i % 2) * 0.8, 4), lam(0xffffff)); line.position.set(x, -0.8 - (i % 2) * 0.4, 0);
      this.mobile.add(s); this.mobile.add(line);
    });
    root.add(this.mobile);

    // --- Haces de luz de las ventanas ---
    this.shafts = [];
    const mkShaft = (x, y, z, rx, rz, w, l) => {
      const m = new T.Mesh(new T.BoxGeometry(w, l, 0.2), glow(0xfff0c0, 0.07)); m.position.set(x, y, z); m.rotation.set(rx, 0, rz);
      root.add(m); this.shafts.push({ m, ph: Math.random() * 6 });
    };
    mkShaft(0, 14, -14, -0.9, 0, 7, 26); mkShaft(-3.5, 13, -12, -0.95, 0, 3, 24);
    mkShaft(14, 12, 43, 0, 0.8, 3, 24); mkShaft(15, 12, 36, 0, 0.8, 5, 22);
    for (const s of this.shafts) { s.m.rotation.order = 'YXZ'; }
    this.shafts[2].m.rotation.set(0, Math.PI / 2, 0.9); this.shafts[3].m.rotation.set(0, Math.PI / 2, 0.9);

    // --- Tele parpadeante y lámpara de pie ---
    this.lampLight = new T.PointLight(0xffd9a0, 0.9, 26, 1.6); this.lampLight.position.set(LOUNGE.floorLamp[0], 18, LOUNGE.floorLamp[2]); root.add(this.lampLight);
    this.mats = mats;
  }

  update(t) {
    this.fanBlades.rotation.y = t * 3.2;
    for (const c of this.curtains) {
      const s = Math.sin(t * 0.9 + c.ph) * 0.05 + Math.sin(t * 2.1 + c.ph * 2) * 0.02;
      if (c.axis === 'x') { c.g.rotation.x = s; c.g.scale.x = 1 + s * 0.4; } else { c.g.rotation.z = s; c.g.scale.z = 1 + s * 0.4; }
    }
    this.pend.rotation.x = Math.sin(t * 2.6) * 0.38;
    for (const l of this.leaves) l.g.rotation.z = l.base + Math.sin(t * 1.3 + l.ph) * 0.07;
    for (const f of this.fish) {
      const a = t * f.sp + f.ph;
      f.g.position.set(f.cx + Math.cos(a) * f.r, f.y + Math.sin(a * 1.7) * 0.35, f.cz + Math.sin(a) * f.r * 1.6);
      f.g.rotation.y = -a + Math.PI / 2 + Math.PI; f.g.rotation.y = -a;
    }
    const arr = this.bubbles.geometry.attributes.position.array, K = this.tank;
    for (let i = 0; i < this.bubSeed.length; i++) {
      arr[i * 3 + 1] += 0.06 + (this.bubSeed[i] % 1) * 0.04; arr[i * 3] += Math.sin(t * 3 + this.bubSeed[i]) * 0.005;
      if (arr[i * 3 + 1] > K.y1 - 0.4) arr[i * 3 + 1] = K.y0 + 2;
    }
    this.bubbles.geometry.attributes.position.needsUpdate = true;
    this.mobile.rotation.y = t * 0.6; this.mobile.rotation.z = Math.sin(t * 0.8) * 0.04;
    for (const s of this.shafts) s.m.material.opacity = 0.06 + Math.sin(t * 0.5 + s.ph) * 0.025;
    this.lampLight.intensity = 0.88 + Math.sin(t * 11) * 0.015;
  }
}
