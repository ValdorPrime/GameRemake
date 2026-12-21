// Pruebas de la física: node tests/physics.test.mjs
import assert from 'node:assert/strict';
import { Collider, Mover, PhysicsWorld, CharacterBody, stepBody, PHYS } from '../src/physics/Collision.js';

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ok  ', name); }
  catch (e) { console.error('  FALLA', name, '\n      ', e.message); process.exitCode = 1; }
}

function makeWorld() {
  const w = new PhysicsWorld();
  w.addStatic(new Collider(-50, -5, -50, 50, 0, 50, { name: 'suelo' }));
  return w;
}
const idle = { wishX: 0, wishZ: 0, run: false, jump: false, jumpHeld: false };
function run(w, b, inp, seconds, dt = 1 / 60) {
  for (let t = 0; t < seconds; t += dt) stepBody(w, b, inp, dt);
}

test('cae al suelo y se queda quieto', () => {
  const w = makeWorld(); const b = new CharacterBody(0, 3, 0);
  run(w, b, idle, 1.5);
  assert.ok(b.onGround); assert.ok(Math.abs(b.y) < 1e-3, 'y=' + b.y);
});

test('altura de salto entre 1.9 y 2.2', () => {
  const w = makeWorld(); const b = new CharacterBody(0, 0, 0);
  run(w, b, idle, 0.3);
  let max = 0;
  stepBody(w, b, { ...idle, jump: true, jumpHeld: true }, 1 / 60);
  for (let i = 0; i < 90; i++) { stepBody(w, b, { ...idle, jumpHeld: true }, 1 / 60); max = Math.max(max, b.y); }
  assert.ok(max > 1.9 && max < 2.2, 'max=' + max);
});

test('un toque corto da un salto menor que el completo', () => {
  const w = makeWorld(); const b = new CharacterBody(0, 0, 0);
  run(w, b, idle, 0.3);
  let max = 0;
  stepBody(w, b, { ...idle, jump: true, jumpHeld: true }, 1 / 60);
  for (let i = 0; i < 90; i++) { stepBody(w, b, idle, 1 / 60); max = Math.max(max, b.y); }
  assert.ok(max > 0.8 && max < 1.9, 'max=' + max);
});

test('una pared detiene al personaje', () => {
  const w = makeWorld(); w.addStatic(new Collider(5, 0, -10, 6, 8, 10));
  const b = new CharacterBody(0, 0, 0); run(w, b, idle, 0.3);
  run(w, b, { ...idle, wishX: 1, run: true }, 2);
  assert.ok(b.x < 5 - PHYS.radius + 1e-3, 'x=' + b.x);
});

test('sube solo un escalón de 0.3', () => {
  const w = makeWorld(); w.addStatic(new Collider(3, 0, -5, 8, 0.3, 5));
  const b = new CharacterBody(0, 0, 0); run(w, b, idle, 0.3);
  run(w, b, { ...idle, wishX: 1 }, 1.5);
  assert.ok(Math.abs(b.y - 0.3) < 1e-2 && b.x > 4, `x=${b.x} y=${b.y}`);
});

test('no sube caminando un bloque de 1.5, pero lo salta', () => {
  const w = makeWorld(); w.addStatic(new Collider(3, 0, -5, 40, 1.5, 5));
  const b = new CharacterBody(0, 0, 0); run(w, b, idle, 0.3);
  run(w, b, { ...idle, wishX: 1 }, 1.0);
  assert.ok(b.y < 0.1 && b.x < 3, `x=${b.x} y=${b.y}`);
  // salto corriendo
  b.teleport(0, 0, 0); run(w, b, idle, 0.2);
  for (let i = 0; i < 40; i++) stepBody(w, b, { ...idle, wishX: 1, run: true }, 1 / 60);
  stepBody(w, b, { ...idle, wishX: 1, run: true, jump: true, jumpHeld: true }, 1 / 60);
  for (let i = 0; i < 90; i++) stepBody(w, b, { ...idle, wishX: 1, run: true, jumpHeld: true }, 1 / 60);
  assert.ok(Math.abs(b.y - 1.5) < 0.05, `y=${b.y} x=${b.x}`);
});

test('no alcanza un bloque de 3.2', () => {
  const w = makeWorld(); w.addStatic(new Collider(3, 0, -5, 8, 3.2, 5));
  const b = new CharacterBody(0, 0, 0); run(w, b, idle, 0.3);
  for (let i = 0; i < 40; i++) stepBody(w, b, { ...idle, wishX: 1, run: true }, 1 / 60);
  stepBody(w, b, { ...idle, wishX: 1, run: true, jump: true, jumpHeld: true }, 1 / 60);
  for (let i = 0; i < 90; i++) stepBody(w, b, { ...idle, wishX: 1, run: true, jumpHeld: true }, 1 / 60);
  assert.ok(b.y < 0.1, 'y=' + b.y);
});

test('pasa bajo un techo de 1.0 y no bajo uno de 0.6', () => {
  const w = makeWorld();
  w.addStatic(new Collider(4, 1.0, -5, 10, 2, 5, { name: 'mesa' }));
  w.addStatic(new Collider(4, 0.6, 10, 10, 2, 20, { name: 'bajo' }));
  const a = new CharacterBody(0, 0, 0); run(w, a, idle, 0.3);
  run(w, a, { ...idle, wishX: 1 }, 2);
  assert.ok(a.x > 9, 'bajo mesa x=' + a.x);
  const c = new CharacterBody(0, 0, 15); run(w, c, idle, 0.3);
  run(w, c, { ...idle, wishX: 1 }, 2);
  assert.ok(c.x < 4, 'bajo techo bajo x=' + c.x);
});

test('la cabeza choca con el techo al saltar', () => {
  const w = makeWorld(); w.addStatic(new Collider(-5, 1.6, -5, 5, 3, 5));
  const b = new CharacterBody(0, 0, 0); run(w, b, idle, 0.3);
  stepBody(w, b, { ...idle, jump: true, jumpHeld: true }, 1 / 60);
  let max = 0;
  for (let i = 0; i < 60; i++) { stepBody(w, b, { ...idle, jumpHeld: true }, 1 / 60); max = Math.max(max, b.y + b.height); }
  assert.ok(max <= 1.6 + 1e-2, 'cabeza=' + max);
});

test('una plataforma móvil arrastra al jugador', () => {
  const w = makeWorld();
  const c = w.addStatic(new Collider(-2, 0, -2, 2, 1, 2)); // pedestal para tener un collider móvil aparte
  const plat = new Collider(10, 0, -2, 14, 1, 2);
  const m = w.addMover(new Mover(plat, { axis: [1, 0, 0], amp: 3, period: 8 }));
  const b = new CharacterBody(12, 1, 0);
  let t = 0;
  for (let i = 0; i < 30; i++) { w.updateMovers(t, [b]); stepBody(w, b, idle, 1 / 60); t += 1 / 60; }
  const x0 = b.x;
  for (let i = 0; i < 120; i++) { w.updateMovers(t, [b]); stepBody(w, b, idle, 1 / 60); t += 1 / 60; }
  assert.ok(b.onGround && Math.abs(b.y - 1) < 0.05, 'y=' + b.y);
  assert.ok(Math.abs(b.x - x0) > 0.3, 'no se movió con la plataforma: ' + (b.x - x0));
  assert.ok(b.x >= plat.minX && b.x <= plat.maxX, 'se cayó de la plataforma');
  void c; void m;
});

test('una plataforma que sube lleva al jugador', () => {
  const w = makeWorld();
  const plat = new Collider(0, 0, 0, 4, 1, 4);
  w.addMover(new Mover(plat, { axis: [0, 1, 0], amp: 3, period: 8 }));
  const b = new CharacterBody(2, 1, 2);
  let t = 0, maxY = 0;
  for (let i = 0; i < 300; i++) { w.updateMovers(t, [b]); stepBody(w, b, idle, 1 / 60); t += 1 / 60; maxY = Math.max(maxY, b.y); }
  assert.ok(maxY > 2.5, 'maxY=' + maxY);
});

test('raycast detecta cajas y respeta noCamera', () => {
  const w = makeWorld();
  w.addStatic(new Collider(5, 0, -1, 6, 4, 1, { name: 'muro' }));
  w.addStatic(new Collider(2, 0, -1, 3, 4, 1, { name: 'barrotes', noCamera: true }));
  const t = w.raycast(0, 1, 0, 1, 0, 0, 20, true);
  assert.ok(Math.abs(t - 5) < 1e-6, 't=' + t);
  const t2 = w.raycast(0, 1, 0, 1, 0, 0, 20, false);
  assert.ok(Math.abs(t2 - 2) < 1e-6, 't2=' + t2);
  assert.equal(w.raycast(0, 1, 0, -1, 0, 0, 20, true), 20);
});

test('un cuerpo generado dentro de un objeto es expulsado', () => {
  const w = makeWorld(); w.addStatic(new Collider(-1, 0, -1, 1, 2, 1));
  const b = new CharacterBody(0.6, 0.2, 0);
  run(w, b, idle, 0.5);
  assert.ok(!w.overlapBody(b, b.x, b.y, b.z));
});

test('en reposo siempre está en el suelo, con fotogramas de duración irregular', () => {
  const w = makeWorld(); w.addStatic(new Collider(0, 0, 0, 4, 1.2, 4));
  const b = new CharacterBody(2, 1.2, 2);
  let off = 0;
  for (let i = 0; i < 600; i++) {
    stepBody(w, b, idle, 0.004 + ((i * 7919) % 100) / 100 * 0.03);
    if (!b.onGround) off++;
  }
  assert.equal(off, 0, 'onGround parpadeó ' + off + ' veces');
});

console.log(`\n${passed} pruebas correctas`);
