// Pruebas de habilidades: node tests/abilities.test.mjs
import assert from 'node:assert/strict';
import { Collider, PhysicsWorld, CharacterBody, stepBody, PHYS } from '../src/physics/Collision.js';
import { Ability, ABILITIES, SQUEEZE } from '../src/systems/Abilities.js';

let passed = 0;
function test(name, fn) { try { fn(); passed++; console.log('  ok  ', name); } catch (e) { console.error('  FALLA', name, '\n      ', e.message); process.exitCode = 1; } }
const idle = { wishX: 0, wishZ: 0, run: false, jump: false, jumpHeld: false };
function world() { const w = new PhysicsWorld(); w.addStatic(new Collider(-60, -5, -60, 60, 0, 60)); return w; }
function ctxFor(w, b, zone = 'Dormitorio') {
  const calls = { hide: [], decoy: [], burst: [] };
  return { ctx: { body: b, physics: w, zone, fx: { hide: (v) => calls.hide.push(v), decoy: (d) => calls.decoy.push(d), burst: (c) => calls.burst.push(c) } }, calls };
}
function tick(a, w, b, ctx, seconds, inp = idle, move = false) {
  for (let t = 0; t < seconds; t += 1 / 60) { a.update(1 / 60, ctx, move); stepBody(w, b, inp, 1 / 60); }
}
function settle(w, b) { for (let i = 0; i < 60; i++) stepBody(w, b, idle, 1 / 60); }
function jumpHeight(w, b) {
  settle(w, b); const y0 = b.y; let max = y0;
  stepBody(w, b, { ...idle, jump: true, jumpHeld: true }, 1 / 60);
  for (let i = 0; i < 150; i++) { stepBody(w, b, { ...idle, jumpHeld: true }, 1 / 60); max = Math.max(max, b.y); }
  return max - y0;
}
function runDistance(w, b, seconds = 1) {
  settle(w, b); const x0 = b.x;
  for (let t = 0; t < seconds; t += 1 / 60) stepBody(w, b, { ...idle, wishX: 1, run: true }, 1 / 60);
  return b.x - x0;
}

test('cada cuy tiene una habilidad con duración y recuperación', () => {
  for (const id of ['veloz', 'excavador', 'escurridizo', 'saltador', 'astuto']) {
    const d = ABILITIES[id]; assert.ok(d.name && d.cooldown > d.duration && d.duration > 0 && d.hint, id);
  }
});

test('veloz: +70 % de velocidad durante 3 s y luego vuelve a la normalidad; recuperación 25 s', () => {
  const w = world(), b = new CharacterBody(0, 0, 0), a = new Ability('veloz'), { ctx } = ctxFor(w, b);
  const normal = runDistance(w, new CharacterBody(0, 0, 0));
  assert.ok(a.activate(ctx).ok);
  const boosted = runDistance(w, b);
  assert.ok(boosted / normal > 1.5 && boosted / normal < 1.9, 'ratio=' + boosted / normal);
  tick(a, w, b, ctx, 3.2); assert.equal(b.speedMul, 1);
  assert.equal(a.activate(ctx).reason, 'cooldown');
  tick(a, w, b, ctx, 22); assert.ok(a.activate(ctx).ok);
});

test('veloz no cambia la altura de salto', () => {
  const w = world(), b = new CharacterBody(0, 0, 0), a = new Ability('veloz'), { ctx } = ctxFor(w, b);
  const h0 = jumpHeight(w, new CharacterBody(0, 0, 0)); a.activate(ctx);
  assert.ok(Math.abs(jumpHeight(w, b) - h0) < 0.05);
});

test('saltador: sólo el siguiente salto es ~2x más alto; luego normal', () => {
  const w = world(), b = new CharacterBody(0, 0, 0), a = new Ability('saltador'), { ctx } = ctxFor(w, b);
  const normal = jumpHeight(w, new CharacterBody(0, 0, 0)); settle(w, b);
  assert.ok(a.activate(ctx).ok);
  stepBody(w, b, { ...idle, jump: true, jumpHeld: true }, 1 / 60); a.update(1 / 60, ctx);
  let max = 0; for (let i = 0; i < 200; i++) { stepBody(w, b, { ...idle, jumpHeld: true }, 1 / 60); a.update(1 / 60, ctx); max = Math.max(max, b.y); }
  assert.ok(max / normal > 1.8 && max / normal < 2.2, 'ratio=' + max / normal);
  assert.equal(b.jumpMul, 1);
  assert.ok(Math.abs(jumpHeight(w, b) - normal) < 0.1);
});

test('saltador: el aviso caduca a los 4 s si no salta', () => {
  const w = world(), b = new CharacterBody(0, 0, 0), a = new Ability('saltador'), { ctx } = ctxFor(w, b);
  settle(w, b); a.activate(ctx); tick(a, w, b, ctx, 4.3); assert.equal(b.jumpMul, 1);
});

test('excavador: se encoge, pasa por una rendija y recupera su tamaño al cabrer', () => {
  const w = world();
  w.addStatic(new Collider(5, 0, -10, 6, 3, -0.35)); w.addStatic(new Collider(5, 0, 0.35, 6, 3, 10)); // rendija de 0.7
  const normal = new CharacterBody(0, 0, 0); settle(w, normal);
  for (let t = 0; t < 2; t += 1 / 60) stepBody(w, normal, { ...idle, wishX: 1 }, 1 / 60);
  assert.ok(normal.x < 5, 'el cuy normal no debería pasar: x=' + normal.x);
  const b = new CharacterBody(0, 0, 0), a = new Ability('excavador'), { ctx } = ctxFor(w, b);
  settle(w, b); assert.ok(a.activate(ctx).ok); assert.equal(b.radius, SQUEEZE.radius);
  for (let t = 0; t < 2; t += 1 / 60) { a.update(1 / 60, ctx); stepBody(w, b, { ...idle, wishX: 1 }, 1 / 60); }
  assert.ok(b.x > 6, 'debería pasar la rendija: x=' + b.x);
});

test('excavador: si al terminar no cabe, sigue encogido hasta tener espacio', () => {
  const w = world(); w.addStatic(new Collider(5, 0, -10, 6, 3, -0.35)); w.addStatic(new Collider(5, 0, 0.35, 6, 3, 10));
  const b = new CharacterBody(5.5, 0, 0), a = new Ability('excavador'), { ctx } = ctxFor(w, b);
  b.resize(null, SQUEEZE.radius, SQUEEZE.height); a.cd = 0; a.active = 0.05; a.typeId === 'excavador';
  a.update(0.1, ctx); // termina dentro de la rendija
  assert.ok(a.pendingRestore); assert.equal(b.radius, SQUEEZE.radius);
  b.teleport(10, 0, 0); a.update(0.1, ctx);
  assert.equal(a.pendingRestore, false); assert.equal(b.radius, PHYS.radius);
});

test('escurridizo: sólo funciona en escondites, inmoviliza y se cancela al moverse', () => {
  const w = world(), b = new CharacterBody(0, 0, 0), a = new Ability('escurridizo');
  let { ctx, calls } = ctxFor(w, b, 'Zona de la cama'); settle(w, b);
  assert.equal(a.activate(ctx).reason, 'no-hide-zone');
  ({ ctx, calls } = ctxFor(w, b, 'Escondite: bajo la cama'));
  assert.ok(a.activate(ctx).ok); assert.equal(b.locked, true); assert.deepEqual(calls.hide, [true]);
  const x0 = b.x; tick(a, w, b, ctx, 1, { ...idle, wishX: 1 }); assert.equal(b.x, x0, 'oculto no se mueve');
  tick(a, w, b, ctx, 0.3, idle, true); // intenta moverse
  assert.equal(b.locked, false); assert.deepEqual(calls.hide, [true, false]);
});

test('escurridizo: termina solo a los 8 s', () => {
  const w = world(), b = new CharacterBody(0, 0, 0), a = new Ability('escurridizo'), { ctx } = ctxFor(w, b, 'Escondite: armario');
  settle(w, b); a.activate(ctx); tick(a, w, b, ctx, 8.3); assert.equal(b.locked, false);
});

test('astuto: crea un señuelo de 5 s', () => {
  const w = world(), b = new CharacterBody(0, 0, 0), a = new Ability('astuto'), { ctx, calls } = ctxFor(w, b);
  assert.ok(a.activate(ctx).ok); assert.deepEqual(calls.decoy, [5]); assert.equal(a.activate(ctx).reason, 'active');
});

test('no se puede usar la habilidad estando bloqueado (capturado)', () => {
  const w = world(), b = new CharacterBody(0, 0, 0), a = new Ability('veloz'), { ctx } = ctxFor(w, b);
  b.locked = true; assert.equal(a.activate(ctx).reason, 'locked');
});

test('cancelar (captura) devuelve los modificadores a la normalidad', () => {
  const w = world(), b = new CharacterBody(0, 0, 0), a = new Ability('veloz'), { ctx } = ctxFor(w, b);
  a.activate(ctx); a.cancel(ctx); assert.equal(b.speedMul, 1);
});

console.log(`\n${passed} pruebas correctas`);
