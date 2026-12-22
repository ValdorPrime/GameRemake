// Controles unificados: joystick táctil, arrastre para la cámara, botones, teclado y ratón.
// Entrega un estado simple que consume el juego; no conoce la física ni el 3D.

const JOY_R = 56;          // recorrido visible de la palanca (px)
const SPRINT_ON = 72;      // empujar el dedo más allá del aro activa la carrera
const SPRINT_OFF = 62;     // …y se mantiene hasta volver dentro (evita parpadeos)
const BASE_R = 62;         // radio de la base del joystick
const LOOK_RATE = 35;      // suavizado del giro de cámara (mayor = más directo)

export class Controls {
  constructor(root, canvas) {
    this.root = root;          // contenedor de la interfaz táctil
    this.canvas = canvas;
    this.move = { x: 0, y: 0 }; // x: derecha, y: adelante (−1..1)
    this.look = { dx: 0, dy: 0 };
    this.zoom = 0;
    this.jumpPressed = false;
    this.jumpHeld = false;
    this.runHeld = false;
    this.pausePressed = false;
    this.interactPressed = false; this.interactHeld = false; this.abilityPressed = false; this.weaponPressed = false;
    this.enabled = false;
    this.keys = new Set();
    this.touchMode = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    this._joy = null;     // { id, ox, oy }
    this._look = null;    // { id, x, y }
    this._runToggle = false;
    this._sprint = false;
    this._pollAt = 0;
    this._mouseLook = false;
    this._loadStyles();
    this._bind();
    this.setTouchUI(this.touchMode);
  }

  _loadStyles() {
    if (document.getElementById('css-controls')) return;
    const link = document.createElement('link');
    link.id = 'css-controls'; link.rel = 'stylesheet';
    link.href = new URL('../../css/controls.css', import.meta.url).href;
    document.head.appendChild(link);
  }

  setTouchUI(on) {
    this.touchMode = on;
    this.root.classList.toggle('touch', on);
  }

  setEnabled(on) {
    this.enabled = on;
    if (!on) this.reset();
  }

  reset() {
    this.interactHeld = false; this.keys.clear(); this.jumpHeld = false; this.runHeld = false;
    this._runToggle = false; this._look = null; this._mouseLook = false;
    this.look.dx = this.look.dy = 0; this._pollAt = 0;
    this._releaseJoy();
    const run = this.root.querySelector('#btn-run'); if (run) run.classList.remove('on');
  }

  _releaseJoy() {
    this._joy = null; this.move.x = this.move.y = 0; this._sprint = false;
    this._updateJoyVisual(0, 0, false);
  }

  _bind() {
    const $ = (s) => this.root.querySelector(s);
    this.joyBase = $('#joy-base'); this.joyKnob = $('#joy-knob');

    // ---- Teclado ----
    window.addEventListener('keydown', (e) => {
      if (!this.enabled) return;
      if (e.code === 'Escape' || e.code === 'KeyP') { this.pausePressed = true; e.preventDefault(); return; }
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (e.code === 'KeyR' && !this.keys.has('KeyR')) this.weaponPressed = true;
      if (e.code === 'KeyE' && !this.keys.has('KeyE')) this.interactPressed = true;
      if (e.code === 'KeyE') this.interactHeld = true;
      if ((e.code === 'KeyQ' || e.code === 'KeyF') && !this.keys.has(e.code)) this.abilityPressed = true;
      if (e.code === 'Space') { if (!this.keys.has('Space')) this.jumpPressed = true; this.jumpHeld = true; }
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') this.jumpHeld = false;
      if (e.code === 'KeyE') this.interactHeld = false;
      this.keys.delete(e.code);
    });
    window.addEventListener('blur', () => this.reset());

    // ---- Ratón: arrastrar para girar la cámara; rueda = zoom ----
    for (const el of [this.canvas, this.root]) {
      el.addEventListener('mousedown', () => { if (!this.enabled) return; this._mouseLook = true; });
      el.addEventListener('wheel', (e) => { if (!this.enabled) return; this.zoom += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
      el.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    window.addEventListener('mouseup', () => { this._mouseLook = false; });
    window.addEventListener('mousemove', (e) => {
      if (!this.enabled || !this._mouseLook) return;
      this.look.dx += e.movementX; this.look.dy += e.movementY;
    });

    // ---- Táctil: joystick abajo a la izquierda, cámara arrastrando en el resto ----
    const moveJoy = (t) => {
      let dx = t.clientX - this._joy.ox, dy = t.clientY - this._joy.oy;
      const raw = Math.hypot(dx, dy);
      this._sprint = raw >= (this._sprint ? SPRINT_OFF : SPRINT_ON);
      if (raw > JOY_R) { dx = (dx / raw) * JOY_R; dy = (dy / raw) * JOY_R; }
      const mag = Math.min(1, raw / JOY_R);
      const dead = mag < 0.12 ? 0 : (mag - 0.12) / 0.88;
      const a = Math.atan2(dy, dx);
      this.move.x = Math.cos(a) * dead; this.move.y = -Math.sin(a) * dead;
      this._updateJoyVisual(dx, dy, true);
    };
    // Si el navegador se traga un touchend, se suelta el control huérfano en el siguiente toque
    const dropStale = (e) => {
      if (!e.touches) return;
      const live = new Set(Array.from(e.touches, (t) => t.identifier));
      if (this._joy && !live.has(this._joy.id)) this._releaseJoy();
      if (this._look && !live.has(this._look.id)) this._look = null;
    };
    const start = (e) => {
      if (!this.enabled) return;
      dropStale(e);
      let handled = false;
      for (const t of e.changedTouches) {
        const target = t.target;
        if (target.closest && target.closest('.act-btn, .round')) continue; // los botones gestionan su propio toque
        handled = true;
        if (!this._joy && this._inJoyZone(t)) {
          // Dentro del círculo manda su centro; fuera de él, el punto donde cae el dedo (sin saltos)
          const r = this.joyBase.getBoundingClientRect();
          const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          const onBase = Math.hypot(t.clientX - cx, t.clientY - cy) <= BASE_R;
          this._joy = { id: t.identifier, ox: onBase ? cx : t.clientX, oy: onBase ? cy : t.clientY };
          moveJoy(t);
        } else if (!this._look) {
          this._look = { id: t.identifier, x: t.clientX, y: t.clientY };
        }
      }
      if (handled) e.preventDefault();
    };
    const moveT = (e) => {
      if (!this.enabled) return;
      for (const t of e.changedTouches) {
        if (this._joy && t.identifier === this._joy.id) {
          moveJoy(t);
        } else if (this._look && t.identifier === this._look.id) {
          this.look.dx += t.clientX - this._look.x; this.look.dy += t.clientY - this._look.y;
          this._look.x = t.clientX; this._look.y = t.clientY;
        }
      }
      e.preventDefault();
    };
    const end = (e) => {
      for (const t of e.changedTouches) {
        if (this._joy && t.identifier === this._joy.id) this._releaseJoy();
        if (this._look && t.identifier === this._look.id) this._look = null;
      }
    };
    this.root.addEventListener('touchstart', start, { passive: false });
    this.root.addEventListener('touchmove', moveT, { passive: false });
    this.root.addEventListener('touchend', end);
    this.root.addEventListener('touchcancel', end);

    // ---- Botones táctiles ----
    const jump = $('#btn-jump'), run = $('#btn-run'), pause = $('#btn-pause');
    const press = (el, down, up) => {
      el.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); if (this.enabled) down(); }, { passive: false });
      el.addEventListener('touchend', (e) => { e.preventDefault(); e.stopPropagation(); up && up(); });
      el.addEventListener('touchcancel', () => up && up());
      el.addEventListener('mousedown', (e) => { e.stopPropagation(); if (this.enabled) down(); });
      el.addEventListener('mouseup', () => up && up());
      el.addEventListener('mouseleave', () => up && up());
    };
    press(jump, () => { this.jumpPressed = true; this.jumpHeld = true; jump.classList.add('down'); }, () => { this.jumpHeld = false; jump.classList.remove('down'); });
    press(run, () => { this._runToggle = !this._runToggle; run.classList.toggle('on', this._runToggle); });
    const act = $('#btn-act'), abi = $('#btn-ability');
    press(act, () => { this.interactPressed = true; this.interactHeld = true; act.classList.add('down'); }, () => { this.interactHeld = false; act.classList.remove('down'); });
    press(abi, () => { this.abilityPressed = true; abi.classList.add('down'); }, () => abi.classList.remove('down'));
    const wpn = $('#btn-weapon');
    press(wpn, () => { this.weaponPressed = true; wpn.classList.add('down'); }, () => wpn.classList.remove('down'));
    pause.addEventListener('click', (e) => { e.stopPropagation(); if (this.enabled) this.pausePressed = true; });
  }

  _inJoyZone(t) {
    return t.clientX < window.innerWidth * 0.42 && t.clientY > window.innerHeight * 0.38;
  }

  _updateJoyVisual(dx, dy, active) {
    if (!this.joyBase) return;
    this.joyBase.classList.toggle('active', active);
    this.joyBase.classList.toggle('sprint', this._sprint);
    this.joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  }

  // Lee y consume los eventos de este fotograma.
  poll(now = performance.now()) {
    let x = this.move.x, y = this.move.y;
    const k = this.keys;
    const kx = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    const ky = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    if (kx || ky) { const l = Math.hypot(kx, ky); x = kx / l; y = ky / l; }
    // El giro se reparte en pocos fotogramas: mismo recorrido total, sin tirones
    const dt = this._pollAt ? Math.min(0.1, Math.max(0, (now - this._pollAt) / 1000)) : 1 / 60;
    this._pollAt = now;
    const s = 1 - Math.exp(-LOOK_RATE * dt);
    let lx = this.look.dx * s, ly = this.look.dy * s;
    if (Math.abs(this.look.dx - lx) < 0.3) lx = this.look.dx;
    if (Math.abs(this.look.dy - ly) < 0.3) ly = this.look.dy;
    this.look.dx -= lx; this.look.dy -= ly;
    const out = {
      moveX: x, moveY: y,
      lookDX: lx, lookDY: ly, zoom: this.zoom,
      jump: this.jumpPressed, jumpHeld: this.jumpHeld,
      run: this._sprint || this._runToggle || k.has('ShiftLeft') || k.has('ShiftRight'),
      pause: this.pausePressed,
      interact: this.interactPressed, interactHeld: this.interactHeld, ability: this.abilityPressed, weapon: this.weaponPressed,
    };
    this.zoom = 0; this.jumpPressed = false; this.pausePressed = false;
    this.interactPressed = false; this.abilityPressed = false; this.weaponPressed = false;
    return out;
  }
}
