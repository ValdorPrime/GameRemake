import assert from 'node:assert/strict';
import { Missions, LEVER_SECONDS } from '../src/systems/Missions.js';
import { createWorld } from '../src/world/World.js';
let n = 0; const t = (name, f) => { f(); n++; console.log('ok', name); };
const spots = createWorld().missionSpots;

t('semillas: sólo cerca, una vez', () => {
  const m = new Missions(spots);
  assert.equal(m.collectSeeds([0, 0, 0]), -1);
  assert.equal(m.collectSeeds(spots.seeds[2]), 2);
  assert.equal(m.collectSeeds(spots.seeds[2]), -1);
  assert.equal(m.seedsCollected(), 1);
  spots.seeds.forEach(s => m.collectSeeds(s));
  assert.equal(m.list()[0].done, true);
});
t('chapa: recoger, soltar fuera no cuenta, soltar en el comedero sí', () => {
  const m = new Missions(spots);
  assert.equal(m.pickCap(1, [0, 0, 0]), false);
  assert.equal(m.pickCap(1, spots.cap.from), true);
  assert.equal(m.pickCap(2, spots.cap.from), false); // ya la lleva otro
  m.dropCap(1, [5, 1, 5]);
  assert.equal(m.cap.delivered, false);
  assert.equal(m.pickCap(2, [5, 1, 5]), true);
  m.dropCap(2, spots.cap.deliver);
  assert.equal(m.cap.delivered, true);
  assert.equal(m.pickCap(3, spots.cap.deliver), false);
});
t('palanca: hay que mantener y se afloja al soltar', () => {
  const m = new Missions(spots);
  m.holdLever(spots.lever, true, 2);
  assert.ok(m.leverHeld > 1.9 && !m.leverDone);
  m.holdLever(spots.lever, false, 1);
  assert.ok(m.leverHeld < 0.1);
  m.holdLever(spots.lever, true, LEVER_SECONDS + 0.1);
  assert.equal(m.leverDone, true);
});
t('palanca: lejos no avanza', () => {
  const m = new Missions(spots);
  m.holdLever([0, 0, 0], true, 10);
  assert.equal(m.leverDone, false);
});
t('todas hechas → allDone y eventos', () => {
  const m = new Missions(spots);
  spots.seeds.forEach(s => m.collectSeeds(s));
  m.pickCap(1, spots.cap.from); m.dropCap(1, spots.cap.deliver);
  m.holdLever(spots.lever, true, 5);
  assert.equal(m.allDone(), true);
  assert.equal(m.drainEvents().filter(e => e.type === 'done').length, 3);
});
console.log(n + ' passed');
