// Habilidades especiales de cada cuy. Sistema independiente: sólo toca el cuerpo físico y ganchos de efectos (fx).
// Todas tienen duración, tiempo de recuperación y limitaciones; ninguna garantiza la victoria.
export const ABILITIES = {
  veloz: { name: 'Impulso', icon: '⚡', cooldown: 25, duration: 3, color: 0xffd24a, hint: 'Corres un 70 % más rápido durante 3 s. No cambia el salto.' },
  excavador: { name: 'Excavar', icon: '⛏', cooldown: 30, duration: 4, color: 0xc9a06a, hint: 'Te encoges 4 s para colarte por rendijas. Si no cabes al terminar, sigues encogido.' },
  escurridizo: { name: 'Ocultarse', icon: '🫥', cooldown: 20, duration: 8, color: 0x9fb4ff, hint: 'Sólo dentro de un escondite. Quedas inmóvil e invisible hasta 8 s; sólo te ven desde muy cerca.' },
  saltador: { name: 'Supersalto', icon: '🦘', cooldown: 18, duration: 4, color: 0x6ee7a0, hint: 'Tu siguiente salto (en 4 s) llega el doble de alto.' },
  astuto: { name: 'Señuelo', icon: '🎭', cooldown: 25, duration: 5, color: 0xff8fb5, hint: 'Un doble tuyo corre 5 s hacia delante para confundir al perseguidor.' },
};

export const SQUEEZE = { radius: 0.22, height: 0.55 };
export const SUPER_JUMP = 1.42;
export const SPEED_BOOST = 1.7;

export class Ability {
  constructor(typeId) {
    this.typeId = typeId;
    this.def = ABILITIES[typeId];
    if (!this.def) throw new Error('Habilidad desconocida: ' + typeId);
    this.cd = 0; this.active = 0;
    this.pendingRestore = false;
  }

  get cooldownFrac() { return this.def.cooldown ? this.cd / this.def.cooldown : 0; }
  get isActive() { return this.active > 0 || this.pendingRestore; }

  // ctx: { body, physics, zone, fx }
  canUse(ctx) {
    if (this.active > 0) return { ok: false, reason: 'active' };
    if (this.cd > 0) return { ok: false, reason: 'cooldown' };
    if (ctx.body.locked) return { ok: false, reason: 'locked' };
    if (this.typeId === 'escurridizo' && !/Escondite/i.test(ctx.zone || '')) return { ok: false, reason: 'no-hide-zone' };
    if (this.typeId === 'saltador' && !ctx.body.onGround) return { ok: false, reason: 'air' };
    return { ok: true };
  }

  activate(ctx) {
    const c = this.canUse(ctx);
    if (!c.ok) return c;
    const b = ctx.body;
    this.cd = this.def.cooldown; this.active = this.def.duration; this.moved = 0;
    switch (this.typeId) {
      case 'veloz': b.speedMul = SPEED_BOOST; break;
      case 'excavador': b.resize(null, SQUEEZE.radius, SQUEEZE.height); break;
      case 'escurridizo': b.locked = true; b.vx = b.vz = 0; ctx.fx?.hide(true); break;
      case 'saltador': b.jumpMul = SUPER_JUMP; break;
      case 'astuto': ctx.fx?.decoy(this.def.duration); break;
      default: break;
    }
    ctx.fx?.burst(this.def.color);
    return { ok: true };
  }

  _end(ctx) {
    const b = ctx.body;
    this.active = 0;
    switch (this.typeId) {
      case 'veloz': b.speedMul = 1; break;
      case 'excavador': this.pendingRestore = true; break;
      case 'escurridizo': b.locked = false; ctx.fx?.hide(false); break;
      case 'saltador': b.jumpMul = 1; break;
      default: break;
    }
  }

  // Cancela inmediatamente (captura, o el jugador se mueve estando oculto)
  cancel(ctx) { if (this.active > 0) this._end(ctx); }

  // wantsMove: el jugador intenta moverse (cancela el ocultarse)
  update(dt, ctx, wantsMove = false) {
    if (this.cd > 0) this.cd = Math.max(0, this.cd - dt);
    const b = ctx.body;
    if (this.active > 0) {
      this.active -= dt;
      if (this.typeId === 'escurridizo') { this.moved = wantsMove ? this.moved + dt : 0; if (this.moved > 0.15) this.active = 0; }
      if (this.typeId === 'saltador' && b.justJumped) { this._end(ctx); }
      else if (this.active <= 0) this._end(ctx);
    }
    if (this.pendingRestore) { // el excavador recupera su tamaño sólo cuando cabe
      if (b.resize(ctx.physics, b.baseRadius, b.baseHeight)) this.pendingRestore = false;
    }
  }

  // Reinicia por completo (nueva partida o rescate)
  reset(ctx) { this.cancel(ctx); if (this.pendingRestore) { this.pendingRestore = false; ctx.body.resize(null, ctx.body.baseRadius, ctx.body.baseHeight); } this.cd = 0; this.active = 0; }
}
