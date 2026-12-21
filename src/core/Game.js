// Motor del juego: ciclo principal, escena, iluminación, jugador, calidad adaptativa.
import { createMaterials } from '../render/Materials.js';
import { VisualSink } from '../render/Sink.js';
import { createWorld } from '../world/World.js';
import { CharacterBody, stepBody } from '../physics/Collision.js';
import { Cuy, CUY_TYPES } from '../characters/Cuy.js';
import { ThirdPersonCamera } from '../camera/ThirdPersonCamera.js';
import { Controls } from '../input/Controls.js';

const tick = () => new Promise((r) => setTimeout(r, 0));
const TAU = Math.PI * 2;
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

export class Game {
  constructor(THREE, { canvas, touchRoot, onZone, onFps, onPause, onQuality }) {
    this.THREE = THREE;
    this.canvas = canvas;
    this.onZone = onZone || (() => {});
    this.onFps = onFps || (() => {});
    this.onPause = onPause || (() => {});
    this.onQuality = onQuality || (() => {});
    this.controls = new Controls(touchRoot, canvas);
    this.running = false;
    this.paused = false;
    this.time = 0;
    this.fps = 60; this._fpsAcc = 0; this._fpsN = 0; this._lowFor = 0; this._hudT = 0;
    this.mobile = this.controls.touchMode || /Android|iPhone|iPad/i.test(navigator.userAgent);
    this.quality = { pixelRatio: Math.min(window.devicePixelRatio || 1, this.mobile ? 1.5 : 2), shadows: true, level: 0 };
    this.zone = '';
    this.typeIndex = 0;
  }

  // Construcción por etapas con progreso real para la pantalla de carga.
  async init(progress = () => {}, typeIndex = 0) {
    const T = this.THREE;
    this.typeIndex = typeIndex;
    progress(0.04, 'Preparando el motor gráfico');
    await tick();
    const renderer = new T.WebGLRenderer({ canvas: this.canvas, antialias: !this.mobile, powerPreference: 'high-performance' });
    renderer.setPixelRatio(this.quality.pixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.renderer = renderer;
    this.scene = new T.Scene();
    this.scene.background = new T.Color(0x1d1a22);
    this.camera = new T.PerspectiveCamera(62, 1, 0.1, 140);

    progress(0.12, 'Pintando texturas');
    await tick();
    this.mats = createMaterials(T);

    progress(0.3, 'Construyendo el dormitorio');
    await tick();
    const worldRoot = new T.Group();
    this.scene.add(worldRoot);
    const sink = new VisualSink(T, this.mats, worldRoot);
    this.world = createWorld(sink);
    progress(0.55, 'Fusionando la geometría');
    await tick();
    sink.finalize();
    this.sink = sink;

    progress(0.68, 'Encendiendo las luces');
    await tick();
    this._lights();
    this._dust();

    progress(0.8, 'Despertando al cuy');
    await tick();
    this.cuy = new Cuy(T, CUY_TYPES[typeIndex % CUY_TYPES.length]);
    this.scene.add(this.cuy.root);
    const sp = this.world.spawns[0];
    this.body = new CharacterBody(sp[0], sp[1], sp[2]);
    this.cuy.root.position.set(sp[0], sp[1], sp[2]);
    this.facing = -Math.PI / 2; // mirando hacia la puerta de la jaula (−x)
    this.cuy.root.rotation.y = this.facing;

    this.cam = new ThirdPersonCamera(T, this.camera, this.world.physics);
    this.cam.yaw = Math.PI / 2;
    this.cam.snap(sp[0], sp[1], sp[2]);

    progress(0.92, 'Ajustando la pantalla');
    await tick();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));
    this.applyQuality();
    this.renderer.render(this.scene, this.camera); // compila shaders antes de empezar
    progress(1, 'Listo');
  }

  _lights() {
    const T = this.THREE, s = this.scene;
    s.add(new T.HemisphereLight(0xdfe9ff, 0x9a7a58, 1.05));
    const sun = new T.DirectionalLight(0xfff0d2, 1.15);
    sun.position.set(-8, 34, -22);
    sun.target.position.set(0, 0, 4);
    sun.castShadow = true;
    const size = this.mobile ? 1024 : 2048;
    sun.shadow.mapSize.set(size, size);
    const c = sun.shadow.camera; c.left = -34; c.right = 34; c.top = 34; c.bottom = -34; c.near = 1; c.far = 90;
    sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.06;
    s.add(sun); s.add(sun.target);
    this.sun = sun;
    const lamp = new T.PointLight(0xffd9a0, 0.9, 26, 1.6);
    lamp.position.set(13, 19.5, -22);
    s.add(lamp);
    const night = new T.PointLight(0xfff1c0, 0.5, 30, 1.8); // rendija de la puerta / luz del pasillo
    night.position.set(0, 4, 23);
    s.add(night);
  }

  // Motas de polvo flotando en la luz de la ventana
  _dust() {
    const T = this.THREE, n = 140, pos = new Float32Array(n * 3), seed = [];
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 50; pos[i * 3 + 1] = Math.random() * 28; pos[i * 3 + 2] = (Math.random() - 0.5) * 50;
      seed.push(Math.random() * 10);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    this.dust = new T.Points(g, new T.PointsMaterial({ color: 0xfff6dd, size: 0.12, transparent: true, opacity: 0.55, depthWrite: false }));
    this.dust.frustumCulled = false;
    this.dustSeed = seed;
    this.scene.add(this.dust);
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.8 ? 74 : 62; // más ancho en vertical (teléfono)
    this.camera.updateProjectionMatrix();
  }

  applyQuality() {
    const q = this.quality;
    this.renderer.setPixelRatio(q.pixelRatio);
    this.renderer.shadowMap.enabled = q.shadows;
    this.sun.castShadow = q.shadows;
    this.scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
    this.resize();
    this.onQuality(q);
  }

  setQuality(level) { // 0 alto, 1 medio, 2 bajo
    const base = Math.min(window.devicePixelRatio || 1, this.mobile ? 1.5 : 2);
    this.quality.level = level;
    this.quality.shadows = level < 2;
    this.quality.pixelRatio = level === 0 ? base : level === 1 ? Math.min(base, 1) : Math.max(0.6, Math.min(base, 1) * 0.75);
    this.applyQuality();
  }

  start() {
    this.running = true; this.paused = false;
    this.controls.setEnabled(true);
    this._last = performance.now();
    if (!this._raf) this._raf = requestAnimationFrame((t) => this._frame(t));
  }

  pause(on) {
    if (on === this.paused) return;
    this.paused = on;
    this.controls.setEnabled(!on);
    this.onPause(on);
    this._last = performance.now();
  }

  _frame(now) {
    this._raf = requestAnimationFrame((t) => this._frame(t));
    let dt = (now - this._last) / 1000; this._last = now;
    if (dt > 0.1) dt = 0.1;
    if (this.running && !this.paused) this.update(dt);
    this.renderer.render(this.scene, this.camera);
    this._measure(dt);
  }

  _measure(dt) {
    if (dt <= 0) return;
    this._fpsAcc += dt; this._fpsN++;
    if (this._fpsAcc < 0.5) return;
    this.fps = this._fpsN / this._fpsAcc; this._fpsAcc = 0; this._fpsN = 0;
    this.onFps(this.fps);
    // Calidad adaptativa: si se mantiene por debajo de 24 FPS, se baja un nivel (nunca se sube sola).
    if (!this.paused && this.running) {
      this._lowFor = this.fps < 24 ? this._lowFor + 0.5 : 0;
      if (this._lowFor >= 3 && this.quality.level < 2) { this._lowFor = 0; this.setQuality(this.quality.level + 1); }
    }
  }

  update(dt) {
    const input = this.controls.poll();
    if (input.pause) { this.pause(true); return; }
    this.time += dt;
    const phys = this.world.physics, body = this.body;

    // Cámara y dirección de movimiento
    const f = this.cam.forward();
    const rx = -f[1], rz = f[0];
    let wx = f[0] * input.moveY + rx * input.moveX, wz = f[1] * input.moveY + rz * input.moveX;
    const wl = Math.hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; }

    phys.updateMovers(this.time, [body]);
    stepBody(phys, body, { wishX: wx, wishZ: wz, run: input.run, jump: input.jump, jumpHeld: input.jumpHeld }, dt);
    for (const m of this.world.movers) if (m.handle) m.handle.position.set(m.dx, m.dy, m.dz);

    if (body.y < -8) { const s = this.world.spawns[0]; body.teleport(s[0], s[1] + 0.2, s[2]); }

    // Orientación del personaje hacia donde se mueve
    const sp = Math.hypot(body.vx, body.vz);
    if (sp > 0.5) {
      const target = Math.atan2(body.vx, body.vz);
      this.facing += angDiff(this.facing, target) * Math.min(1, dt * 14);
    }
    const root = this.cuy.root;
    root.position.set(body.x, body.y, body.z);
    root.rotation.y = this.facing;
    this.cuy.update(dt, { speed: sp, onGround: body.onGround, vy: body.vy, landImpact: body.landImpact, run: input.run });

    this.cam.update(dt, body.x, body.y, body.z, input.lookDX, input.lookDY, input.zoom);

    // Polvo
    const arr = this.dust.geometry.attributes.position.array;
    for (let i = 0; i < this.dustSeed.length; i++) {
      const s = this.dustSeed[i];
      arr[i * 3] += Math.sin(this.time * 0.3 + s) * dt * 0.25;
      arr[i * 3 + 1] += Math.cos(this.time * 0.22 + s * 1.7) * dt * 0.15 - dt * 0.03;
      if (arr[i * 3 + 1] < 0.2) arr[i * 3 + 1] = 27;
    }
    this.dust.geometry.attributes.position.needsUpdate = true;

    this._hudT -= dt;
    if (this._hudT <= 0) {
      this._hudT = 0.25;
      const z = this.world.zoneAt(body.x, body.y + 0.2, body.z);
      if (z !== this.zone) { this.zone = z; this.onZone(z); }
    }
  }

  // Utilidades para pruebas
  debugState() { const b = this.body; return { x: b.x, y: b.y, z: b.z, onGround: b.onGround, zone: this.zone, fps: this.fps, quality: this.quality.level }; }
  teleport(x, y, z) { this.body.teleport(x, y, z); this.cam.snap(x, y, z); }
}
