// Cuy (cobaya) estilizado: silueta redondeada y amigable, cuerpo en dos masas (grupa + pecho), cabeza grande
// con hocico romo, orejas caídas "de rosa", mejillas, bigotes, dientes y patas con almohadillas rosas.
// Cada parte móvil es UNA sola malla fusionada (≈2.400 triángulos por cuy): aguanta 15 cuyes en móvil.
// Referencias de diseño: siluetas redondeadas/proporciones amigables de cuyes estilizados (cgtrader/renderhub),
// contorno por "casco invertido" y sombras bajo los personajes para legibilidad (Sable, Superklutz devlogs).
import { VisualSink } from '../render/Sink.js';

export const CUY_TYPES = [
  { id: 'veloz', name: 'El veloz', base: 0xe8892f, patch: 0xfff4e0, belly: 0xffe2b8, desc: 'Impulso de velocidad' },
  { id: 'excavador', name: 'El excavador', base: 0x8a5a36, patch: 0x5a3820, belly: 0xe0c08e, desc: 'Se cuela por huecos estrechos' },
  { id: 'escurridizo', name: 'El escurridizo', base: 0x9aa0aa, patch: 0x3d4350, belly: 0xdfe3ea, desc: 'Se oculta en los escondites' },
  { id: 'saltador', name: 'El saltador', base: 0xf3dcae, patch: 0xe0883a, belly: 0xfff6e2, desc: 'Salto especial muy alto' },
  { id: 'astuto', name: 'El astuto', base: 0xfbf6ee, patch: 0x2f2a2a, belly: 0xffffff, desc: 'Crea un señuelo' },
];

// Estilos cosméticos (no dan ventaja de juego): se combinan con cualquier pelaje y habilidad
export const STYLES = [
  { id: 'classic', name: 'Clásico' }, { id: 'explorer', name: 'Explorador' }, { id: 'firefighter', name: 'Bombero' },
  { id: 'builder', name: 'Constructor' }, { id: 'king', name: 'Rey' }, { id: 'ninja', name: 'Ninja' },
];

const lin = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255].map((v) => Math.pow(v / 255, 2.2));
let outlineMat = null, shadowGeo = null, shadowMat = null;

export class Cuy {
  constructor(THREE, mats, type = CUY_TYPES[0], { name = '', style = 'classic', low = false } = {}) {
    this.low = low;
    this.T = THREE; this.type = type; this.name = name; this.style = style; this.armed = false; this.muzzleT = 0;
    this.root = new THREE.Group();
    this.furMat = mats.furBase.clone(); // material propio: permite transparencia (ocultarse) y destellos
    this.phase = 0; this.t = Math.random() * 10;
    this.blink = 1 + Math.random() * 3; this.earT = 2 + Math.random() * 4; this.earKick = 0;
    this.landSquash = 0; this.stretch = 0; this.outlined = false; this.outlineMeshes = [];
    this.hidden = 0; this.flashT = 0;
    this._build({ ...mats, furBase: this.furMat });
  }

  _build(mats) {
    const T = this.T, t = this.type;
    const c = { base: lin(t.base), patch: lin(t.patch), belly: lin(t.belly), pink: lin(0xf2a0a8), dark: lin(0x140e0c), white: [1, 1, 1], nose: lin(0x9a5057), tooth: lin(0xfff1c4) };
    const sink = new VisualSink(T, mats, this.root);
    const low = this.low;
    const S = (g, cx, cy, cz, rx, ry, rz, col, seg = 10) => sink.sphere(cx, cy, cz, rx, ry, rz, 'furBase', { tint: col, seg: low ? Math.max(5, seg - 3) : seg, cast: true });

    // ---- Cuerpo: grupa + pecho + panza + manchas ----
    this.body = sink.beginGroup();
    S(0, 0, 0.66, -0.4, 0.66, 0.6, 0.82, c.base, 12);
    S(0, 0, 0.6, 0.3, 0.58, 0.52, 0.62, c.base, 12);
    S(0, 0, 0.36, -0.05, 0.5, 0.3, 0.98, c.belly, 10);
    S(0, 0.3, 1.1, -0.45, 0.3, 0.18, 0.34, c.patch, 8);
    S(0, -0.3, 0.98, 0.18, 0.26, 0.17, 0.3, c.patch, 8);
    S(0, 0.0, 0.8, 0.66, 0.42, 0.36, 0.32, c.base, 10); // cuello (une cabeza y cuerpo)
    S(0, 0, 0.58, -1.12, 0.34, 0.32, 0.2, c.base, 8);   // trasero
    // Remolino de pelo en el lomo y mechones que rompen la silueta (pelaje esponjoso, no un óvalo liso)
    if (!low) for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; S(0, Math.cos(a) * 0.2, 1.17 + Math.sin(a) * 0.04, -0.35 + Math.sin(a) * 0.2, 0.1, 0.05, 0.22, k % 2 ? c.patch : c.base, 5); }
    if (!low) for (let k = 0; k < 9; k++) {
      const z = -1.0 + k * 0.26, side = k % 2 ? 1 : -1;
      S(0, side * (0.52 + 0.04 * (k % 3)), 0.62 + 0.06 * (k % 3), z, 0.16, 0.2, 0.16, k % 3 ? c.base : c.patch, 5); // flecos de los flancos
      S(0, side * 0.2, 1.24 - Math.abs(z + 0.1) * 0.12, z, 0.13, 0.12, 0.15, c.base, 5);                        // mechones del lomo
    }
    sink.endGroup();

    // ---- Cabeza ----
    this.head = sink.beginGroup();
    this.head.position.set(0, 0.8, 0.84);
    S(0, 0, 0.05, 0.18, 0.47, 0.44, 0.5, c.base, 12);
    S(0, 0, -0.1, 0.58, 0.25, 0.2, 0.22, c.base, 10);   // hocico romo
    S(0, 0.27, -0.12, 0.45, 0.14, 0.13, 0.15, c.belly, 8);
    S(0, -0.27, -0.12, 0.45, 0.14, 0.13, 0.15, c.belly, 8); // mejillas
    S(0, 0, 0.38, 0.1, 0.18, 0.1, 0.2, c.patch, 8);     // copete
    S(0, 0, 0.3, 0.3, 0.07, 0.18, 0.34, c.belly, 8);    // franja blanca de la frente al hocico
    for (const sx of [-1, 1]) { S(0, sx * 0.5, -0.08, 0.1, 0.17, 0.16, 0.14, c.base, 5); S(0, sx * 0.54, -0.2, 0.0, 0.14, 0.12, 0.12, c.belly, 5); } // patillas esponjosas
    S(0, 0, -0.22, 0.55, 0.12, 0.07, 0.15, c.belly, 8); // barbilla
    S(0, 0, -0.04, 0.8, 0.08, 0.06, 0.05, c.nose, 6);   // nariz
    S(0, -0.035, -0.24, 0.73, 0.028, 0.06, 0.02, c.tooth, 5);
    S(0, 0.035, -0.24, 0.73, 0.028, 0.06, 0.02, c.tooth, 5); // dientes
    sink.endGroup();

    // ---- Ojos (malla aparte para poder parpadear) ----
    this.eyes = sink.beginGroup();
    this.eyes.position.set(0, 0.14, 0.55);
    for (const s of [-1, 1]) {
      S(0, s * 0.25, 0, 0, 0.125, 0.15, 0.09, c.dark, 10);
      S(0, s * 0.27, 0.06, 0.06, 0.05, 0.055, 0.03, c.white, 6);   // brillo grande
      S(0, s * 0.23, -0.05, 0.07, 0.022, 0.025, 0.02, c.white, 5); // brillo pequeño
    }
    sink.endGroup();

    // ---- Orejas caídas (pivotan en su base) ----
    this.ears = [];
    for (const s of [-1, 1]) {
      const g = sink.beginGroup();
      g.position.set(s * 0.37, 0.3, -0.03);
      S(0, s * 0.11, -0.03, 0, 0.19, 0.14, 0.06, c.base, 8);
      S(0, s * 0.11, -0.03, 0.035, 0.13, 0.095, 0.05, c.pink, 7);
      sink.endGroup();
      this.ears.push(g);
    }

    // ---- Bigotes ----
    this.whisk = sink.beginGroup();
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
      sink.beam(s * 0.14, -0.06 + k * 0.06, 0.62, s * 0.62, -0.1 + k * 0.1, 0.55 - k * 0.04, 0.011, 'whisk', { seg: 4 });
    }
    sink.endGroup();

    // ---- Patas ----
    this.legs = [];
    const hips = [[-0.36, 0.5, 0], [0.36, 0.5, 1], [-0.42, -0.62, 1], [0.42, -0.62, 0]]; // x, z, diagonal
    for (const [x, z, grp] of hips) {
      const g = sink.beginGroup();
      g.position.set(x, 0.42, z);
      S(0, 0, -0.12, 0, 0.16, 0.25, 0.18, c.base, 8);
      S(0, 0, -0.34, 0.07, 0.15, 0.075, 0.2, c.pink, 7);
      sink.endGroup();
      g.userData.grp = grp; g.userData.front = z > 0;
      this.legs.push(g);
    }

    this._buildGear(sink, c);

    // Reensamblado de la jerarquía
    this.body.add(this.head);
    this.head.add(this.eyes, this.ears[0], this.ears[1], this.whisk);
    this.eyes.position.set(0, 0.14, 0.55);
    for (const g of [this.headGear, this.bodyGear, this.suit, this.shades, this.gun]) if (g) { /* ya creados por _buildGear */ }
    this.head.add(this.headGear, this.shades); this.body.add(this.bodyGear, this.suit, this.gun);
    this.setArmed(false);
    sink.finalize();
    this.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  }


  // Accesorios del estilo elegido + traje de impostor (se muestra al sacar el arma)
  _buildGear(sink, c) {
    const T = this.T, st = this.style;
    const col = { red: lin(0xd23a30), yellow: lin(0xf4c430), gold: lin(0xf2c230), brown: lin(0x6a4326), black: lin(0x15151a), white: [1, 1, 1], navy: lin(0x23262e), grey: lin(0x80858f), cape: lin(0xb3202a) };
    const S = (cx, cy, cz, rx, ry, rz, tint, seg = 8) => sink.sphere(cx, cy, cz, rx, ry, rz, 'furBase', { tint, seg: this.low ? Math.max(5, seg - 3) : seg, cast: true });
    const B = (x0, y0, z0, x1, y1, z1, r, tint) => sink.beam(x0, y0, z0, x1, y1, z1, r, 'furBase', { tint, seg: 6 });

    this.headGear = sink.beginGroup(); // en el espacio de la cabeza
    if (st === 'firefighter') {
      S(0, 0.38, -0.02, 0.56, 0.3, 0.55, col.red, 12); S(0, 0.3, 0.46, 0.42, 0.06, 0.1, col.red, 8); S(0, 0.55, 0.0, 0.62, 0.1, 0.07, col.red, 8);
      S(0, 0.5, 0.0, 0.5, 0.1, 0.1, col.yellow, 6); B(0, 0.34, 0.5, 0, 0.62, 0.5, 0.012, col.yellow);
    } else if (st === 'builder') {
      S(0, 0.38, -0.02, 0.56, 0.3, 0.55, col.yellow, 12); S(0, 0.3, 0.46, 0.5, 0.06, 0.1, col.yellow, 8); S(0, 0.62, -0.02, 0.1, 0.06, 0.52, col.yellow, 6);
      S(0, 0.55, 0.0, 0.62, 0.12, 0.07, col.yellow, 8);
    } else if (st === 'king') {
      B(0, 0.42, -0.35, 0.55, 0.42, 0.35, 0.05, col.gold);
      S(0, 0.46, -0.02, 0.55, 0.1, 0.5, col.gold, 12);
      for (let k = 0; k < 5; k++) { const a = (k / 5 - 0.5) * 2.2; S(0, 0.58 + Math.cos(a * 1.5) * 0.0, 0.62 + Math.cos(a * 1.4) * 0.07, Math.sin(a) * 0.38, 0.07, 0.17, 0.07, col.gold, 5); S(0, 0.78, 0.76 + Math.cos(a * 1.4) * 0.07 - 0.1, Math.sin(a) * 0.38, 0.045, 0.045, 0.045, col.red, 4); }
    } else if (st === 'ninja') {
      B(-0.46, 0.3, -0.35, 0.0, 0.34, -0.5, 0.06, col.black); B(0.46, 0.3, -0.35, 0.0, 0.34, -0.5, 0.06, col.black);
      S(0, 0.31, -0.05, 0.54, 0.12, 0.55, col.black, 12); S(0, 0.31, 0.3, 0.5, 0.16, 0.05, col.grey, 6);
      B(0, 0.32, -0.5, 0.35, 0.05, -0.95, 0.05, col.black); B(0, 0.32, -0.5, -0.25, 0.0, -0.9, 0.05, col.black);
    }
    sink.endGroup();

    this.bodyGear = sink.beginGroup(); // en el espacio del cuerpo
    if (st === 'explorer') {
      S(0, 0.86, 0.62, 0.42, 0.28, 0.2, col.red, 10); S(0, 0.5, 0.74, 0.62, 0.3, 0.2, col.red, 8); // bufanda
      B(0.2, 0.74, 0.82, 0.5, 0.3, 0.7, 0.07, col.red); B(0.45, 0.35, 0.72, 0.56, 0.12, 0.68, 0.09, col.red);
      S(0, 0.55, 1.22, -0.62, 0.45, 0.48, 0.5, col.brown, 10); S(0, 0.55, 1.22, -0.2, 0.3, 0.1, 0.22, col.brown, 8); // mochila
      B(-0.35, 0.5, 1.0, -0.35, 0.55, 0.15, 0.04, col.brown); B(0.35, 0.5, 1.0, 0.35, 0.55, 0.15, 0.04, col.brown);
    } else if (st === 'firefighter') {
      S(0, 0.65, -0.05, 0.62, 0.7, 0.95, col.red, 12); S(0, 0.72, 0.1, -0.05, 0.25, 0.64, 0.15, col.yellow, 6);
      S(0, 0.0, 0.62, 0.58, 0.64, 0.08, 0.5, col.yellow, 8); S(0, 0.0, 0.62, 0.0, 0.66, 0.05, 0.62, col.yellow, 8);
    } else if (st === 'builder') {
      S(0, 0.68, -0.04, 0.6, 0.66, 0.95, col.yellow, 12); S(0, 0.5, 0.78, 0.1, 0.34, 0.12, 0.8, col.grey, 6); S(0, -0.5, 0.78, 0.1, 0.34, 0.12, 0.8, col.grey, 6);
    } else if (st === 'king') {
      S(0, 0.7, 1.0, -0.45, 0.62, 0.34, 0.2, col.cape, 12);                 // capa sobre la espalda
      S(0, 0.55, 0.65, -1.15, 0.62, 0.55, 0.12, col.cape, 12);               // y colgando atrás
      S(0, 0.84, 0.74, 0.55, 0.62, 0.22, 0.16, col.white, 12); S(0, -0.2, 0.9, 0.5, 0.2, 0.26, 0.16, col.white, 8);
    } else if (st === 'ninja') {
      S(0, 0.75, 0.0, 0.72, 0.7, 0.56, 0.1, col.black, 12);
      B(-0.6, 0.0, 0.62, 0.6, 0.15, 0.62, 0.08, col.red); B(0.0, 0.36, 1.0, 0.0, 0.1, 1.15, 0.05, col.red);
    }
    sink.endGroup();

    // ---- Traje de impostor: chaqueta negra, camisa blanca y corbata roja ----
    this.suit = sink.beginGroup();
    S(0, 0.66, -0.4, 0.73, 0.65, 0.9, col.navy, 12); S(0, 0.6, 0.3, 0.65, 0.58, 0.7, col.navy, 12);
    S(0, 0.66, 0.74, 0.62, 0.3, 0.46, 0.4, col.navy, 10);
    S(0, 0.75, 0.95, 0.32, 0.26, 0.28, 0.1, col.white, 8);                       // camisa
    B(0, 0.98, 1.04, 0, 0.5, 1.07, 0.075, col.red); S(0, 0.96, 1.05, 0.05, 0.07, 0.06, 0.06, col.red, 6); // corbata
    S(-0.28, 0.82, 0.98, 0.1, 0.38, 0.14, col.black, 6); S(0.28, 0.82, 0.98, 0.1, 0.38, 0.14, col.black, 6); // solapas
    sink.endGroup();

    // ---- Gafas de sol (en el espacio de la cabeza) ----
    this.shades = sink.beginGroup();
    for (const s of [-1, 1]) { S(0, s * 0.25, 0.15, 0.6, 0.2, 0.17, 0.07, col.black, 8); S(0, s * 0.31, 0.21, 0.67, 0.05, 0.04, 0.02, col.white, 4); B(s * 0.4, 0.17, 0.5, s * 0.52, 0.17, 0.2, 0.025, col.black); }
    B(-0.08, 0.17, 0.64, 0.08, 0.17, 0.64, 0.03, col.black);
    sink.endGroup();

    // ---- Pistola (a un lado del pecho) ----
    this.gun = sink.beginGroup();
    this.gun.position.set(0.62, 0.55, 0.9);
    S(0, 0, 0, 0.1, 0.12, 0.12, 0.5, col.black, 6);                    // corredera
    B(0, 0, 0.15, 0, 0, 0.75, 0.06, col.grey);                         // cañón
    S(0, 0, -0.14, -0.05, 0.09, 0.24, 0.1, col.black, 6);              // empuñadura
    sink.endGroup();
    if (T.SphereGeometry) {
      this.muzzle = new T.Mesh(new T.SphereGeometry(0.28, 8, 6), new T.MeshBasicMaterial({ color: 0xffd36a, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false }));
      this.muzzle.position.set(0, 0, 0.9); this.muzzle.visible = false; this.gun.add(this.muzzle);
    }
  }

  // Saca o guarda el arma: con ella el cuy cambia de skin (traje negro + gafas) y vuelve a la normalidad al guardarla
  setArmed(on) {
    this.armed = on;
    if (this.suit) this.suit.visible = on;
    if (this.shades) this.shades.visible = on;
    if (this.gun) this.gun.visible = on;
    if (this.headGear) this.headGear.visible = !on;
    if (this.bodyGear) this.bodyGear.visible = !on;
    if (!on && this.muzzle) this.muzzle.visible = false;
  }
  fireFlash() { this.muzzleT = 0.07; if (this.muzzle) this.muzzle.visible = true; }

  // Contorno oscuro por casco invertido: copia de cada malla de pelaje empujada a lo largo de sus normales.
  setOutline(on, thickness = 0.045) {
    const T = this.T;
    if (on === this.outlined) return;
    this.outlined = on;
    if (!on) { for (const m of this.outlineMeshes) m.visible = false; return; }
    if (this.outlineMeshes.length) { for (const m of this.outlineMeshes) m.visible = true; return; }
    if (!outlineMat) outlineMat = new T.MeshBasicMaterial({ color: 0x24140a, side: T.BackSide });
    const targets = [];
    this.root.traverse((o) => { if (o.isMesh && o.material === this.furMat) targets.push(o); });
    for (const m of targets) {
      const g = m.geometry, pos = g.attributes.position.array, nor = g.attributes.normal.array;
      const out = new Float32Array(pos.length);
      for (let i = 0; i < pos.length; i++) out[i] = pos[i] + nor[i] * thickness;
      const og = new T.BufferGeometry();
      og.setAttribute('position', new T.BufferAttribute(out, 3));
      og.setIndex(g.index);
      const om = new T.Mesh(og, outlineMat);
      m.parent.add(om);
      this.outlineMeshes.push(om);
    }
  }

  // Sombra circular bajo los pies (legibilidad sobre el suelo y bajo los muebles)
  attachShadow(scene) {
    const T = this.T;
    if (!shadowGeo) { shadowGeo = new T.CircleGeometry(1, 20); shadowMat = new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.38, depthWrite: false }); }
    this.shadow = new T.Mesh(shadowGeo, shadowMat);
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.scale.set(0.95, 1.5, 1);
    this.shadow.renderOrder = 1;
    scene.add(this.shadow);
  }

  // Etiqueta con el nombre sobre la cabeza (se puede reescribir: temporizador de captura, rol...)
  attachNameTag(text, color = '#fff1d6') {
    const T = this.T;
    this._tagCanvas = document.createElement('canvas'); this._tagCanvas.width = 256; this._tagCanvas.height = 64;
    this._tagTex = new T.CanvasTexture(this._tagCanvas);
    this.tag = new T.Sprite(new T.SpriteMaterial({ map: this._tagTex, transparent: true, depthWrite: false }));
    this.tag.scale.set(3.6, 0.9, 1);
    this.tag.position.set(0, 2.15, 0);
    this.root.add(this.tag);
    this.setTagText(text, color);
  }
  setTagText(text, color = '#fff1d6') {
    if (!this._tagCanvas || (text === this._tagLast && color === this._tagLastColor)) return;
    this._tagLast = text; this._tagLastColor = color;
    const x = this._tagCanvas.getContext('2d');
    x.clearRect(0, 0, 256, 64);
    x.font = '800 30px "Trebuchet MS", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 7; x.strokeStyle = 'rgba(20,10,5,.9)'; x.strokeText(text, 128, 34);
    x.fillStyle = color; x.fillText(text, 128, 34);
    this._tagTex.needsUpdate = true;
  }

  // Transparencia (habilidad de ocultarse): 1 = visible
  setAlpha(a) {
    this.furMat.transparent = a < 0.99; this.furMat.opacity = a; this.furMat.needsUpdate = true;
    if (this.tag) this.tag.visible = a > 0.6;
    for (const m of this.outlineMeshes) m.visible = this.outlined && a > 0.6;
    if (this.shadow) this.shadow.visible = a > 0.6;
  }
  flash(sec = 0.35) { this.flashT = sec; }

  // st: { speed, onGround, vy, landImpact, run }
  update(dt, st) {
    this.t += dt;
    const sp = Math.min(st.speed / 5.5, 1.9);
    const moving = st.speed > 0.4 && st.onGround;
    this.phase += dt * (moving ? 5 + st.speed * 1.2 : 0);

    for (const g of this.legs) {
      const dir = g.userData.grp ? 1 : -1;
      let swing = 0, lift = 0;
      if (st.onGround) {
        swing = moving ? Math.sin(this.phase) * dir * (0.5 + 0.35 * Math.min(sp, 1.5)) : 0;
        lift = moving ? Math.max(0, Math.cos(this.phase) * dir) * 0.09 : 0;
      } else swing = st.vy > 0 ? (g.userData.front ? -1.0 : 0.9) : (g.userData.front ? -0.55 : 0.45);
      g.rotation.x += (swing - g.rotation.x) * Math.min(1, dt * 18);
      g.position.y = 0.42 + lift;
    }

    if (st.landImpact > 0) this.landSquash = Math.min(1, st.landImpact / 22);
    this.landSquash = Math.max(0, this.landSquash - dt * 4.2);
    const tgt = st.onGround ? 0 : Math.max(-0.12, Math.min(0.18, st.vy * 0.012));
    this.stretch += (tgt - this.stretch) * Math.min(1, dt * 12);
    const bob = moving ? Math.abs(Math.sin(this.phase)) * 0.1 * Math.min(sp, 1.5) : 0;
    const breathe = moving ? 0 : Math.sin(this.t * 2.2) * 0.012;
    const sq = this.landSquash * 0.28;
    this.body.position.y = bob;
    this.body.scale.set(1 + sq * 0.5 - this.stretch * 0.4, 1 - sq + this.stretch + breathe, 1 + sq * 0.5 + this.stretch * 0.6);
    this.body.rotation.x = moving ? Math.sin(this.phase * 2) * 0.035 : (st.onGround ? 0 : -Math.max(-0.4, Math.min(0.4, st.vy * 0.02)));
    this.body.rotation.z = moving ? Math.sin(this.phase) * 0.05 : 0;

    this.head.rotation.x = st.onGround ? (moving ? Math.sin(this.phase * 2) * 0.05 : Math.sin(this.t * 1.1) * 0.06) : (st.vy > 0 ? -0.25 : 0.2);
    this.earT -= dt;
    if (this.earT <= 0) { this.earKick = 1; this.earT = 2.5 + Math.random() * 4; }
    this.earKick = Math.max(0, this.earKick - dt * 5);
    const flap = moving ? Math.sin(this.phase * 2) * 0.14 * sp : 0;
    const kick = this.earKick * 0.45 * Math.sin(this.earKick * 12);
    this.ears[0].rotation.z = 0.35 - flap - kick - (st.onGround ? 0 : 0.4);
    this.ears[1].rotation.z = -0.35 + flap + (st.onGround ? 0 : 0.4);

    this.blink -= dt;
    const closed = this.blink < 0.12 && this.blink > 0;
    if (this.blink <= 0) this.blink = 2 + Math.random() * 3.5;
    this.eyes.scale.y = closed ? 0.1 : 1;

    if (this.muzzleT > 0) { this.muzzleT -= dt; if (this.muzzleT <= 0 && this.muzzle) this.muzzle.visible = false; }
    if (this.armed) { this.gun.rotation.x = Math.sin(this.t * 2) * 0.02 - (this.muzzleT > 0 ? 0.25 : 0); }
    if (this.flashT > 0) {
      this.flashT -= dt;
      const k = Math.max(0, this.flashT / 0.35);
      this.furMat.emissive.setRGB(0.5 * k, 0.45 * k, 0.15 * k);
    }
  }
}
