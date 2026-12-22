// Zona de la cama: montaña de colchón, escondite bajo la cama y varias rutas para subir.
import { bookStack, crate } from '../Props.js';

export const BED = { x0: -25, x1: -8, z0: -25, z1: 0, mattressTop: 6.5 };

export function buildBed(b) {
  const { x0, x1, z0, z1, mattressTop } = BED;

  // Patas (dejan 2.2 de altura libre: escondite)
  for (const [lx, lz] of [[-24.6, -24.6], [-9.4, -24.6], [-24.6, -1.1], [-9.4, -1.1]]) {
    b.solid(lx, 0, lz, lx + 1, 2.2, lz + 1, 'woodDark', { radius: 0.12, name: 'pata de cama' });
  }
  b.solid(-24.6, 2.2, -24.6, -8.4, 4.0, -0.1, 'woodDark', { radius: 0.15, name: 'base de cama' });
  b.solid(x0, 4.0, z0, x1, mattressTop, z1, 'mattress', { radius: 0.6, name: 'colchón' });
  b.solid(x0, 2.2, z0, x1, 12, z0 + 0.8, 'woodDark', { radius: 0.2, name: 'cabecero' });

  // Almohadas y manta
  // Almohadas: colisión de caja, visual de cojín redondeado
  for (const [px0, px1] of [[-23, -17.5], [-16.5, -11]]) {
    b.solid(px0, mattressTop, -24.2, px1, 8.0, -21, 'pillow', { name: 'almohada', visible: false });
    b.sphere((px0 + px1) / 2, mattressTop + 0.9, -22.6, (px1 - px0) / 2 + 0.2, 1.25, 1.9, 'pillow', { tint: [0.97, 0.95, 0.92] });
  }
  // Colcha acolchada con borde redondeado y pliegue al pie de la cama (sin aristas que traben)
  b.solid(x0, mattressTop, -17, x1, 6.8, -0.4, 'blanket', { radius: 0.3, name: 'manta' });
  b.deco(x0 + 0.3, 6.78, -2.6, x1 - 0.3, 7.15, -0.5, 'blanket', { radius: 0.45 });
  b.deco(x0, 4.0, -17, x1, 6.5, -16.9, 'sheet', {});

  // Ruta 1 — escalera de objetos junto a los pies de la cama
  crate(b, -19, 0, 4.2, -14, 1.8, 7.2, { name: 'caja de zapatos' });
  bookStack(b, -19, 2.2, -14, 4.2, 0, 3.5, 11, 'libros gruesos');
  crate(b, -19, 0, 0, -14, 5.2, 2.2, { mat: 'toyChest', name: 'baúl de juguetes' });

  // Ruta 2 — montón de ropa que cae por el lateral
  b.wedge(-8, 5, -13, -6, 0, 6.8, '-x', 'clothes', { name: 'montón de ropa', steps: 40 });

  // Escondite bajo la cama: caja de cartón con entrada lateral
  crate(b, -23.5, 0, -12, -21.5, 1.6, -9, { name: 'caja bajo la cama' });

  // Zonas para el HUD
  b.zone('Escondite: bajo la cama', [x0, 0, z0], [x1, 2.2, z1], 5);
  b.zone('Zona de la cama', [x0, 0, z0], [2, 14, 8], 1);
}
