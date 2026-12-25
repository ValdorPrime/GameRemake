// Presentación del juego: extiende Game con el aspecto, los ajustes táctiles y el rendimiento.
// Con ?clasico en la dirección se usa el aspecto original (para comparar).
import { Game } from './Game.js';
import { paint, lights } from '../render/Lighting.js';
import { CuyLOD, trimShadows } from '../render/CuyLOD.js';
import { Stats } from '../render/Stats.js';
import { fitBody, slopePose } from '../physics/BodyFit.js';
import { installCuy } from '../v1/cuy.js'; // modelo actual; se reemplaza en la fase 1

const SENS = [0.006, 0.0076, 0.0095]; // radianes por píxel: baja, media, alta
const query = () => new URLSearchParams(location.search);
const load = (key, fallback) => { try { return localStorage.getItem(key) ?? fallback; } catch (e) { return fallback; } };
const save = (key, v) => { try { localStorage.setItem(key, v); } catch (e) { /* sin almacenamiento */ } };

// Añade una fila de botones al menú de pausa, con el mismo estilo que la de calidad
function pauseRow(id, title, labels, selected, onPick) {
  const anchor = document.getElementById('quality-seg');
  if (!anchor || document.getElementById(id)) return;
  const box = document.createElement('div'); box.id = id; box.className = anchor.className;
  box.innerHTML = `<span>${title}</span><div></div>`;
  const row = box.lastElementChild;
  const pick = (i) => { row.querySelectorAll('button').forEach((b, j) => b.classList.toggle('on', i === j)); onPick(i); };
  labels.forEach((text, i) => {
    const b = document.createElement('button'); b.textContent = text; b.addEventListener('click', () => pick(i)); row.appendChild(b);
  });
  anchor.after(box); pick(selected);
}

export class GameView extends Game {
  async init(progress, opts) {
    this.modern = !query().has('clasico');
    if (this.modern) installCuy();
    await super.init(progress, opts);
    this.stats = new Stats(this.renderer);
    const wanted = query().has('medidor') || load('cuy-medidor', '0') === '1';
    pauseRow('stats-seg', 'Medidor', ['No', 'Sí'], wanted ? 1 : 0, (i) => { this.stats.show(i === 1); save('cuy-medidor', i); });
    this._lean = 0; this._drop = 0; this._clock = 0;
    if (!this.modern) return;

    paint(this.THREE, this.mats);
    lights(this.THREE, this);
    this._markers();
    this.lod = new CuyLOD(this.THREE, this.actors);
    trimShadows(this.cuy.root);
    this.cam.pitch = 0.3; this.cam.targetDistance = this.cam.distance = 5.8;
    const level = Number(load('cuy-sens', 1));
    pauseRow('sens-seg', 'Cámara', ['Baja', 'Media', 'Alta'], SENS[level] ? level : 1, (i) => { this.cam.sensitivity = SENS[i]; save('cuy-sens', i); });
    this._quickerLook();
    this.cam.snap(this.body.x, this.body.y, this.body.z);
  }

  // Menos retraso al girar: entrega además la mitad de lo pendiente en el suavizado de Controls
  _quickerLook() {
    const controls = this.controls, poll = controls.poll.bind(controls);
    controls.poll = (now) => {
      const out = poll(now), x = controls.look.dx * 0.5, y = controls.look.dy * 0.5;
      out.lookDX += x; out.lookDY += y; controls.look.dx -= x; controls.look.dy -= y;
      return out;
    };
  }

  // Balizas: de columna de luz a un rombo flotante con un aro en el suelo
  _markers() {
    const T = this.THREE;
    const gem = new T.OctahedronGeometry(0.42), ring = new T.RingGeometry(0.72, 0.9, 28);
    this.markers = [];
    this.objRoot.traverse((o) => {
      const p = o.geometry && o.geometry.parameters;
      if (!o.isMesh || !p || p.height !== 7 || p.radiusTop !== 0.3) return;
      const halo = o.parent.children[1];
      o.geometry = gem; o.scale.set(1, 1.45, 1); o.position.y = 2.5;
      o.material.blending = T.NormalBlending; o.material.opacity = 0.9; o.material.side = T.FrontSide;
      if (halo) { halo.geometry = ring; halo.material.opacity = 0.55; }
      this.markers.push(o);
    });
  }

  update(dt) {
    dt = Math.max(0, dt); // el primer fotograma puede llegar con tiempo negativo y deformaba a los cuyes
    if (!this.modern) { super.update(dt); return; }
    this.cam.autoFollow = !this.match.get('me').armed; // al apuntar, la cámara sólo la mueve el jugador
    this.cuy.carrying = this.carryingCap;
    super.update(dt);
    this._clock += dt;
    const b = this.body, root = this.cuy.root, fx = Math.sin(root.rotation.y), fz = Math.cos(root.rotation.y);
    const world = this.world.physics;
    fitBody(world, b, fx, fz); // hocico y grupa no atraviesan muebles
    const pose = slopePose(world, b, fx, fz), s = 1 - Math.exp(-12 * dt);
    const lean = this.cuy.bip > 0.5 ? 0.35 : 1; // erguido se inclina menos
    this._lean += (pose.pitch * lean - this._lean) * s; this._drop += (pose.drop - this._drop) * s;
    root.rotation.order = 'YXZ'; root.rotation.x = -this._lean;
    root.position.set(b.x, b.y + this._drop, b.z);
    this.sun.position.set(b.x + 24, 25, b.z - 17); // sol bajo de la tarde: sombras largas
    if (this.carryingCap && this.cuy.torso) {
      root.updateMatrixWorld(true);
      root.localToWorld(this.capMesh.position.set(0, 1.26, 1.1));
      this.capMesh.scale.setScalar(0.5);
    } else this.capMesh.scale.setScalar(1);
    for (const m of this.markers) { m.rotation.y = this._clock * 1.8; m.position.y = 2.5 + Math.sin(this._clock * 2.4) * 0.18; }
    this.lod.update(this.camera.position);
  }

  _measure(dt) {
    if (this.stats) this.stats.frame();
    super._measure(dt);
  }
}
