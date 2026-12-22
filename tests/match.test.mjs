// Pruebas de las reglas de partida: node tests/match.test.mjs
import assert from 'node:assert/strict';
import { MATCH_SIZE, impostorCount, fillRoster, assignRoles, CAPTURE_SECONDS, CAPTURE_COOLDOWN, RESCUE_HOLD } from '../src/match/MatchConfig.js';
import { Match } from '../src/match/Match.js';

let passed = 0;
function test(name, fn) { try { fn(); passed++; console.log('  ok  ', name); } catch (e) { console.error('  FALLA', name, '\n      ', e.message); process.exitCode = 1; } }
const seeded = (seed) => { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };

function newMatch(humans = 1, seed = 7, force = null) {
  const hs = Array.from({ length: humans }, (_, i) => ({ id: 'h' + i, name: 'Humano' + i, typeIndex: i % 5 }));
  const roster = assignRoles(fillRoster(hs, MATCH_SIZE, seeded(seed)), seeded(seed + 1), force);
  const m = new Match(roster); m.start();
  return m;
}
const by = (m, role) => m.list().filter((p) => p.role === role);

test('un tercio de impostores redondeando hacia abajo', () => {
  assert.equal(impostorCount(15), 5); assert.equal(impostorCount(5), 1); assert.equal(impostorCount(14), 4); assert.equal(impostorCount(2), 0);
});
test('1 humano + 14 bots = 15 participantes, 5 impostores y 10 supervivientes', () => {
  const m = newMatch(1);
  assert.equal(m.list().length, 15); assert.equal(by(m, 'impostor').length, 5); assert.equal(by(m, 'survivor').length, 10);
  assert.equal(m.list().filter((p) => p.kind === 'human').length, 1);
});
test('entran 4 humanos: se completan 11 bots hasta 15', () => {
  const m = newMatch(4);
  assert.equal(m.list().filter((p) => p.kind === 'human').length, 4);
  assert.equal(m.list().filter((p) => p.kind === 'bot').length, 11);
  assert.equal(m.list().length, 15);
});
test('15 humanos: sin bots; más de 15 se recortan', () => {
  assert.equal(newMatch(15).list().filter((p) => p.kind === 'bot').length, 0);
  assert.equal(newMatch(20).list().length, 15);
});
test('ids únicos y nombres no vacíos', () => {
  const m = newMatch(3); const ids = new Set(m.list().map((p) => p.id));
  assert.equal(ids.size, 15); assert.ok(m.list().every((p) => p.name));
});
test('el rol forzado del humano se respeta', () => {
  assert.equal(newMatch(1, 3, { id: 'h0', role: 'impostor' }).get('h0').role, 'impostor');
  assert.equal(newMatch(1, 3, { id: 'h0', role: 'survivor' }).get('h0').role, 'survivor');
  for (const sd of [1, 2, 3, 4, 5]) assert.equal(by(newMatch(1, sd, { id: 'h0', role: 'impostor' }), 'impostor').length, 5);
});

test('captura: rango, cooldown y objetivos válidos', () => {
  const m = newMatch(); const [i1, i2] = by(m, 'impostor'), [s1, s2, s3] = by(m, 'survivor');
  assert.equal(m.tryCapture(i1.id, s1.id, 9).reason, 'range');
  assert.equal(m.tryCapture(s1.id, s2.id, 1).reason, 'not-impostor');
  assert.equal(m.tryCapture(i1.id, i2.id, 1).reason, 'bad-target');
  assert.ok(m.tryCapture(i1.id, s1.id, 1).ok);
  assert.equal(s1.state, 'captured'); assert.equal(s1.captureLeft, CAPTURE_SECONDS);
  assert.equal(m.tryCapture(i1.id, s2.id, 1).reason, 'cooldown');
  m.update(CAPTURE_COOLDOWN + 0.1);
  assert.ok(m.tryCapture(i1.id, s2.id, 1).ok);
  assert.equal(m.tryCapture(i2.id, s1.id, 1).reason, 'bad-target'); // ya capturado
  void s3;
});
test('la tapa (escudo) absorbe una captura', () => {
  const m = newMatch(); const i = by(m, 'impostor')[0], s = by(m, 'survivor')[0];
  m.giveShield(s.id, 5);
  const r = m.tryCapture(i.id, s.id, 1);
  assert.equal(r.ok, false); assert.equal(r.shielded, true); assert.equal(s.state, 'free'); assert.equal(s.shield, 0);
  assert.ok(i.captureCd > 0);
});
test('un escondido sólo se captura desde muy cerca', () => {
  const m = newMatch(); const i = by(m, 'impostor')[0], s = by(m, 'survivor')[0];
  m.setHidden(s.id, true);
  assert.equal(m.tryCapture(i.id, s.id, 2).reason, 'hidden');
  assert.ok(m.tryCapture(i.id, s.id, 1).ok);
});
test('capturado: tras 60 s pasa a espectador', () => {
  const m = newMatch(); const i = by(m, 'impostor')[0], s = by(m, 'survivor')[0];
  m.tryCapture(i.id, s.id, 1);
  m.update(CAPTURE_SECONDS - 1); assert.equal(s.state, 'captured');
  m.update(1.1); assert.equal(s.state, 'spectator');
  assert.ok(m.drainEvents().some((e) => e.type === 'eliminated' && e.id === s.id));
});
test('rescate: hay que mantener 3 s cerca; soltar pierde progreso', () => {
  const m = newMatch(); const i = by(m, 'impostor')[0], [s, r] = by(m, 'survivor');
  m.tryCapture(i.id, s.id, 1);
  for (let k = 0; k < 120; k++) { m.setRescuing(r.id, s.id, 1); m.update(1 / 60); } // 2 s
  assert.equal(s.state, 'captured');
  for (let k = 0; k < 60; k++) m.update(1 / 60); // suelta 1 s → pierde 2 s de progreso
  assert.ok(s.rescueProgress < 0.5, 'progreso=' + s.rescueProgress);
  for (let k = 0; k < RESCUE_HOLD * 60 + 5; k++) { m.setRescuing(r.id, s.id, 1); m.update(1 / 60); }
  assert.equal(s.state, 'free'); assert.ok(s.immune > 0);
});
test('rescate: lejos o por un impostor no funciona', () => {
  const m = newMatch(); const [i, i2] = by(m, 'impostor'), [s, r] = by(m, 'survivor');
  m.tryCapture(i.id, s.id, 1);
  for (let k = 0; k < 400; k++) { m.setRescuing(r.id, s.id, 9); m.setRescuing(i2.id, s.id, 1); m.update(1 / 60); }
  assert.equal(s.state, 'captured');
});
test('dos rescatadores suman y liberan más rápido', () => {
  const m = newMatch(); const i = by(m, 'impostor')[0], [s, r1, r2] = by(m, 'survivor');
  m.tryCapture(i.id, s.id, 1);
  for (let k = 0; k < 95; k++) { m.setRescuing(r1.id, s.id, 1); m.setRescuing(r2.id, s.id, 1); m.update(1 / 60); } // ~1.6 s ×2 = 3.2
  assert.equal(s.state, 'free');
});
test('un rescatado tiene inmunidad temporal', () => {
  const m = newMatch(); const i = by(m, 'impostor')[0], [s, r] = by(m, 'survivor');
  m.tryCapture(i.id, s.id, 1);
  for (let k = 0; k < 200; k++) { m.setRescuing(r.id, s.id, 1); m.update(1 / 60); }
  m.update(CAPTURE_COOLDOWN);
  m.get(s.id).immune = 2;
  assert.equal(m.tryCapture(i.id, s.id, 1).reason, 'immune');
});

test('no se puede volver a la jaula hasta que la salida está abierta', () => {
  const m = newMatch(); const s = by(m, 'survivor')[0];
  assert.equal(m.tryReturnHome(s.id), false);
  m.setExitOpen(true);
  assert.equal(m.tryReturnHome(s.id), true); assert.equal(s.state, 'home');
});
test('victoria de supervivientes: todos los que siguen en juego vuelven', () => {
  const m = newMatch(); const survivors = by(m, 'survivor'), i = by(m, 'impostor')[0];
  m.setExitOpen(true);
  m.tryCapture(i.id, survivors[0].id, 1);                       // uno capturado
  survivors.slice(1).forEach((s) => m.tryReturnHome(s.id));
  assert.equal(m.phase, 'playing', 'el capturado aún cuenta como en juego');
  m.update(CAPTURE_SECONDS + 1);                                 // expira → espectador
  assert.equal(m.phase, 'ended'); assert.equal(m.result.winner, 'survivors');
});
test('victoria de impostores: todos eliminados', () => {
  const m = newMatch(); const survivors = by(m, 'survivor'), imps = by(m, 'impostor');
  survivors.forEach((s, k) => { m.update(CAPTURE_COOLDOWN + 0.1); assert.ok(m.tryCapture(imps[k % 5].id, s.id, 1).ok); });
  m.update(CAPTURE_SECONDS + 1);
  assert.equal(m.phase, 'ended'); assert.equal(m.result.winner, 'impostors');
});
test('victoria de impostores: se acaba el tiempo', () => {
  const m = newMatch(); m.update(15 * 60 + 1);
  assert.equal(m.phase, 'ended'); assert.deepEqual(m.result, { winner: 'impostors', reason: 'time' });
});
test('si la salida está abierta y todos están en la jaula antes del tiempo, ganan los supervivientes', () => {
  const m = newMatch(); m.setExitOpen(true); m.update(600);
  by(m, 'survivor').forEach((s) => m.tryReturnHome(s.id));
  assert.equal(m.result.winner, 'survivors');
});
test('el estado final no cambia tras terminar', () => {
  const m = newMatch(); m.update(15 * 60 + 1); const r = m.result; m.setExitOpen(true); by(m, 'survivor').forEach((s) => m.tryReturnHome(s.id));
  assert.equal(m.result, r);
});
test('snapshot serializable', () => {
  const m = newMatch(); assert.doesNotThrow(() => JSON.stringify(m.snapshot())); assert.equal(m.snapshot().players.length, 15);
});

console.log(`\n${passed} pruebas correctas`);

// ---- Arma del impostor: 50 de vida, 10 de daño ----
{
  const mk = () => { const m = new Match([
    { id: 'i', name: 'I', role: 'impostor', kind: 'human' }, { id: 's1', name: 'S1', role: 'survivor', kind: 'bot' },
    { id: 's2', name: 'S2', role: 'survivor', kind: 'bot' }, { id: 's3', name: 'S3', role: 'survivor', kind: 'bot' }]); m.start(); return m; };
  const m = mk();
  assert.equal(m.get('s1').hp, 50, 'los supervivientes empiezan con 50 de vida');
  assert.equal(m.shoot('i', 's1', 5).reason, 'holstered', 'no se puede disparar con el arma guardada');
  assert.ok(m.setArmed('i', true));
  assert.equal(m.shoot('i', 's1', 5).reason, 'drawing', 'hay que esperar a sacar el arma');
  m.update(0.7);
  let r = m.shoot('i', 's1', 5); assert.ok(r.ok && r.hp === 40, 'un disparo quita 10');
  assert.equal(m.shoot('i', 's1', 5).reason, 'cooldown');
  for (let k = 0; k < 3; k++) { m.update(0.6); r = m.shoot('i', 's1', 5); assert.ok(r.ok && !r.captured); }
  assert.equal(m.get('s1').hp, 10);
  m.update(0.6); r = m.shoot('i', 's1', 5);
  assert.ok(r.captured && m.get('s1').state === 'captured', 'el quinto disparo captura');
  m.update(0.6); assert.equal(m.shoot('i', 's2', 99).reason, 'range');
  m.update(0.6); m.setHidden('s2', true); assert.equal(m.shoot('i', 's2', 8).reason, 'hidden');
  m.setHidden('s2', false); m.giveShield('s2', 10); m.update(0.6);
  assert.equal(m.shoot('i', 's2', 8).reason, 'shield'); assert.equal(m.get('s2').hp, 50);
  assert.equal(m.setArmed('s2', true), false, 'un superviviente no puede armarse');
  m.setArmed('i', false); m.update(0.6); assert.equal(m.shoot('i', 's3', 5).reason, 'holstered');
  console.log('ok arma del impostor');
}
