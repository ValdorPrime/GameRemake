// Misiones cooperativas de los supervivientes. Lógica pura (sin Three.js), probada en tests/missions.test.mjs.
// 1) Recoger las semillas esparcidas  2) Llevar la chapa del escritorio al comedero  3) Mantener la palanca de la estantería.
// Al completar las tres se abre la salida (lo gestiona Game con match.setExitOpen).

export const SEED_PICK_RANGE = 1.6;
export const CAP_PICK_RANGE = 2.0;
export const LEVER_RANGE = 2.2;
export const LEVER_SECONDS = 3;
export const CAP_CARRY_MUL = 0.85;

const d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export class Missions {
  constructor(spots) {
    this.spots = spots;
    this.seedTaken = spots.seeds.map(() => false);
    this.cap = { holder: null, pos: spots.cap.from.slice(), delivered: false };
    this.leverHeld = 0;
    this.leverDone = false;
    this.events = [];
  }
  seedsCollected() { return this.seedTaken.filter(Boolean).length; }
  seedsTotal() { return this.seedTaken.length; }

  // Llamar cada fotograma para cada superviviente libre. Devuelve el índice recogido o -1.
  collectSeeds(pos) {
    for (let i = 0; i < this.seedTaken.length; i++) {
      if (this.seedTaken[i]) continue;
      if (d3(pos, this.spots.seeds[i]) <= SEED_PICK_RANGE) {
        this.seedTaken[i] = true;
        this.events.push({ type: 'seed', index: i, count: this.seedsCollected() });
        if (this.seedsCollected() === this.seedsTotal()) this.events.push({ type: 'done', mission: 'seeds' });
        return i;
      }
    }
    return -1;
  }
  canPickCap(id, pos) {
    return !this.cap.delivered && this.cap.holder === null && d3(pos, this.cap.pos) <= CAP_PICK_RANGE;
  }
  pickCap(id, pos) {
    if (!this.canPickCap(id, pos)) return false;
    this.cap.holder = id;
    this.events.push({ type: 'capPicked', id });
    return true;
  }
  // Soltar la chapa (E de nuevo, o captura). Si cae dentro del comedero cuenta como entregada.
  dropCap(id, pos) {
    if (this.cap.holder !== id) return false;
    this.cap.holder = null;
    this.cap.pos = pos.slice();
    const t = this.spots.cap;
    if (Math.hypot(pos[0] - t.deliver[0], pos[2] - t.deliver[2]) <= t.deliverRadius && Math.abs(pos[1] - t.deliver[1]) < 2.5) {
      this.cap.delivered = true;
      this.cap.pos = t.deliver.slice();
      this.events.push({ type: 'done', mission: 'cap' });
    } else this.events.push({ type: 'capDropped', id });
    return true;
  }
  holdsCap(id) { return this.cap.holder === id; }

  // Palanca: llamar cada fotograma; `holding` = el jugador mantiene el botón y está cerca.
  holdLever(pos, holding, dt) {
    if (this.leverDone) return;
    if (holding && d3(pos, this.spots.lever) <= LEVER_RANGE) {
      this.leverHeld += dt;
      if (this.leverHeld >= LEVER_SECONDS) {
        this.leverDone = true; this.leverHeld = LEVER_SECONDS;
        this.events.push({ type: 'done', mission: 'lever' });
      }
    } else if (!this.leverDone) this.leverHeld = Math.max(0, this.leverHeld - dt * 2); // se afloja si sueltas
  }
  nearLever(pos) { return !this.leverDone && d3(pos, this.spots.lever) <= LEVER_RANGE; }

  list() {
    return [
      { id: 'seeds', label: 'Recoge las semillas', done: this.seedsCollected() === this.seedsTotal(), text: `${this.seedsCollected()}/${this.seedsTotal()}` },
      { id: 'cap', label: 'Lleva la chapa al comedero', done: this.cap.delivered, text: this.cap.delivered ? 'hecho' : (this.cap.holder ? 'en camino' : 'pendiente') },
      { id: 'lever', label: 'Mantén la palanca de la estantería', done: this.leverDone, text: this.leverDone ? 'hecho' : Math.round(this.leverHeld / LEVER_SECONDS * 100) + '%' },
    ];
  }
  allDone() { return this.list().every(m => m.done); }
  drainEvents() { const e = this.events; this.events = []; return e; }
}
