// Configuración de partida: 15 participantes. Los humanos que entran ocupan plaza y el resto se completa con bots.
// Roles: un tercio de impostores redondeando hacia abajo → con 15 participantes: 5 impostores y 10 supervivientes.
export const MATCH_SIZE = 15;
export const MATCH_SECONDS = 15 * 60;
export const CAPTURE_SECONDS = 60;      // tiempo para rescatar a un capturado antes de pasar a espectador
export const CAPTURE_RANGE = 2.4;       // distancia máxima (unidades) para capturar
export const CAPTURE_COOLDOWN = 8;      // el impostor no puede capturar de nuevo durante estos segundos
export const RESCUE_RANGE = 2.6;
export const RESCUE_HOLD = 3;           // segundos manteniendo la interacción para liberar
export const RESCUE_IMMUNITY = 4;       // inmunidad tras ser rescatado
export const HIDE_DETECT_RANGE = 1.3;   // un escondido sólo es capturable si el impostor está muy cerca

export const SURVIVOR_HP = 50;          // vida de los cuyes normales
export const SHOT_DAMAGE = 10;          // daño por disparo del impostor (5 disparos para derribar)
export const SHOT_COOLDOWN = 0.55;      // segundos entre disparos
export const DRAW_TIME = 0.6;           // segundos que tarda en sacar el arma antes de poder disparar
export const SHOT_RANGE = 22;           // alcance del disparo (unidades; ~1.8 m)
export const RESCUED_HP = 30;           // vida con la que vuelve un rescatado

export const impostorCount = (n) => Math.floor(n / 3);

const BOT_NAMES = ['Canela', 'Pelusa', 'Nube', 'Bigotes', 'Maní', 'Chispa', 'Trufa', 'Migajas', 'Zanahoria', 'Lúcuma', 'Tostada', 'Ñoño', 'Pipa', 'Mote', 'Choclo', 'Cuchi', 'Rulo', 'Gofio'];

// Mezcla determinista si se pasa un rng (para pruebas y para sincronizar en multijugador).
export function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// humans: [{ id, name, typeIndex }]. Devuelve exactamente `size` participantes (humanos primero, luego bots).
export function fillRoster(humans, size = MATCH_SIZE, rng = Math.random, typeCount = 5) {
  const roster = humans.slice(0, size).map((h) => ({ ...h, kind: 'human' }));
  const names = shuffle(BOT_NAMES, rng);
  let b = 0;
  while (roster.length < size) {
    roster.push({ id: 'bot' + (b + 1), name: names[b % names.length] + (b >= names.length ? b : ''), typeIndex: Math.floor(rng() * typeCount), kind: 'bot' });
    b++;
  }
  return roster;
}

// forceRole: { id, role } para pruebas de la Fase 2 (garantiza el rol de un participante concreto).
export function assignRoles(roster, rng = Math.random, forceRole = null) {
  const n = roster.length, k = impostorCount(n);
  let order = shuffle(roster.map((_, i) => i), rng);
  if (forceRole) {
    const idx = roster.findIndex((p) => p.id === forceRole.id);
    if (idx >= 0) {
      order = order.filter((i) => i !== idx);
      order = forceRole.role === 'impostor' ? [idx, ...order] : [...order, idx];
    }
  }
  const imp = new Set(order.slice(0, k));
  return roster.map((p, i) => ({ ...p, role: imp.has(i) ? 'impostor' : 'survivor' }));
}
