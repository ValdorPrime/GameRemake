// Motor del juego: ciclo principal, escena, iluminación, jugador, calidad adaptativa.
import { createMaterials } from '../render/Materials.js';
import { VisualSink } from '../render/Sink.js';
import { createWorld } from '../world/World.js';
import { CharacterBody, stepBody } from '../physics/Collision.js';
import { Cuy, CUY_TYPES, STYLES } from '../characters/Cuy.js';
import { Ambient } from '../world/Ambient.js';
import { ThirdPersonCamera } from '../camera/ThirdPersonCamera.js';
import { Controls } from '../input/Controls.js';
import { fillRoster, assignRoles, MATCH_SIZE, RESCUE_RANGE, SHOT_RANGE, SHOT_COOLDOWN, SURVIVOR_HP } from '../match/MatchConfig.js';
import { Match } from '../match/Match.js';
import { Ability, ABILITIES } from '../systems/Abilities.js';
import { Missions, CAP_CARRY_MUL } from '../systems/Missions.js';

const tick = () => new Promise((r) => setTimeout(r, 0));
const TAU = Math.PI * 2;
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

export class Game {
  constructor(THREE, { canvas, touchRoot, onZone, onFps, onPause, onQuality, onHud, onToast, onEnd, onDamage }) {
    this.THREE = THREE;
    this.canvas = canvas;
    this.onZone = onZone || (() => {});
    this.onFps = onFps || (() => {});
    this.onPause = onPause || (() => {});
    this.onQuality = onQuality || (() => {});
    this.onHud = onHud || (() => {});
    this.onToast = onToast || (() => {});
    this.onEnd = onEnd || (() => {});
    this.onDamage = onDamage || (() => {});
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
  async init(progress = () => {}, opts = {}) {
    const T = this.THREE;
    const typeIndex = opts.typeIndex || 0;
    this.typeIndex = typeIndex;
    progress(0.04, 'Preparando el motor gráfico');
    await tick();
    const renderer = new T.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(this.quality.pixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.renderer = renderer;
    this.scene = new T.Scene();
    this.scene.background = new T.Color(0x2a2430);
    this.scene.fog = new T.Fog(0x2a2430, 46, 120); // profundidad suave: separa el fondo del primer plano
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

    progress(0.8, 'Completando la sala con bots');
    await tick();
    this._setupMatch(opts);
    progress(0.88, 'Colocando misiones y objetos');
    await tick();
    this._buildObjects();

    progress(0.92, 'Ajustando la pantalla');
    await tick();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));
    this.applyQuality();
    this.renderer.render(this.scene, this.camera); // compila shaders antes de empezar
    progress(1, 'Listo');
  }


  // ---------- Partida de 15: humanos conectados + bots hasta completar ----------
  _setupMatch(opts) {
    const T = this.THREE;
    const humans = [{ id: 'me', name: opts.name || 'Cuy', typeIndex: this.typeIndex }];
    this.styleId = STYLES.some((x) => x.id === opts.style) ? opts.style : 'classic';
    let roster = fillRoster(humans, MATCH_SIZE, Math.random, CUY_TYPES.length);
    const force = opts.forceRole && opts.forceRole !== 'random' ? { id: 'me', role: opts.forceRole } : null;
    roster = assignRoles(roster, Math.random, force);
    this.roster = roster;
    this.match = new Match(roster);
    this.missions = new Missions(this.world.missionSpots);
    this.actors = new Map();
    const sp = this.world.spawns, cage = this.world.missionSpots.cage;
    const cx = (cage.x0 + cage.x1) / 2, cz = (cage.z0 + cage.z1) / 2;
    const me = roster.find((r) => r.id === 'me');
    this.myRole = me.role;
    roster.forEach((r, i) => {
      const type = CUY_TYPES[r.typeIndex % CUY_TYPES.length];
      const cuy = new Cuy(T, this.mats, type, { name: r.name, style: r.id === 'me' ? this.styleId : STYLES[Math.floor(Math.random() * STYLES.length)].id, low: r.id !== 'me' && this.mobile });
      cuy.root.rotation.order = 'YXZ';
      const p = sp[i];
      cuy.root.position.set(p[0], p[1], p[2]);
      const yaw = r.id === 'me' ? -Math.PI / 2 : Math.atan2(cx - p[0], cz - p[2]) + (Math.random() - 0.5) * 1.4;
      cuy.root.rotation.y = yaw;
      cuy.attachShadow(this.scene);
      if (r.id !== 'me') {
        // Los aliados impostores se ven en rojo sólo para otro impostor (el resto no sabe quién es quién)
        const ally = me.role === 'impostor' && r.role === 'impostor';
        cuy.attachNameTag(r.name, ally ? '#ff8a78' : '#fff1d6');
      } else cuy.setOutline(true);
      this.scene.add(cuy.root);
      this.actors.set(r.id, { id: r.id, cuy, x: p[0], y: p[1], z: p[2], yaw, tagBase: r.name, lying: 0 });
    });
    this.local = this.actors.get('me');
    this.cuy = this.local.cuy;
    const s0 = sp[0];
    this.body = new CharacterBody(s0[0], s0[1], s0[2]);
    this.facing = -Math.PI / 2;
    this.cam = new ThirdPersonCamera(T, this.camera, this.world.physics);
    this.cam.yaw = Math.PI / 2;
    this.cam.snap(s0[0], s0[1], s0[2]);
    this.ability = new Ability(CUY_TYPES[this.typeIndex % CUY_TYPES.length].id);
    this.carryingCap = false;
    this.exitOpenToasted = false;
    this.botHomeQueue = [];
    this.decoys = [];
    this.bursts = [];
    this.spectateId = null;
    this.hudData = {};
    this.endShown = false;
    this.match.start();
  }

  // ---------- Objetos del mundo: semillas, chapa, palanca, tapas, lámpara de la jaula ----------
  _buildObjects() {
    const T = this.THREE, sp = this.world.missionSpots;
    const lam = (c, e = 0) => new T.MeshLambertMaterial({ color: c, emissive: e });
    const glow = (c, op = 0.32) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
    const beaconGeo = new T.CylinderGeometry(0.3, 0.3, 7, 8, 1, true);
    const haloGeo = new T.CircleGeometry(1.1, 18);
    const root = new T.Group(); this.scene.add(root); this.objRoot = root;
    const beacon = (x, y, z, color) => {
      const g = new T.Group();
      const b = new T.Mesh(beaconGeo, glow(color)); b.position.y = 3.5;
      const h = new T.Mesh(haloGeo, glow(color, 0.4)); h.rotation.x = -Math.PI / 2; h.position.y = 0.05;
      g.add(b); g.add(h); g.position.set(x, y, z); root.add(g);
      return g;
    };

    // Semillas
    const seedGeo = new T.SphereGeometry(0.3, 10, 8);
    this.seedMeshes = sp.seeds.map((p) => {
      const grp = new T.Group(); grp.position.set(p[0], p[1] + 0.55, p[2]);
      const m = new T.Mesh(seedGeo, lam(0xe7b64a, 0x4a3208)); m.scale.set(1, 0.7, 1.5); m.castShadow = true;
      grp.add(m); root.add(grp);
      const bc = beacon(p[0], p[1], p[2], 0xffd24a);
      return { grp, bc };
    });

    // Chapa de botella
    const cap = new T.Group();
    const disk = new T.Mesh(new T.CylinderGeometry(0.95, 0.95, 0.22, 18), lam(0xd9453a, 0x2a0a06)); disk.castShadow = true;
    const rim = new T.Mesh(new T.CylinderGeometry(1.02, 1.02, 0.1, 18), lam(0xe8e2d0, 0x181612)); rim.position.y = -0.07;
    cap.add(disk); cap.add(rim); root.add(cap); this.capMesh = cap;
    this.capBeacon = beacon(sp.cap.from[0], sp.cap.from[1], sp.cap.from[2], 0x58c2b0);
    this.capTargetBeacon = beacon(sp.cap.deliver[0], sp.cap.deliver[1], sp.cap.deliver[2], 0x58c2b0);
    this.capTargetBeacon.children[1].scale.set(2.9, 2.9, 1); // halo del tamaño del radio de entrega

    // Palanca
    const lev = new T.Group(); lev.position.set(sp.lever[0], sp.lever[1], sp.lever[2]);
    const base = new T.Mesh(new T.BoxGeometry(1.6, 0.4, 1.0), lam(0x4a4f5a)); base.position.y = 0.2;
    const stick = new T.Group(); stick.position.y = 0.4;
    const rod = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 1.5, 8), lam(0xbfc5cf)); rod.position.y = 0.75;
    const knob = new T.Mesh(new T.SphereGeometry(0.28, 10, 8), lam(0xe0604a, 0x300a05)); knob.position.y = 1.55;
    stick.add(rod); stick.add(knob); stick.rotation.z = 0.7;
    lev.add(base); lev.add(stick); root.add(lev);
    this.leverStick = stick;
    this.leverBeacon = beacon(sp.lever[0], sp.lever[1], sp.lever[2], 0xff8fb5);

    // Tapas (escudo de un solo uso)
    const tapaGeo = new T.CylinderGeometry(0.8, 0.8, 0.16, 16);
    this.tapas = sp.tapas.map((p) => {
      const grp = new T.Group(); grp.position.set(p[0], p[1] + 0.5, p[2]);
      const m = new T.Mesh(tapaGeo, lam(0x7fa6c8, 0x14202c)); m.rotation.x = 0.5; m.castShadow = true; grp.add(m); root.add(grp);
      const bc = beacon(p[0], p[1], p[2], 0x8ec9ff);
      return { grp, bc, pos: p, taken: false };
    });

    // Lámpara de la jaula: roja hasta que las misiones abren la salida
    this.lampMat = new T.MeshBasicMaterial({ color: 0xe0604a });
    const lamp = new T.Mesh(new T.SphereGeometry(0.6, 12, 10), this.lampMat);
    lamp.position.set(...sp.cage.lamp); root.add(lamp);
    this.lampLight = new T.PointLight(0xe0604a, 1.2, 14, 1.6); this.lampLight.position.set(...sp.cage.lamp); root.add(this.lampLight);

    // Anillo de efecto de habilidades
    this.ringGeo = new T.RingGeometry(0.5, 0.8, 28);
    const mk = (color) => { const m = new T.Mesh(this.ringGeo, new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); m.rotation.x = -Math.PI / 2; m.visible = false; this.scene.add(m); return m; };
    for (let i = 0; i < 3; i++) this.bursts.push({ mesh: mk(0xffffff), t: 0 });
    this.isSurvivor = this.myRole === 'survivor';
    this._applyBeaconVisibility();
    this.ambient = new Ambient(T, this.scene, this.mats);
    // Trazadores de los disparos
    this.tracers = [];
    const tgeo = new T.BoxGeometry(0.1, 0.1, 1), tmat = () => new T.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 4; i++) { const m = new T.Mesh(tgeo, tmat()); m.visible = false; this.scene.add(m); this.tracers.push({ m, t: 0 }); }
    this.facingPitch = 0;
  }

  _applyBeaconVisibility() {
    const on = this.isSurvivor;
    for (const s of this.seedMeshes) s.bc.visible = on;
    for (const t of this.tapas) t.bc.visible = on;
    this.capBeacon.visible = on; this.capTargetBeacon.visible = false; this.leverBeacon.visible = on;
  }

  _burst(color) {
    const b = this.bursts.find((x) => x.t <= 0) || this.bursts[0];
    b.t = 0.6; b.mesh.material.color.setHex(color); b.mesh.visible = true;
    b.mesh.position.set(this.body.x, this.body.y + 0.08, this.body.z);
  }

  _fx() {
    return {
      hide: (on) => { this.hidden = on; this.match.setHidden('me', on); this.cuy.setAlpha(on ? 0.22 : 1); },
      decoy: (sec) => {
        const T = this.THREE;
        const cuy = new Cuy(T, this.mats, CUY_TYPES[this.typeIndex % CUY_TYPES.length], { name: '', style: this.styleId });
        cuy.setAlpha(0.85);
        this.scene.add(cuy.root);
        const body = new CharacterBody(this.body.x, this.body.y, this.body.z);
        this.decoys.push({ cuy, body, yaw: this.facing, t: sec });
      },
      burst: (c) => this._burst(c),
    };
  }

  _lights() {
    const T = this.THREE, s = this.scene;
    s.add(new T.HemisphereLight(0xe6eeff, 0xa88460, 1.25));
    const sun = new T.DirectionalLight(0xfff0d2, 1.15);
    sun.position.set(-8, 34, -22);
    sun.target.position.set(0, 0, 4);
    sun.castShadow = true;
    const size = this.mobile ? 1024 : 2048;
    sun.shadow.mapSize.set(size, size);
    const c = sun.shadow.camera; c.left = -30; c.right = 30; c.top = 30; c.bottom = -30; c.near = 1; c.far = 100;
    sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.06;
    s.add(sun); s.add(sun.target);
    this.sun = sun;
    const lamp = new T.PointLight(0xffd9a0, 0.9, 26, 1.6);
    lamp.position.set(13, 19.5, -22);
    s.add(lamp);
    const night = new T.PointLight(0xfff1c0, 0.5, 30, 1.8); // rendija de la puerta / luz del pasillo
    night.position.set(0, 4, 66);
    s.add(night);
  }

  // Motas de polvo flotando en la luz de la ventana
  _dust() {
    const T = this.THREE, n = 200, pos = new Float32Array(n * 3), seed = [];
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 50; pos[i * 3 + 1] = Math.random() * 28; pos[i * 3 + 2] = -25 + Math.random() * 95;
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
    const phys = this.world.physics, body = this.body, match = this.match;
    const me = match.get('me');
    const ended = match.phase === 'ended';
    const free = me.state === 'free' && !ended;

    // Estado del jugador según la partida (capturado / espectador / a salvo)
    const lockedByMatch = me.state !== 'free' || ended;
    if (lockedByMatch && !body._matchLock) { body._matchLock = true; body.locked = true; this.cuy.setArmed(false); this._dropCap(); this.ability.cancel(this._ctx()); }
    if (!lockedByMatch && body._matchLock) { body._matchLock = false; body.locked = false; this.ability.reset(this._ctx()); this.cuy.setAlpha(1); this.hidden = false; }

    // Cámara y dirección de movimiento
    const f = this.cam.forward();
    const rx = -f[1], rz = f[0];
    let wx = f[0] * input.moveY + rx * input.moveX, wz = f[1] * input.moveY + rz * input.moveX;
    const wl = Math.hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; }
    const wantsMove = Math.hypot(wx, wz) > 0.2;

    phys.updateMovers(this.time, [body, ...this.decoys.map((d) => d.body)]);
    stepBody(phys, body, { wishX: wx, wishZ: wz, run: input.run, jump: input.jump, jumpHeld: input.jumpHeld }, dt);
    for (const m of this.world.movers) if (m.handle) m.handle.position.set(m.dx, m.dy, m.dz);
    if (body.y < -8) { const s = this.world.spawns[0]; body.teleport(s[0], s[1] + 0.2, s[2]); }

    // Habilidad
    const ctx = this._ctx();
    if (free && input.ability) {
      const r = this.ability.activate(ctx);
      if (!r.ok) this.onToast({ cooldown: 'Habilidad recargando…', 'no-hide-zone': 'Sólo puedes ocultarte en un escondite', air: 'Úsala en el suelo', locked: 'Ahora no puedes usarla', active: 'Ya está activa' }[r.reason] || '');
    }
    this.ability.update(dt, ctx, wantsMove);
    this._syncHiddenAlpha();

    match.update(dt);
    this.ctxAction = null;
    if (free) this._interactions(dt, input);
    this._handleEvents();
    this._updateBots(dt);
    this._updateDecoys(dt);
    this._updateObjects(dt);
    this.ambient.update(this.time);
    for (const tr of this.tracers) { if (tr.t > 0) { tr.t -= dt; if (tr.t <= 0) tr.m.visible = false; } }
    this.sun.target.position.set(body.x, 0, body.z); this.sun.position.set(body.x - 8, 34, body.z - 22);

    // Orientación del personaje hacia donde se mueve
    const sp = Math.hypot(body.vx, body.vz);
    if (sp > 0.5) this.facing += angDiff(this.facing, Math.atan2(body.vx, body.vz)) * Math.min(1, dt * 14);
    const root = this.cuy.root;
    root.position.set(body.x, body.y, body.z);
    root.rotation.y = this.facing;
    this.local.x = body.x; this.local.y = body.y; this.local.z = body.z;
    // Capturado: tumbado de lado
    this.local.lying += ((me.state === 'captured' ? 1 : 0) - this.local.lying) * Math.min(1, dt * 8);
    // Inclinación del cuerpo según la pendiente (rampas): sube con el morro hacia arriba y baja con el morro hacia abajo
    let pitchT = 0;
    if (body.onGround && sp > 0.5) {
      const fx = Math.sin(this.facing), fz = Math.cos(this.facing), k = 0.7;
      const gh = (ox, oz) => body.y + 1.2 - phys.raycast(ox, body.y + 1.2, oz, 0, -1, 0, 3);
      const dh = gh(body.x + fx * k, body.z + fz * k) - gh(body.x - fx * k, body.z - fz * k);
      pitchT = Math.max(-0.55, Math.min(0.55, -Math.atan2(dh, 2 * k)));
    }
    this.facingPitch += (pitchT - this.facingPitch) * Math.min(1, dt * 9);
    root.rotation.x = this.facingPitch;
    root.rotation.z = this.local.lying * Math.PI / 2;
    root.position.y += this.local.lying * 0.35;
    root.visible = me.state !== 'spectator';
    this.cuy.update(dt, { speed: sp, onGround: body.onGround, vy: body.vy, landImpact: body.landImpact, run: input.run });
    if (this.cuy.shadow) { this.cuy.shadow.position.set(body.x, body.y + 0.05, body.z); }

    // Cámara: sigue al jugador, o a otro cuy si es espectador
    if (me.state === 'spectator') {
      const t = this._spectateTarget();
      if (t) this.cam.update(dt, t.x, t.y, t.z, input.lookDX, input.lookDY, input.zoom);
      else this.cam.update(dt, body.x, body.y, body.z, input.lookDX, input.lookDY, input.zoom);
    } else this.cam.update(dt, body.x, body.y, body.z, input.lookDX, input.lookDY, input.zoom);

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
      this._hudT = 0.2;
      const z = this.world.zoneAt(body.x, body.y + 0.2, body.z);
      if (z !== this.zone) { this.zone = z; this.onZone(z); }
      this.onHud(this._hud());
    }
  }

  _ctx() { return { body: this.body, physics: this.world.physics, zone: this.zone, fx: this._fxObj || (this._fxObj = this._fx()) }; }

  _syncHiddenAlpha() {
    // El escurridizo se hace casi invisible mientras está oculto
    if (this.ability.typeId === 'escurridizo' && !this.ability.isActive && this.hidden) { this.hidden = false; this.match.setHidden('me', false); this.cuy.setAlpha(1); }
  }

  _dropCap() {
    if (!this.carryingCap) return;
    this.carryingCap = false; this._applyMuls();
    this.missions.dropCap('me', [this.body.x, this.body.y, this.body.z]);
  }

  // Búsqueda del participante más cercano con un filtro
  _nearest(filter, maxDist) {
    let best = null, bd = maxDist;
    for (const p of this.match.list()) {
      if (p.id === 'me' || !filter(p)) continue;
      const a = this.actors.get(p.id);
      const d = Math.hypot(a.x - this.body.x, a.z - this.body.z);
      if (d < bd && Math.abs(a.y - this.body.y) < 2.2) { bd = d; best = { p, a, d }; }
    }
    return best;
  }

  // Captura / rescate / misiones / objetos: todo lo que hace E o el botón de acción
  _interactions(dt, input) {
    const m = this.match, me = m.get('me'), b = this.body, pos = [b.x, b.y, b.z];
    this.ctxAction = null;
    if (me.role === 'impostor') {
      this._impostorWeapon(dt, input, me);
      return;
    }
    // Superviviente: rescatar > soltar chapa > recoger chapa > palanca
    const cap = this._nearest((p) => p.role === 'survivor' && p.state === 'captured', RESCUE_RANGE + 0.6);
    const mi = this.missions;
    if (cap) {
      this.ctxAction = { label: 'RESCATAR (mantén)', hold: true };
      if (input.interactHeld) m.setRescuing('me', cap.p.id, cap.d);
    } else if (this.carryingCap) {
      this.ctxAction = { label: 'SOLTAR' };
      if (input.interact) {
        this.carryingCap = false; this._applyMuls();
        mi.dropCap('me', pos);
        this.onToast(mi.cap.delivered ? '¡Chapa entregada!' : 'Soltaste la chapa');
      }
    } else if (mi.canPickCap('me', pos)) {
      this.ctxAction = { label: 'RECOGER' };
      if (input.interact && mi.pickCap('me', pos)) { this.carryingCap = true; this._applyMuls(); this.onToast('Llévala al comedero de la jaula'); }
    } else if (mi.nearLever(pos)) {
      this.ctxAction = { label: 'ACTIVAR (mantén)', hold: true };
    }
    mi.holdLever(pos, !!(this.ctxAction && this.ctxAction.label.startsWith('ACTIVAR') && input.interactHeld), dt);
    const seed = mi.collectSeeds(pos);
    if (seed >= 0) this.onToast(`Semilla ${mi.seedsCollected()}/${mi.seedsTotal()}`);
    for (const t of this.tapas) {
      if (t.taken || Math.hypot(t.pos[0] - b.x, t.pos[2] - b.z) > 1.7 || Math.abs(t.pos[1] - b.y) > 1.6) continue;
      t.taken = true; m.giveShield('me', 25); this.onToast('Tapa: te protege de una captura (25 s)');
    }
    // Regreso a la jaula con la salida abierta
    const cg = this.world.missionSpots.cage;
    if (m.exitOpen && b.x > cg.x0 + 0.5 && b.x < cg.x1 && b.z > cg.z0 && b.z < cg.z1 && b.y < 3.2 && m.tryReturnHome('me')) this.onToast('¡Estás a salvo en la jaula!');
    if (mi.allDone() && !m.exitOpen) m.setExitOpen(true);
  }


  // Impostor: R / botón saca o guarda el arma. Armado, E / botón dispara (mantener = ráfaga) con 10 de daño; 5 tiros derriban.
  _impostorWeapon(dt, input, me) {
    const m = this.match, b = this.body;
    if (input.weapon) this._toggleWeapon();
    if (!me.armed) { this.ctxAction = { label: 'SACAR ARMA' }; if (input.interact) this._toggleWeapon(); return; }
    const cd = Math.max(me.shotCd, me.drawLeft);
    this.ctxAction = { label: cd > 0 ? 'RECARGA' : 'DISPARAR', disabled: cd > 0 };
    if (!(input.interact || input.interactHeld) || cd > 0) return;
    // Apuntado asistido: el superviviente libre más alineado con la cámara dentro de un cono, con línea de tiro libre
    const f = this.cam.forward(), phys = this.world.physics;
    let best = null, bestScore = 1e9;
    for (const p of m.list()) {
      if (p.id === 'me' || p.role !== 'survivor' || p.state !== 'free') continue;
      const a = this.actors.get(p.id);
      const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz);
      if (d > SHOT_RANGE || d < 0.01 || Math.abs(a.y - b.y) > 5) continue;
      const ang = Math.acos(Math.max(-1, Math.min(1, (dx * f[0] + dz * f[1]) / d)));
      if (ang > 0.42) continue;
      const dy = (a.y + 0.6) - (b.y + 0.7), L = Math.hypot(d, dy);
      if (phys.raycast(b.x, b.y + 0.7, b.z, dx / L, dy / L, dz / L, L - 0.6, true) < L - 0.7) continue; // pared o mueble de por medio (los barrotes no tapan)
      const score = ang * 10 + d * 0.15;
      if (score < bestScore) { bestScore = score; best = { p, a, d }; }
    }
    // El cuy se gira hacia donde dispara
    const yaw = best ? Math.atan2(best.a.x - b.x, best.a.z - b.z) : Math.atan2(f[0], f[1]);
    this.facing = yaw;
    this.cuy.fireFlash();
    const gx = b.x + Math.sin(yaw) * 1.2, gy = b.y + 0.75, gz = b.z + Math.cos(yaw) * 1.2;
    if (!best) { me.shotCd = SHOT_COOLDOWN; this._tracer(gx, gy, gz, gx + Math.sin(yaw) * 14, gy, gz + Math.cos(yaw) * 14); return; }
    const r = m.shoot('me', best.p.id, best.d);
    this._tracer(gx, gy, gz, best.a.x, best.a.y + 0.6, best.a.z);
    if (r.ok) { best.a.cuy.flash(0.3); this.onToast(r.captured ? `${best.p.name} cayó (0/${SURVIVOR_HP})` : `Impacto a ${best.p.name}: ${r.hp}/${SURVIVOR_HP}`); }
    else if (r.reason === 'shield') this.onToast('¡Tenía una tapa y absorbió el disparo!');
    else if (r.reason === 'hidden') this.onToast('No lo encuentras: está escondido');
  }

  _toggleWeapon() {
    const m = this.match, me = m.get('me');
    if (me.role !== 'impostor' || me.state !== 'free') return;
    m.setArmed('me', !me.armed);
    this.cuy.setArmed(me.armed);
    this._applyMuls();
    this._burst(me.armed ? 0x6a6a7a : 0xffffff);
    this.onToast(me.armed ? 'Sacaste el arma: traje negro y gafas' : 'Guardaste el arma: vuelves a ser un cuy normal');
  }

  _applyMuls() {
    const me = this.match.get('me');
    this.body.carryMul = (this.carryingCap ? CAP_CARRY_MUL : 1) * (me.armed ? 0.92 : 1);
  }

  _tracer(x0, y0, z0, x1, y1, z1) {
    const tr = this.tracers.find((t) => t.t <= 0) || this.tracers[0];
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dx, dy, dz) || 1;
    tr.m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    tr.m.scale.set(1, 1, L);
    tr.m.lookAt(x1, y1, z1);
    tr.m.visible = true; tr.t = 0.09;
  }

  _handleEvents() {
    const m = this.match;
    for (const e of m.drainEvents()) {
      const name = (id) => (id === 'me' ? 'Tú' : m.get(id)?.name || '?');
      if (e.type === 'hit') {
        if (e.victim === 'me') { this.onToast(`¡Te dispararon! ${e.hp}/${SURVIVOR_HP}`); this.cuy.flash(0.4); this.onDamage(); }
      } else if (e.type === 'captured') {
        if (e.victim === 'me') this.onToast('¡Te capturaron! Alguien debe rescatarte en 60 s');
      } else if (e.type === 'rescued') {
        if (e.victim === 'me') this.onToast('¡Te rescataron! 4 s de inmunidad');
        else if (e.by === 'me') this.onToast('Rescataste a ' + name(e.victim));
      } else if (e.type === 'eliminated') {
        if (e.id === 'me') this.onToast('Quedaste eliminado: ahora eres espectador');
        else this.onToast(name(e.id) + ' fue eliminado');
      } else if (e.type === 'exitOpen') {
        this.lampMat.color.setHex(0x58e08a); this.lampLight.color.setHex(0x58e08a);
        if (!this.exitOpenToasted) { this.exitOpenToasted = true; this.onToast('¡Salida abierta! Vuelve a la jaula'); }
        // Provisional hasta la Fase 3: los bots superviviente esperan dentro de la jaula y se dan por a salvo
        let k = 0;
        for (const p of m.list()) if (p.kind === 'bot' && p.role === 'survivor' && p.state === 'free') this.botHomeQueue.push({ id: p.id, t: 1.5 + 0.35 * k++ });
        this.capTargetBeacon.visible = false;
      } else if (e.type === 'end' && !this.endShown) {
        this.endShown = true;
        this.onEnd({ winner: e.winner, reason: e.reason, myRole: this.myRole, mine: m.get('me').state });
      }
    }
  }

  // Los bots aún no se mueven (Fase 3): aquí sólo se les coloca según su estado en la partida.
  _updateBots(dt) {
    const m = this.match;
    for (const q of this.botHomeQueue) { q.t -= dt; if (q.t <= 0) m.tryReturnHome(q.id); }
    this.botHomeQueue = this.botHomeQueue.filter((q) => q.t > 0);
    for (const p of m.list()) {
      if (p.id === 'me') continue;
      const a = this.actors.get(p.id), c = a.cuy;
      a.lying += ((p.state === 'captured' ? 1 : 0) - a.lying) * Math.min(1, dt * 8);
      c.root.rotation.z = a.lying * Math.PI / 2;
      c.root.position.y = a.y + a.lying * 0.35;
      c.root.visible = p.state !== 'spectator';
      if (c.shadow) c.shadow.visible = p.state !== 'spectator';
      if (p.state === 'captured') c.setTagText(`${a.tagBase} ${Math.ceil(p.captureLeft)} s${p.rescueProgress > 0 ? ' ↑' : ''}`, '#ffb066');
      else if (p.role === 'survivor' && p.hp < SURVIVOR_HP && p.state === 'free') c.setTagText(`${a.tagBase} ♥${p.hp}`, '#ff9a8a');
      else c.setTagText(a.tagBase, m.get('me').role === 'impostor' && p.role === 'impostor' ? '#ff8a78' : '#fff1d6');
      if (c.root.visible) c.update(dt, { speed: 0, onGround: true, vy: 0, landImpact: 0, run: false });
      if (c.shadow && c.root.visible) c.shadow.position.set(a.x, a.y + 0.05, a.z);
    }
  }

  _updateDecoys(dt) {
    for (const d of this.decoys) {
      d.t -= dt;
      const wx = Math.sin(d.yaw), wz = Math.cos(d.yaw);
      stepBody(this.world.physics, d.body, { wishX: wx, wishZ: wz, run: true, jump: false, jumpHeld: false }, dt);
      d.cuy.root.position.set(d.body.x, d.body.y, d.body.z); d.cuy.root.rotation.y = d.yaw;
      d.cuy.update(dt, { speed: Math.hypot(d.body.vx, d.body.vz), onGround: d.body.onGround, vy: d.body.vy, landImpact: 0, run: true });
      if (d.t <= 0) { this.scene.remove(d.cuy.root); }
    }
    this.decoys = this.decoys.filter((d) => d.t > 0);
  }

  _updateObjects(dt) {
    const mi = this.missions, T = this.time;
    mi.seedTaken.forEach((taken, i) => {
      const s = this.seedMeshes[i]; s.grp.visible = !taken; if (this.isSurvivor) s.bc.visible = !taken;
      s.grp.rotation.y = T * 1.6 + i; s.grp.position.y = this.world.missionSpots.seeds[i][1] + 0.55 + Math.sin(T * 2.4 + i) * 0.12;
    });
    const cp = mi.cap, sp = this.world.missionSpots;
    if (cp.holder === 'me') this.capMesh.position.set(this.body.x, this.body.y + 1.9, this.body.z);
    else this.capMesh.position.set(cp.pos[0], cp.pos[1] + 0.2, cp.pos[2]);
    this.capMesh.rotation.y = T * 1.2;
    this.capBeacon.visible = this.isSurvivor && !cp.delivered && cp.holder === null;
    this.capBeacon.position.set(cp.pos[0], cp.pos[1], cp.pos[2]);
    this.capTargetBeacon.visible = this.isSurvivor && cp.holder === 'me';
    this.leverBeacon.visible = this.isSurvivor && !mi.leverDone;
    this.leverStick.rotation.z = 0.7 - 1.4 * (mi.leverHeld / 3);
    for (const t of this.tapas) { t.grp.visible = !t.taken; if (this.isSurvivor) t.bc.visible = !t.taken; t.grp.rotation.y = T * 1.4; }
    for (const b of this.bursts) {
      if (b.t <= 0) continue;
      b.t -= dt; const k = 1 - Math.max(0, b.t) / 0.6;
      b.mesh.scale.setScalar(1 + k * 3.2); b.mesh.material.opacity = 0.8 * (1 - k);
      if (b.t <= 0) b.mesh.visible = false;
    }
    void sp;
  }

  _spectateTarget() {
    const m = this.match;
    if (this.spectateId) { const p = m.get(this.spectateId); if (p && (p.state === 'free' || p.state === 'captured')) return this.actors.get(this.spectateId); }
    const c = m.list().find((p) => p.id !== 'me' && (p.state === 'free' || p.state === 'captured'));
    this.spectateId = c ? c.id : null;
    return c ? this.actors.get(c.id) : null;
  }

  // Datos para el HUD (se envían unas 5 veces por segundo)
  _hud() {
    const m = this.match, me = m.get('me'), ab = this.ability, def = ab.def;
    const c = m.counts();
    return {
      role: me.role, state: me.state, timeLeft: m.timeLeft, exitOpen: m.exitOpen,
      missions: me.role === 'survivor' ? this.missions.list() : null,
      survivors: { free: c.survivorsFree, captured: c.survivorsCaptured, home: c.survivorsHome, out: c.survivorsOut },
      ability: { icon: def.icon, name: def.name, hint: def.hint, cdFrac: ab.cooldownFrac, active: ab.isActive, ready: ab.cd <= 0 && !ab.isActive },
      action: this.ctxAction || null,
      shield: me.shield, immune: me.immune, captureLeft: me.state === 'captured' ? me.captureLeft : 0,
      carrying: this.carryingCap, ended: m.phase === 'ended',
      hp: me.hp, maxHp: SURVIVOR_HP, armed: me.armed,
    };
  }

  // Utilidades para pruebas
  debugState() { const b = this.body; return { x: b.x, y: b.y, z: b.z, onGround: b.onGround, zone: this.zone, fps: this.fps, quality: this.quality.level, role: this.myRole, phase: this.match.phase, players: this.match.list().length, impostors: this.match.list().filter((p) => p.role === 'impostor').length }; }
  teleport(x, y, z) { this.body.teleport(x, y, z); this.cam.snap(x, y, z); }
}
