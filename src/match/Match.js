// Reglas de la partida (sin 3D ni red): estados, captura, rescate, espectador y condiciones de victoria.
// Es la única fuente de verdad: los bots (Fase 3) y el multijugador (Fase 4) usarán esta misma API.
//
// Estados de un participante:  free → captured (60 s) → spectator   |  captured → free (rescatado)
//                              free → home (superviviente dentro de la jaula con la salida habilitada)
// Victoria de SUPERVIVIENTES: la salida está habilitada (misiones cumplidas), ya no queda ningún superviviente
//   libre ni capturado en juego y al menos uno ha vuelto a la jaula.
// Victoria de IMPOSTORES: no queda ningún superviviente en juego ni en la jaula, o se acaba el tiempo.
import {
  MATCH_SECONDS, CAPTURE_SECONDS, CAPTURE_RANGE, CAPTURE_COOLDOWN, RESCUE_RANGE, RESCUE_HOLD, RESCUE_IMMUNITY, HIDE_DETECT_RANGE,
  SURVIVOR_HP, SHOT_DAMAGE, SHOT_COOLDOWN, DRAW_TIME, SHOT_RANGE, RESCUED_HP,
} from './MatchConfig.js';

export class Match {
  constructor(roster, { seconds = MATCH_SECONDS } = {}) {
    this.players = new Map();
    for (const p of roster) {
      this.players.set(p.id, {
        id: p.id, name: p.name, kind: p.kind, typeIndex: p.typeIndex, role: p.role,
        state: 'free', hp: p.role === 'survivor' ? SURVIVOR_HP : 100, armed: false, drawLeft: 0, shotCd: 0, captureLeft: 0, captureCd: 0, shield: 0, immune: 0, hidden: false, rescueProgress: 0, rescuer: null,
      });
    }
    this.timeLeft = seconds;
    this.phase = 'lobby'; // lobby | playing | ended
    this.result = null;   // { winner: 'survivors' | 'impostors', reason }
    this.exitOpen = false; // la jaula acepta el regreso (misiones cumplidas)
    this.events = [];
    this._rescuing = new Map(); // rescuerId -> { targetId, dist }
  }

  start() { this.phase = 'playing'; this._emit('start'); }
  _emit(type, data = {}) { this.events.push({ type, ...data }); }
  drainEvents() { const e = this.events; this.events = []; return e; }
  get(id) { return this.players.get(id); }
  list() { return [...this.players.values()]; }
  inPlay(p) { return p.state === 'free' || p.state === 'captured'; }

  counts() {
    const c = { survivorsFree: 0, survivorsCaptured: 0, survivorsHome: 0, survivorsOut: 0, impostors: 0 };
    for (const p of this.players.values()) {
      if (p.role === 'impostor') { c.impostors++; continue; }
      if (p.state === 'free') c.survivorsFree++;
      else if (p.state === 'captured') c.survivorsCaptured++;
      else if (p.state === 'home') c.survivorsHome++;
      else c.survivorsOut++;
    }
    return c;
  }

  setExitOpen(open) { if (open && !this.exitOpen) { this.exitOpen = true; this._emit('exitOpen'); } }
  setHidden(id, hidden) { const p = this.get(id); if (p) p.hidden = !!hidden && p.state === 'free'; }
  giveShield(id, seconds) { const p = this.get(id); if (p) p.shield = Math.max(p.shield, seconds); }

  // ---- Captura ----
  // Devuelve { ok, reason?, shielded? }
  tryCapture(impostorId, victimId, dist) {
    if (this.phase !== 'playing') return { ok: false, reason: 'no-playing' };
    const a = this.get(impostorId), v = this.get(victimId);
    if (!a || !v) return { ok: false, reason: 'unknown' };
    if (a.role !== 'impostor' || a.state !== 'free') return { ok: false, reason: 'not-impostor' };
    if (v.role !== 'survivor' || v.state !== 'free') return { ok: false, reason: 'bad-target' };
    if (a.captureCd > 0) return { ok: false, reason: 'cooldown' };
    if (dist > CAPTURE_RANGE) return { ok: false, reason: 'range' };
    if (v.hidden && dist > HIDE_DETECT_RANGE) return { ok: false, reason: 'hidden' };
    if (v.immune > 0) return { ok: false, reason: 'immune' };
    a.captureCd = CAPTURE_COOLDOWN;
    if (v.shield > 0) { // la tapa absorbe una captura
      v.shield = 0;
      this._emit('shieldBlocked', { impostor: a.id, victim: v.id });
      return { ok: false, reason: 'shield', shielded: true };
    }
    v.state = 'captured'; v.captureLeft = CAPTURE_SECONDS; v.hidden = false; v.rescueProgress = 0; v.rescuer = null;
    this._emit('captured', { impostor: a.id, victim: v.id });
    this._checkWin();
    return { ok: true };
  }

  // ---- Arma del impostor: sacar/guardar y disparar (10 de daño; los supervivientes tienen 50 de vida) ----
  setArmed(id, on) {
    const p = this.get(id);
    if (!p || p.role !== 'impostor' || p.state !== 'free' || this.phase !== 'playing') return false;
    if (p.armed === on) return true;
    p.armed = on; p.drawLeft = on ? DRAW_TIME : 0;
    this._emit(on ? 'drawn' : 'holstered', { id });
    return true;
  }
  // dist = distancia al objetivo (la línea de tiro libre la comprueba quien llama)
  shoot(impostorId, victimId, dist) {
    if (this.phase !== 'playing') return { ok: false, reason: 'no-playing' };
    const a = this.get(impostorId), v = this.get(victimId);
    if (!a || !v) return { ok: false, reason: 'unknown' };
    if (a.role !== 'impostor' || a.state !== 'free') return { ok: false, reason: 'not-impostor' };
    if (!a.armed) return { ok: false, reason: 'holstered' };
    if (a.drawLeft > 0) return { ok: false, reason: 'drawing' };
    if (a.shotCd > 0) return { ok: false, reason: 'cooldown' };
    a.shotCd = SHOT_COOLDOWN; // el disparo se gasta aunque falle
    if (v.role !== 'survivor' || v.state !== 'free') return { ok: false, reason: 'bad-target' };
    if (dist > SHOT_RANGE) return { ok: false, reason: 'range' };
    if (v.hidden && dist > HIDE_DETECT_RANGE) return { ok: false, reason: 'hidden' };
    if (v.immune > 0) return { ok: false, reason: 'immune' };
    if (v.shield > 0) { v.shield = 0; this._emit('shieldBlocked', { impostor: a.id, victim: v.id }); return { ok: false, reason: 'shield', shielded: true }; }
    v.hp = Math.max(0, v.hp - SHOT_DAMAGE);
    this._emit('hit', { impostor: a.id, victim: v.id, hp: v.hp });
    if (v.hp <= 0) {
      v.state = 'captured'; v.captureLeft = CAPTURE_SECONDS; v.hidden = false; v.rescueProgress = 0; v.rescuer = null;
      this._emit('captured', { impostor: a.id, victim: v.id });
      this._checkWin();
      return { ok: true, hp: 0, captured: true };
    }
    return { ok: true, hp: v.hp, captured: false };
  }

  // ---- Rescate ----
  // Llamar cada fotograma mientras el rescatador mantiene la interacción cerca. targetId=null cancela.
  setRescuing(rescuerId, targetId, dist = 0) {
    if (!targetId) { this._rescuing.delete(rescuerId); return; }
    this._rescuing.set(rescuerId, { targetId, dist });
  }

  _updateRescue(dt) {
    const progressNow = new Map();
    for (const [rid, r] of this._rescuing) {
      const a = this.get(rid), v = this.get(r.targetId);
      if (!a || !v || a.role !== 'survivor' || a.state !== 'free' || v.state !== 'captured' || r.dist > RESCUE_RANGE) continue;
      progressNow.set(v.id, (progressNow.get(v.id) || 0) + dt); // varios rescatadores suman
      v.rescuer = rid;
    }
    for (const p of this.players.values()) {
      if (p.state !== 'captured') continue;
      const add = progressNow.get(p.id) || 0;
      if (add > 0) p.rescueProgress += add; else p.rescueProgress = Math.max(0, p.rescueProgress - dt * 2); // se pierde si se suelta
      if (p.rescueProgress >= RESCUE_HOLD) {
        const by = p.rescuer;
        p.state = 'free'; p.hp = RESCUED_HP; p.captureLeft = 0; p.rescueProgress = 0; p.immune = RESCUE_IMMUNITY; p.rescuer = null;
        this._emit('rescued', { victim: p.id, by });
      }
    }
    this._rescuing.clear(); // el llamante debe volver a declararlo cada fotograma
  }

  // ---- Regreso a la jaula ----
  tryReturnHome(id) {
    const p = this.get(id);
    if (!p || this.phase !== 'playing' || p.role !== 'survivor' || p.state !== 'free') return false;
    if (!this.exitOpen) return false;
    p.state = 'home'; p.hidden = false;
    this._emit('home', { id });
    this._checkWin();
    return true;
  }

  update(dt) {
    if (this.phase !== 'playing') return;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    for (const p of this.players.values()) {
      if (p.captureCd > 0) p.captureCd = Math.max(0, p.captureCd - dt);
      if (p.shotCd > 0) p.shotCd = Math.max(0, p.shotCd - dt);
      if (p.drawLeft > 0) p.drawLeft = Math.max(0, p.drawLeft - dt);
      if (p.state !== 'free' && p.armed) p.armed = false;
      if (p.shield > 0) p.shield = Math.max(0, p.shield - dt);
      if (p.immune > 0) p.immune = Math.max(0, p.immune - dt);
    }
    this._updateRescue(dt);
    for (const p of this.players.values()) {
      if (p.state !== 'captured') continue;
      p.captureLeft -= dt;
      if (p.captureLeft <= 0) { p.state = 'spectator'; p.captureLeft = 0; this._emit('eliminated', { id: p.id }); }
    }
    this._checkWin();
    if (this.phase === 'playing' && this.timeLeft <= 0) this._end('impostors', 'time');
  }

  _checkWin() {
    if (this.phase !== 'playing') return;
    const c = this.counts();
    if (c.survivorsFree + c.survivorsCaptured + c.survivorsHome === 0) return this._end('impostors', 'all-eliminated');
    if (this.exitOpen && c.survivorsFree + c.survivorsCaptured === 0 && c.survivorsHome > 0) this._end('survivors', 'all-home');
  }

  _end(winner, reason) {
    if (this.phase === 'ended') return;
    this.phase = 'ended'; this.result = { winner, reason };
    this._emit('end', { winner, reason });
  }

  // Estado serializable (HUD y red)
  snapshot() {
    return {
      phase: this.phase, timeLeft: this.timeLeft, exitOpen: this.exitOpen, result: this.result,
      players: this.list().map((p) => ({ id: p.id, role: p.role, state: p.state, captureLeft: p.captureLeft, shield: p.shield, hidden: p.hidden })),
    };
  }
}
