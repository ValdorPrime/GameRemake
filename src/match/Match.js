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
} from './MatchConfig.js';

export class Match {
  constructor(roster, { seconds = MATCH_SECONDS } = {}) {
    this.players = new Map();
    for (const p of roster) {
      this.players.set(p.id, {
        id: p.id, name: p.name, kind: p.kind, typeIndex: p.typeIndex, role: p.role,
        state: 'free', captureLeft: 0, captureCd: 0, shield: 0, immune: 0, hidden: false, rescueProgress: 0, rescuer: null,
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
        p.state = 'free'; p.captureLeft = 0; p.rescueProgress = 0; p.immune = RESCUE_IMMUNITY; p.rescuer = null;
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
