// Explorador de alcanzabilidad: simula la física real (caminar, correr, saltar) desde la jaula
// y comprueba que las zonas clave del dormitorio se pueden alcanzar. node tests/reach.test.mjs
import { createWorld } from '../src/world/World.js';
import { CharacterBody, stepBody } from '../src/physics/Collision.js';

const world = createWorld();
const P = world.physics;
// Las plataformas móviles se congelan en su punto neutro: la ruta debe existir sin ellas.
for (const m of world.movers) m.update(0);

const DT = 1 / 60;
const key = (x, y, z) => `${Math.round(x * 3)}|${Math.round(y * 6)}|${Math.round(z * 3)}`;
const dirs = [];
for (let i = 0; i < 8; i++) dirs.push([Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)]);

const actions = [
  { name: 'andar', run: false, jumpAt: -1, T: 0.7 },
  { name: 'andar+salto', run: false, jumpAt: 0, T: 1.1 },
  { name: 'correr+salto', run: true, jumpAt: 0, T: 1.1 },
  { name: 'correr+impulso+salto', run: true, jumpAt: 0.3, T: 1.3 },
  { name: 'correr', run: true, jumpAt: -1, T: 0.7 },
];

function settle(b) {
  const idle = { wishX: 0, wishZ: 0, run: false, jump: false, jumpHeld: false };
  for (let i = 0; i < 90 && !b.onGround; i++) stepBody(P, b, idle, DT);
  return b.onGround;
}

function simulate(from, d, a) {
  const b = new CharacterBody(from.x, from.y, from.z);
  b.onGround = true; b.coyote = 0.1;
  let t = 0; let jumped = false;
  while (t < a.T) {
    const jump = a.jumpAt >= 0 && !jumped && t >= a.jumpAt;
    if (jump) jumped = true;
    stepBody(P, b, { wishX: d[0], wishZ: d[1], run: a.run, jump, jumpHeld: a.jumpAt >= 0 && t < a.jumpAt + 0.7 }, DT);
    t += DT;
  }
  return settle(b) ? { x: b.x, y: b.y, z: b.z } : null;
}

const start = world.spawns[0];
const s = new CharacterBody(start[0], start[1], start[2]);
settle(s);
const seen = new Map();
const queue = [{ x: s.x, y: s.y, z: s.z }];
seen.set(key(s.x, s.y, s.z), queue[0]);
let steps = 0;
while (queue.length && steps < 250000) {
  const n = queue.shift(); steps++;
  for (const d of dirs) {
    for (const a of actions) {
      const r = simulate(n, d, a);
      if (!r) continue;
      const k = key(r.x, r.y, r.z);
      if (!seen.has(k)) { seen.set(k, r); queue.push(r); }
    }
  }
}
console.log(`Posiciones alcanzables: ${seen.size} (nodos explorados ${steps})`);

const near = (tx, ty, tz, rx = 1.6, rz = 1.6, ry = 0.6) => {
  for (const p of seen.values()) if (Math.abs(p.x - tx) < rx && Math.abs(p.z - tz) < rz && Math.abs(p.y - ty) < ry) return true;
  return false;
};

const targets = [
  ['Colchón de la cama', -16, 6.9, -9], ['Almohada', -20, 8.2, -23], ['Torre de libros', -9.6, 10, -22.8],
  ['Alféizar (secreto)', 0, 11, -23.5], ['Escritorio', 15, 12, -12], ['Caja de arriba del edificio', -2.2, 7.2, 10.5],
  ['Túnel (suelo)', -5, 0, 18], ['Techo del túnel', -5, 4, 18], ['Balda 1 estantería', 21, 6, 2], ['Balda 2 estantería', 18.6, 12, 0],
  ['Balda 3 estantería', 18.6, 18, -2], ['Cima de la estantería (secreto)', 18.6, 24, 2], ['Bajo la cama', -15, 0, -12],
  ['Interior del armario', -20, 0, 13], ['Balda baja del armario', -20, 6.1, 17], ['Balda media del armario', -20, 12.6, 10], ['Bajo el escritorio', 18, 0, -17],
  ['Exterior de la jaula', 4, 0, 13], ['Dentro de la jaula', 15, 1.2, 14], ['Puerta (zona sur)', 0, 0, 22],
];
const ms = world.missionSpots;
ms.seeds.forEach((p, i) => targets.push([`Misión: semilla ${i + 1}`, p[0], p[1], p[2]]));
targets.push(['Misión: chapa (origen)', ...ms.cap.from], ['Misión: comedero', ...ms.cap.deliver], ['Misión: palanca', ...ms.lever]);
ms.tapas.forEach((p, i) => targets.push([`Objeto: tapa ${i + 1}`, p[0], p[1], p[2]]));
for (const [n, x, y, z] of [['Salón: asiento del sofá', -21, 3.4, 48], ['Salón: brazo del sofá', -20, 5.4, 39], ['Salón: mesa baja', 0, 3.4, 43], ['Salón: sillón', 19, 3.2, 46], ['Salón: saco puf', 8.7, 2.0, 53.7], ['Salón: cima del rascador', 0, 13.2, 58], ['Salón: cómoda', 13.6, 9.6, 62], ['Salón: sobre el tren', -12, 2.6, 34.4], ['Salón: bajo el sofá', -21, 0, 48], ['Salón: bajo la mesa', 0, 0, 43], ['Salón: sobre el mueble de la tele', 0, 4.6, 66.5]]) targets.push([n, x, y, z]);
let bad = 0;
for (const [n, x, y, z] of targets) {
  const ok = n === 'Misión: comedero' ? near(x, y, z, ms.cap.deliverRadius, ms.cap.deliverRadius) : near(x, y, z);
  console.log(`  ${ok ? 'ok   ' : 'NO ALCANZABLE'} ${n}`);
  if (!ok) bad++;
}
if (bad) { console.error(`\n${bad} zonas inaccesibles`); process.exitCode = 1; } else console.log('\nTodas las zonas clave son alcanzables');

// Madriguera del excavador: sólo se cruza la rendija con el cuerpo encogido (radio .22 / alto .55)
function crossSlit(squeezed) {
  const b = new CharacterBody(0, 0, -14.3);
  settle(b);
  if (squeezed) b.resize(P, 0.22, 0.55);
  for (let i = 0; i < 400; i++) stepBody(P, b, { wishX: 0, wishZ: -1, run: false, jump: false, jumpHeld: false }, DT);
  return b.z;
}
const zN = crossSlit(false), zS = crossSlit(true);
console.log(`Madriguera: normal z=${zN.toFixed(1)} (debe quedar fuera, > -15.6), encogido z=${zS.toFixed(1)} (debe pasar, < -17)`);
if (zN < -15.4 || zS > -17) { console.error('La madriguera no funciona como se espera'); process.exitCode = 1; }
