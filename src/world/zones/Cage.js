// La jaula: punto de aparición y refugio final. Barrotes sólidos para colisión (se pueden ver a través).
import { rng } from '../Props.js';

export const CAGE = { x0: 8, x1: 22, z0: 6, z1: 22, trayTop: 1.2, barTop: 9.5, door: { z0: 12, z1: 14.6 } };

export function buildCage(b) {
  const { x0, x1, z0, z1, trayTop, barTop, door } = CAGE;
  const bar = { name: 'barrotes', noCamera: true };

  // Bandeja con serrín
  b.solid(x0, 0, z0, x1, trayTop, z1, 'tray', { radius: 0.25, name: 'bandeja de la jaula' });
  b.deco(x0 + 0.3, trayTop, z0 + 0.3, x1 - 0.3, trayTop + 0.08, z1 - 0.3, 'sawdust', { cast: false, uv: 'face' });

  // Paredes de barrotes (colisión continua) y techo
  b.collider(x0, trayTop, z0, x0 + 0.3, barTop, door.z0, bar);
  b.collider(x0, trayTop, door.z1, x0 + 0.3, barTop, z1, bar);
  b.collider(x0, trayTop + 6, door.z0, x0 + 0.3, barTop, door.z1, bar); // dintel
  b.collider(x1 - 0.3, trayTop, z0, x1, barTop, z1, bar);
  b.collider(x0, trayTop, z0, x1, barTop, z0 + 0.3, bar);
  b.collider(x0, trayTop, z1 - 0.3, x1, barTop, z1, bar);
  b.collider(x0, barTop, z0, x1, barTop + 0.5, z1, { name: 'techo de la jaula', noCamera: true });

  if (b.sink) {
    // Marcos y barrotes visibles
    const rail = (ax0, ay0, az0, ax1, ay1, az1) => b.deco(ax0, ay0, az0, ax1, ay1, az1, 'cageMetal', { radius: 0.06 });
    for (const y of [trayTop, barTop - 0.3]) {
      rail(x0, y, z0, x1, y + 0.3, z0 + 0.3); rail(x0, y, z1 - 0.3, x1, y + 0.3, z1);
      rail(x0, y, z0, x0 + 0.3, y + 0.3, z1); rail(x1 - 0.3, y, z0, x1, y + 0.3, z1);
    }
    b.sink.bars({ x0, x1, z0, z1, y0: trayTop, y1: barTop, door, step: 0.85 });
  }

  // Interior: casita, rueda, comedero, botella y heno
  b.solid(x1 - 6.5, trayTop, z0 + 1, x1 - 0.6, trayTop + 3.4, z0 + 5.4, 'woodLight', { radius: 0.2, name: 'casita de madera' });
  b.deco(x1 - 6.55, trayTop + 3.4, z0 + 0.9, x1 - 0.5, trayTop + 4.3, z0 + 5.5, 'terracotta', { radius: 0.15 });
  b.deco(x1 - 6.6, trayTop, z0 + 2.4, x1 - 6.5, trayTop + 2.2, z0 + 4.0, 'sawdust', { cast: false }); // puerta de la casita
  b.cyl(x0 + 4, trayTop, z1 - 3.2, 1.7, 0.7, 'terracotta', { collide: true, name: 'comedero' });
  b.solid(x1 - 3.2, trayTop, z1 - 4.2, x1 - 0.8, trayTop + 2.1, z1 - 1.0, 'hay', { radius: 0.9, name: 'montón de heno' });
  b.solid(x0 + 0.3, trayTop + 3.5, z1 - 3.4, x0 + 1.4, trayTop + 7.5, z1 - 2.4, 'plastic', { radius: 0.3, name: 'botella de agua' });
  // Rueda (visual, fuera del paso)
  b.cyl(x0 + 6.5, trayTop, z0 + 2.8, 0.5, 0.6, 'metal', { collide: true, name: 'soporte de rueda' });

  // Salida: rampa exterior hasta la bandeja
  b.wedge(x0 - 3.4, x0, door.z0, door.z1, 0, trayTop, '+x', 'woodLight', { steps: 4, name: 'rampa de la jaula' });
  // Puerta abierta (visual)
  b.deco(x0 - 2.4, trayTop, door.z0 - 0.1, x0, trayTop + 5.5, door.z0 + 0.2, 'cageMetal', { radius: 0.05 });

  b.zone('La jaula', [x0, 0, z0], [x1, barTop, z1], 10);
}

// Elige `count` puntos de aparición dentro de la jaula: sin solaparse con muebles y lo más separados posible.
export function chooseSpawns(physics, count = 15, body = { radius: 0.46, height: 1.0 }) {
  const { x0, x1, z0, z1, trayTop } = CAGE;
  const cand = [];
  for (let x = x0 + 1.2; x <= x1 - 1.2; x += 0.7) for (let z = z0 + 1.2; z <= z1 - 1.2; z += 0.7) {
    if (!physics.overlapBody(body, x, trayTop + 0.02, z)) cand.push([x, trayTop, z]);
  }
  if (cand.length < count) throw new Error('La jaula no tiene sitio para ' + count + ' cuyes');
  // Muestreo del punto más lejano: reparte a los cuyes por toda la jaula
  const chosen = [cand.reduce((a, c) => (c[0] + c[2] > a[0] + a[2] ? a : c))];
  while (chosen.length < count) {
    let best = null, bd = -1;
    for (const c of cand) {
      let d = Infinity; for (const q of chosen) d = Math.min(d, Math.hypot(c[0] - q[0], c[2] - q[2]));
      if (d > bd) { bd = d; best = c; }
    }
    chosen.push(best);
  }
  return chosen;
}
