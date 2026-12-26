// Ensambla el dormitorio. Sin Three.js: recibe un sink visual opcional.
import { PhysicsWorld } from '../physics/Collision.js';
import { Builder } from './Builder.js';
import { buildShell } from './zones/Shell.js';
import { buildBed } from './zones/Bed.js';
import { buildDesk } from './zones/Desk.js';
import { buildWardrobe } from './zones/Wardrobe.js';
import { buildToys } from './zones/Toys.js';
import { buildShelf } from './zones/Shelf.js';
import { buildCage, chooseSpawns, CAGE } from './zones/Cage.js';
import { buildSecrets } from './zones/Secrets.js';
import { buildLounge, LOUNGE } from './zones/Lounge.js';
import { buildBedDecor } from './zones/BedDecor.js';
import { fixCollisions } from './Fixes.js';

// Escalón mínimo para ascensor de juguete (plataforma vertical entre el suelo y el escritorio)
function buildLift(b) {
  b.mover({ min: [3, 5, -19.95], max: [7.4, 5.6, -16.45], axis: [0, 1, 0], amp: 5, period: 12, name: 'ascensor de juguete' }, (m) => {
    m.solid(3, 5, -19.95, 7.4, 5.6, -16.45, 'cover1', { radius: 0.2 });
    m.deco(3.4, 4.6, -19.55, 7.0, 5, -16.85, 'metal', { radius: 0.05 });
  });
}

export function createWorld(sink = null) {
  const physics = new PhysicsWorld();
  const b = new Builder(physics, sink);
  buildShell(b);
  buildBed(b);
  buildDesk(b);
  buildWardrobe(b);
  buildToys(b);
  buildShelf(b);
  buildCage(b);
  buildSecrets(b);
  LOUNGE.floorLamp = [-9, 0, 39.2]; // su base estaba en la vía del tren
  buildLounge(b);
  buildLift(b);
  buildBedDecor(b);
  fixCollisions(b);

  // El primer punto (el del jugador local) es el más cercano a la puerta de la jaula
  const door = [CAGE.x0 + 1, (CAGE.door.z0 + CAGE.door.z1) / 2];
  const spawns = chooseSpawns(physics, 15).sort((a, c) => Math.hypot(a[0] - door[0], a[2] - door[1]) - Math.hypot(c[0] - door[0], c[2] - door[1]));
  // Puntos de misión (todas las superficies están comprobadas como alcanzables en tests/reach.test.mjs)
  const missionSpots = {
    seeds: [[16, 12, -12], [-16, 6.9, -10], [18.6, 12, 0], [-8, 4, 18], [0, 11, -23.5], [-20, 12.6, 10], [-21, 3.4, 48], [13.6, 9.6, 62], [0, 13.2, 58]],
    cap: { from: [21, 12, -13], deliver: [12, CAGE.trayTop, 18.8], deliverRadius: 3.2 },
    lever: [19.5, 24, 2.5],
    tapas: [[-16, 6.9, -9], [-2.2, 7.2, 10.5], [18.6, 18, -2], [0, 3.4, 43], [19.5, 3.2, 46]], // tapas: escudo de un solo uso

    cage: { x0: CAGE.x0, x1: CAGE.x1, z0: CAGE.z0, z1: CAGE.z1, lamp: [CAGE.x0 + 0.5, CAGE.barTop - 0.8, 13.3] },
  };
  const zones = b.zones.slice().sort((a, c) => c.priority - a.priority);
  return {
    physics,
    movers: b.movers,
    spawns,
    missionSpots,
    zones,
    zoneAt(x, y, z) {
      for (const zn of zones) {
        if (x >= zn.min[0] && x <= zn.max[0] && y >= zn.min[1] - 0.01 && y <= zn.max[1] &&
            z >= zn.min[2] && z <= zn.max[2]) return zn.name;
      }
      return 'Dormitorio';
    },
    stats: b.stats,
  };
}
