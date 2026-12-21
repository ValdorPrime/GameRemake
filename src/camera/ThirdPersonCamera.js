// Cámara orbital en tercera persona con colisión: nunca atraviesa muebles ni paredes.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class ThirdPersonCamera {
  constructor(THREE, camera, physics) {
    this.T = THREE; this.camera = camera; this.physics = physics;
    this.yaw = Math.PI; // mira hacia +z → dirección inicial: hacia la puerta
    this.pitch = 0.32;
    this.distance = 5.5; this.targetDistance = 5.5;
    this.minDist = 2.2; this.maxDist = 11;
    this.focus = new THREE.Vector3();
    this.smooth = new THREE.Vector3();
    this.init = false;
    this.sensitivity = 0.0052;
  }

  snap(x, y, z) { this.focus.set(x, y + 0.7, z); this.smooth.copy(this.focus); this.init = true; this.update(0, x, y, z); }

  // Dirección horizontal de avance (hacia donde mira la cámara)
  forward() { return [-Math.sin(this.yaw), -Math.cos(this.yaw)]; }

  update(dt, px, py, pz, lookDX = 0, lookDY = 0, zoom = 0) {
    this.yaw -= lookDX * this.sensitivity;
    this.pitch = clamp(this.pitch + lookDY * this.sensitivity, -0.25, 1.25);
    if (zoom) this.targetDistance = clamp(this.targetDistance + zoom * 0.8, this.minDist, this.maxDist);

    const k = dt <= 0 ? 1 : 1 - Math.pow(0.0005, dt); // suavizado independiente de los FPS
    this.focus.set(px, py + 0.7, pz);
    if (!this.init) { this.smooth.copy(this.focus); this.init = true; }
    this.smooth.x += (this.focus.x - this.smooth.x) * k;
    this.smooth.y += (this.focus.y - this.smooth.y) * Math.min(1, k * 0.85);
    this.smooth.z += (this.focus.z - this.smooth.z) * k;

    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const dx = Math.sin(this.yaw) * cp, dy = sp, dz = Math.cos(this.yaw) * cp;
    // Rayo desde el objetivo hacia atrás: acorta la distancia si choca (con margen)
    const hit = this.physics.raycast(this.smooth.x, this.smooth.y, this.smooth.z, dx, dy, dz, this.targetDistance + 0.4, true);
    const wanted = clamp(hit - 0.4, 0.6, this.targetDistance);
    // Se acerca rápido (para no atravesar) y se aleja con suavidad
    this.distance = wanted < this.distance ? wanted : this.distance + (wanted - this.distance) * Math.min(1, dt * 5 + (dt <= 0 ? 1 : 0));
    this.camera.position.set(this.smooth.x + dx * this.distance, this.smooth.y + dy * this.distance, this.smooth.z + dz * this.distance);
    this.camera.lookAt(this.smooth.x, this.smooth.y + 0.05, this.smooth.z);
  }
}
