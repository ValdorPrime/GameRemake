// Ensambla el dormitorio. Sin Three.js: recibe un sink visual opcional.
import { PhysicsWorld } from '../physics/Collision.js';
import { Builder } from './Builder.js';
import { buildShell } from './zones/Shell.js';
import { buildBed } from './zones/Bed.js';
import { buildDesk } from './zones/Desk.js';
import { buildWardrobe } from './zones/Wardrobe.js';
import { buildToys } from './zones/Toys.js';
import { buildShelf } from './zones/Shelf.js';
import { buildCage } from './zones/Cage.js';
import { buildSecrets } from './zones/Secrets.js';

// Escalón mínimo para ascensor de juguete (plataforma vertical entre el suelo y el escritorio)
function buildLift(b) {
  b.mover({ min: [3, 5, -21], max: [7.4, 5.6, -16.6], axis: [0, 1, 0], amp: 5, period: 12, name: 'ascensor de juguete' }, (m) => {
    m.solid(3, 5, -21, 7.4, 5.6, -16.6, 'cover1', { radius: 0.2 });
    m.deco(3.4, 4.6, -20.6, 7.0, 5, -17, 'metal', { radius: 0.05 });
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
  buildLift(b);

  const zones = b.zones.slice().sort((a, c) => c.priority - a.priority);
  return {
    physics,
    movers: b.movers,
    spawns: b.spawns,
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
