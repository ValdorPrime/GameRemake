// Los objetos móviles no cruzan muebles ni paredes en todo su recorrido. Ejecutar: node tests/movers.test.mjs
import assert from 'node:assert/strict';
import { createWorld } from '../src/world/World.js';

const world = createWorld().physics;
assert.ok(world.movers.length >= 3, 'hay objetos móviles');
for (const m of world.movers) {
  const hits = new Set();
  for (let t = 0; t <= m.period * 2; t += 0.05) {
    world.updateMovers(t, []);
    const c = m.collider;
    assert.ok(c.minX > -25 && c.maxX < 25 && c.minZ > -25, `${m.name} sale de la habitación`);
    for (const s of world.statics) {
      if (Math.min(c.maxX, s.maxX) - Math.max(c.minX, s.minX) > 0.1 && Math.min(c.maxY, s.maxY) - Math.max(c.minY, s.minY) > 0.1
        && Math.min(c.maxZ, s.maxZ) - Math.max(c.minZ, s.minZ) > 0.1) hits.add(s.name || 'sin nombre');
    }
  }
  assert.deepEqual([...hits], [], `${m.name} se cruza con: ${[...hits]}`);
  console.log(`${m.name}: recorrido libre`);
}
