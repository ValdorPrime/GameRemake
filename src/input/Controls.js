// Controles unificados: joystick táctil, arrastre para la cámara, botones, teclado y ratón.
// Entrega un estado simple que consume el juego; no conoce la física ni el 3D.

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
    this._mouseLook = false;
    this._bind();
    this.setTouchUI(this.touchMode);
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
    this.interactHeld = false; this.keys.clear(); this.move.x = this.move.y = 0; this.jumpHeld = false; this.runHeld = false;
    this._runToggle = false; this._joy = null; this._look = null;
    this._updateJoyVisual(0, 0, false);
    const run = this.root.querySelector('#btn-run'); if (run) run.classList.remove('on');
  }

  _bind() {
    const $ = (s) => this.root.querySelector(s);
    this.joyBase = $('#joy-base'); this.joyKnob = $('#joy-knob'); this.joyZone = $('#joy-zone');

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

    // ---- Ratón: arrastrar con botón izquierdo/derecho para girar la cámara; rueda = zoom ----
    for (const el of [this.canvas, this.root]) {
      el.addEventListener('mousedown', (e) => { if (!this.enabled) return; this._mouseLook = true; });
      el.addEventListener('wheel', (e) => { if (!this.enabled) return; this.zoom += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
      el.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    window.addEventListener('mouseup', () => { this._mouseLook = false; });
    window.addEventListener('mousemove', (e) => {
      if (!this.enabled || !this._mouseLook) return;
      this.look.dx += e.movementX; this.look.dy += e.movementY;
    });

    // ---- Táctil: joystick en la mitad izquierda, cámara arrastrando en la derecha ----
    const zone = this.joyZone;
    const start = (e) => {
      if (!this.enabled) return;
      let handled = false;
      for (const t of e.changedTouches) {
        const target = t.target;
        if (target.closest && target.closest('.act-btn, .round')) continue; // los botones gestionan su propio toque
        handled = true;
        if (t.clientX < window.innerWidth * 0.42 && t.clientY > window.innerHeight * 0.38 && !this._joy) {
          // Joystick fijo abajo a la izquierda: el origen es el centro de su base, no donde cae el dedo
          const r = this.joyBase.getBoundingClientRect();
          this._joy = { id: t.identifier, ox: r.left + r.width / 2, oy: r.top + r.height / 2 };
          this._updateJoyVisual(0, 0, true);
          moveJoy(t);
        } else if (!this._look) {
          this._look = { id: t.identifier, x: t.clientX, y: t.clientY };
        }
      }
      if (handled) e.preventDefault();
    };
    const moveJoy = (t) => {
      const R = 56; let dx = t.clientX - this._joy.ox, dy = t.clientY - this._joy.oy;
      const l = Math.hypot(dx, dy); if (l > R) { dx = (dx / l) * R; dy = (dy / l) * R; }
      const mag = Math.min(1, Math.hypot(dx, dy) / R);
      const dead = mag < 0.12 ? 0 : (mag - 0.12) / 0.88;
      const a = Math.atan2(dy, dx);
      this.move.x = Math.cos(a) * dead; this.move.y = -Math.sin(a) * dead;
      this._updateJoyVisual(dx, dy, true);
    };
    const moveT = (e) => {
      if (!this.enabled) return;
      for (const t of e.changedTouches) {
        if (this._joy && t.identifier === this._joy.id) {
          moveJoy(t);
        } else if (this._look && t.identifier === this._look.id) {
          this.look.dx += (t.clientX - this._look.x) * 1.15; this.look.dy += (t.clientY - this._look.y) * 1.15;
          this._look.x = t.clientX; this._look.y = t.clientY;
        }
      }
      e.preventDefault();
    };
    const end = (e) => {
      for (const t of e.changedTouches) {
        if (this._joy && t.identifier === this._joy.id) { this._joy = null; this.move.x = this.move.y = 0; this._updateJoyVisual(0, 0, false); }
        if (this._look && t.identifier === this._look.id) this._look = null;
      }
    };
    const surface = this.root;
    surface.addEventListener('touchstart', start, { passive: false });
    surface.addEventListener('touchmove', moveT, { passive: false });
    surface.addEventListener('touchend', end);
    surface.addEventListener('touchcancel', end);
    void zone;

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

  _updateJoyVisual(dx, dy, active, cx, cy) {
    if (!this.joyBase) return;
    this.joyBase.classList.toggle('active', active);
    this.joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  }

  // Lee y consume los eventos de este fotograma.
  poll() {
    let x = this.move.x, y = this.move.y;
    const k = this.keys;
    const kx = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    const ky = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    if (kx || ky) { const l = Math.hypot(kx, ky); x = kx / l; y = ky / l; }
    const out = {
      moveX: x, moveY: y,
      lookDX: this.look.dx, lookDY: this.look.dy, zoom: this.zoom,
      jump: this.jumpPressed, jumpHeld: this.jumpHeld,
      run: this._runToggle || k.has('ShiftLeft') || k.has('ShiftRight'),
      pause: this.pausePressed,
      interact: this.interactPressed, interactHeld: this.interactHeld, ability: this.abilityPressed, weapon: this.weaponPressed,
    };
    this.look.dx = this.look.dy = 0; this.zoom = 0; this.jumpPressed = false; this.pausePressed = false;
    this.interactPressed = false; this.abilityPressed = false; this.weaponPressed = false;
    return out;
  }
}
