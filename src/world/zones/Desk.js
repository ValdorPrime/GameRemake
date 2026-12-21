// Zona del escritorio (esquina noreste): superficie alta, cajones como escalera y una plataforma móvil.
import { bookStack, bookRow, plant } from '../Props.js';

export const DESK = { x0: 8, x1: 25, z0: -25, z1: -9, top: 12 };

export function buildDesk(b) {
  const { x0, x1, z0, z1, top } = DESK;

  // Tablero
  b.solid(x0, top - 0.7, z0, x1, top, z1, 'woodLight', { radius: 0.2, name: 'escritorio' });
  // Lateral con cajones (oeste del escritorio) y pata este
  b.solid(x0, 0, z0, x0 + 6, top - 0.7, z1, 'woodLight', { radius: 0.15, name: 'cajonera' });
  b.solid(x1 - 1, 0, z0, x1, top - 0.7, z1, 'woodLight', { radius: 0.15, name: 'pata del escritorio' });
  // Cajones entreabiertos = peldaños (en la cara sur de la cajonera)
  b.solid(x0 + 0.5, 0.6, z1, x0 + 5.5, 3.0, z1 + 3.2, 'woodDark', { radius: 0.15, name: 'cajón abierto' });
  b.solid(x0 + 0.5, 3.1, z1, x0 + 5.5, 6.2, z1 + 1.6, 'woodDark', { radius: 0.15, name: 'cajón abierto' });
  b.solid(x0 + 0.5, 6.3, z1, x0 + 5.5, 9.4, z1 + 0.8, 'woodDark', { radius: 0.15, name: 'cajón abierto' });
  for (let i = 0; i < 3; i++) b.deco(x0 + 2.2, 1.4 + i * 3.2, z1 + (i === 0 ? 3.2 : i === 1 ? 1.6 : 0.8), x0 + 3.8, 2.0 + i * 3.2, z1 + (i === 0 ? 3.4 : i === 1 ? 1.8 : 1.0), 'metal');

  // Hueco para las piernas (escondite): espacio libre bajo el tablero entre cajonera y pata
  b.zone('Escondite: bajo el escritorio', [x0 + 6, 0, z0], [x1 - 1, top - 0.7, z1], 5);

  // Objetos sobre el escritorio
  bookStack(b, x1 - 5, z0 + 1, x1 - 0.5, z0 + 5, top, top + 3.2, 21, 'pila de libros');
  bookStack(b, x1 - 5, z0 + 5.4, x1 - 1, z0 + 8.4, top, top + 1.4, 22, 'cuadernos');
  // Lámpara
  b.cyl(x0 + 3.5, top, z0 + 3, 1.4, 0.4, 'metal', { collide: true, name: 'base lámpara' });
  b.cyl(x0 + 3.5, top + 0.4, z0 + 3, 0.18, 6, 'metal', { cast: true });
  b.solid(x0 + 1.6, top + 6, z0 + 1.2, x0 + 7.5, top + 7, z0 + 5, 'lampShade', { radius: 0.3, name: 'pantalla de lámpara' });
  b.deco(x0 + 2.4, top + 5.85, z0 + 1.9, x0 + 6.7, top + 6, z0 + 4.3, 'glow', { cast: false, receive: false });
  // Taza (colisión)
  b.cyl(x0 + 10.5, top, z0 + 9, 1.3, 1.9, 'mug', { collide: true, name: 'taza' });
  // Teclado (rampa corta) y ratón
  b.solid(x0 + 7, top, z0 + 11, x0 + 15, top + 0.6, z0 + 14.5, 'keyboard', { radius: 0.15, name: 'teclado', uv: 'face' });
  b.solid(x0 + 16, top, z0 + 11.5, x0 + 17.4, top + 0.55, z0 + 13.4, 'plastic', { radius: 0.4, name: 'ratón' });
  // Monitor
  b.solid(x0 + 8, top, z0 + 2.2, x0 + 14, top + 0.4, z0 + 5.6, 'plastic', { radius: 0.1, name: 'base monitor' });
  b.solid(x0 + 10.5, top + 0.4, z0 + 3.6, x0 + 11.5, top + 3.8, z0 + 4.4, 'plastic', { radius: 0.1, name: 'cuello monitor' });
  b.solid(x0 + 3, top + 3.5, z0 + 3.4, x0 + 18, top + 12, z0 + 4.6, 'plastic', { radius: 0.3, name: 'monitor' });
  b.deco(x0 + 3.4, top + 3.9, z0 + 4.55, x0 + 17.6, top + 11.6, z0 + 4.7, 'screen', { cast: false, receive: false });

  // Planta junto al escritorio
  plant(b, 22.8, 0, -7.6, 1.15);

  // Silla (sur del escritorio): asiento + respaldo + base — una ruta secundaria
  b.solid(10, 5.6, -7, 17, 6.8, 0, 'chairSeat', { radius: 0.5, name: 'silla' });
  b.solid(10, 6.8, -7.6, 17, 14, -6.9, 'chairSeat', { radius: 0.5, name: 'respaldo' });
  b.cyl(13.5, 0.4, -3.5, 0.5, 5.2, 'metal', { collide: true, name: 'pie de silla' });
  for (const a of [0, 1, 2, 3, 4]) {
    const ang = (a / 5) * Math.PI * 2 + 0.3;
    const ex = 13.5 + Math.cos(ang) * 3.2, ez = -3.5 + Math.sin(ang) * 3.2; // punta de la pata
    b.deco(Math.min(13.5, ex) - 0.2, 0.3, Math.min(-3.5, ez) - 0.2, Math.max(13.5, ex) + 0.2, 0.8, Math.max(-3.5, ez) + 0.2, 'metal');
  }
  // Libros de pie en la balda mural sobre el escritorio
  b.solid(x0, 20, z0, x1, 20.6, z0 + 5, 'woodLight', { radius: 0.1, name: 'balda del escritorio' });
  bookRow(b, x0 + 1, z0 + 0.6, 3.4, 20.6, 4.6, 9, 31);

  b.zone('Zona del escritorio', [x0, 0, z0], [x1, 22, z1 + 8], 2);
}
