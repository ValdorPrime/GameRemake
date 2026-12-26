// Cuerpo del jugador: rampas, hocico y grupa. Ejecutar: node tests/body.test.mjs
import assert from 'node:assert/strict';
import { createWorld } from '../src/world/World.js';
import { CharacterBody, stepBody } from '../src/physics/Collision.js';
import { fitBody, slopePose } from '../src/physics/BodyFit.js';

const world = createWorld().physics;
const walk = (x, y, z, wishX, wishZ, frames = 150, fit = true) => {
  const b = new CharacterBody(x, y, z);
  for (let i = 0; i < 30; i++) stepBody(world, b, { wishX: 0, wishZ: 0 }, 1 / 60);
  for (let i = 0; i < frames; i++) { stepBody(world, b, { wishX, wishZ }, 1 / 60); if (fit) fitBody(world, b, wishX, wishZ); }
  return b;
};

// La rampa de la cama se sube igual con y sin la protección del hocico
const free = walk(6, 0.1, -9.5, -1, 0, 150, false), up = walk(6, 0.1, -9.5, -1, 0);
assert.ok(up.y > 6 && Math.abs(up.x - free.x) < 0.3, `rampa: con protección ${up.x.toFixed(1)},${up.y.toFixed(1)}`);

// Inclinación: sube, baja y plano
const onRamp = walk(0, 8, -9.5, 0, 0, 90);
assert.ok(slopePose(world, onRamp, -1, 0).pitch > 0.25, 'morro arriba al subir');
assert.ok(slopePose(world, onRamp, 1, 0).pitch < -0.25, 'morro abajo al bajar');
assert.equal(slopePose(world, walk(2, 0, 2, 0, 0, 30), 1, 0).pitch, 0, 'en plano');

// El hocico no atraviesa paredes ni el túnel; la entrada del túnel sigue libre
assert.ok(walk(-23, 0.05, 30, -1, 0).x - -25 > 1.1, 'pared de la habitación');
assert.ok(-6.2 - walk(-7.6, 0.05, -1, 1, 0).x > 1.1, 'pared del túnel');
assert.ok(walk(-4.2, 0.05, 3, 0, -1, 120).z < -3, 'el túnel se atraviesa');

console.log('cuerpo: rampas, hocico y túnel OK');
