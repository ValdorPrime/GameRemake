// Cámara orbital en tercera persona con colisión: nunca atraviesa muebles ni paredes.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2;
const wrap = (a) => a - TAU * Math.round(a / TAU);

const FOLLOW_H = 14;          // seguimiento horizontal (1/s): antes ≈7.6
const FOLLOW_V = 8;           // vertical más lento para no botar con cada salto
const RECENTER_AFTER = 0.4;   // segundos sin tocar la cámara antes de recolocarse
const RECENTER_RATE = 2.4;    // suavidad del recentrado (1/s)
const RECENTER_CONE = 2.6;    // sigue los giros (±150°); si viene de frente no gira

export class ThirdPersonCamera {
  constructor(THREE, camera, physics) {
    this.T = THREE; this.camera = camera; this.physics = physics;
    this.yaw = Math.PI; // mira hacia +z → dirección inicial: hacia la puerta
    this.pitch = 0.45;
    this.distance = 7.5; this.targetDistance = 7.5;
    this.minDist = 3; this.maxDist = 14;
    this.focus = new THREE.Vector3();
    this.smooth = new THREE.Vector3();
    this.init = false;
    this.sensitivity = 0.0046; // radianes por píxel
    this.autoFollow = true;
    this._idle = 0;
    this._prev = null;
  }

  snap(x, y, z) { this.focus.set(x, y + 1.0, z); this.smooth.copy(this.focus); this.init = true; this._prev = null; this._idle = 0; this.update(0, x, y, z); }

  // Dirección horizontal de avance (hacia donde mira la cámara)
  forward() { return [-Math.sin(this.yaw), -Math.cos(this.yaw)]; }

  // Se recoloca poco a poco detrás del cuy cuando camina hacia delante y no se está usando la cámara
  _recenter(dt, px, pz) {
    const prev = this._prev;
    this._prev = [px, pz];
    if (!this.autoFollow || !prev || dt <= 0 || this._idle < RECENTER_AFTER) return;
    const vx = (px - prev[0]) / dt, vz = (pz - prev[1]) / dt, speed = Math.hypot(vx, vz);
    if (speed < 1.5 || speed > 30) return; // quieto o teletransporte
    const diff = wrap(Math.atan2(-vx, -vz) - this.yaw);
    if (Math.abs(diff) > RECENTER_CONE) return;
    const c = Math.cos(diff / 2); // de lado sigue con suavidad
    this.yaw += diff * (1 - Math.exp(-RECENTER_RATE * c ** 6 * dt));
  }

  update(dt, px, py, pz, lookDX = 0, lookDY = 0, zoom = 0) {
    this.yaw -= lookDX * this.sensitivity;
    this.pitch = clamp(this.pitch + lookDY * this.sensitivity * 0.8, -0.25, 1.25);
    if (zoom) this.targetDistance = clamp(this.targetDistance + zoom * 0.8, this.minDist, this.maxDist);
    this._idle = lookDX || lookDY ? 0 : this._idle + Math.max(0, dt);
    this._recenter(dt, px, pz);

    // Suavizado independiente de los FPS
    const kh = dt <= 0 ? 1 : 1 - Math.exp(-FOLLOW_H * dt);
    const kv = dt <= 0 ? 1 : 1 - Math.exp(-FOLLOW_V * dt);
    this.focus.set(px, py + 1.0, pz);
    if (!this.init) { this.smooth.copy(this.focus); this.init = true; }
    this.smooth.x += (this.focus.x - this.smooth.x) * kh;
    this.smooth.y += (this.focus.y - this.smooth.y) * kv;
    this.smooth.z += (this.focus.z - this.smooth.z) * kh;

    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const dx = Math.sin(this.yaw) * cp, dy = sp, dz = Math.cos(this.yaw) * cp;
    // Rayo desde el objetivo hacia atrás: acorta la distancia si choca (con margen)
    const hit = this.physics.raycast(this.smooth.x, this.smooth.y, this.smooth.z, dx, dy, dz, this.targetDistance + 0.4, true);
    const wanted = clamp(hit - 0.4, 0.6, this.targetDistance);
    // Se acerca rápido pero sin saltos (para no atravesar) y se aleja con suavidad
    const rate = wanted < this.distance ? 22 : 5;
    this.distance += (wanted - this.distance) * (dt <= 0 ? 1 : 1 - Math.exp(-rate * dt));
    this.camera.position.set(this.smooth.x + dx * this.distance, this.smooth.y + dy * this.distance, this.smooth.z + dz * this.distance);
    this.camera.lookAt(this.smooth.x, this.smooth.y + 0.05, this.smooth.z);
  }
}
