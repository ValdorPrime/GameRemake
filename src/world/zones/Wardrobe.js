// Zona del armario (pared oeste, al sur de la cama): puerta entreabierta, interior explorable y ropa colgada.
import { rng } from '../Props.js';

export const WARDROBE = { x0: -25, x1: -17, z0: 5, z1: 22, top: 26 };

export function buildWardrobe(b) {
  const { x0, x1, z0, z1, top } = WARDROBE;
  const w = 0.7;

  // Carcasa (hueco interior abierto por el este, 4 unidades de ancho libres para entrar)
  b.solid(x0, 0, z0, x0 + w, top, z1, 'woodDark', { radius: 0.12, name: 'fondo armario' });
  b.solid(x0, 0, z0, x1, top, z0 + w, 'woodDark', { radius: 0.12, name: 'lado armario norte' });
  b.solid(x0, 0, z1 - w, x1, top, z1, 'woodDark', { radius: 0.12, name: 'lado armario sur' });
  b.solid(x0, top - w, z0, x1, top, z1, 'woodDark', { radius: 0.12, name: 'techo armario' });

  // Una abertura de 11 de ancho: el interior queda a la vista, con baldas y cajón
  // Baldas parciales: dejan huecos sobre las escaleras de cajas de zapatos para no golpearse la cabeza.
  b.solid(x0 + w, 5.5, z0 + 7.2, x1, 6.1, z1 - w, 'woodLight', { radius: 0.08, name: 'balda armario baja' });
  b.solid(x0 + w, 12, z0 + w, x1, 12.6, z0 + 9, 'woodLight', { radius: 0.08, name: 'balda armario media' });
  b.deco(x0 + w, 20, z0 + w, x1, 20.6, z1 - w, 'woodLight', { radius: 0.08 });
  // Escalera de cajas de zapatos: suelo -> balda baja
  for (let i = 0; i < 3; i++) b.solid(-20.5, 0, z0 + 1 + i * 2, -17.3, 1.8 * (i + 1), z0 + 3 + i * 2, 'shoebox', { radius: 0.1, name: 'caja de zapatos' });
  // Escalera de cajas sobre la balda baja -> balda media
  b.solid(-20.5, 6.1, z1 - 3, -17.3, 7.9, z1 - 1, 'shoebox', { radius: 0.1, name: 'caja de zapatos' });
  b.solid(-20.5, 6.1, z1 - 5, -17.3, 9.7, z1 - 3, 'shoebox', { radius: 0.1, name: 'caja de zapatos' });
  b.solid(-20.5, 6.1, z1 - 7.4, -17.3, 11.5, z1 - 5, 'shoebox', { radius: 0.1, name: 'caja de zapatos' });

  // Puerta entreabierta (hacia fuera, en diagonal por dos tramos, sirve de rampa corta)
  b.solid(x1, 0, z0, x1 + 0.6, top - 0.7, z0 + 4, 'woodLight', { radius: 0.1, name: 'puerta armario' });
  b.solid(x1 + 0.6, 0, z0 + 4, x1 + 1.2, top - 0.7, z0 + 8, 'woodLight', { radius: 0.1, name: 'puerta armario' });

  // Ropa colgada (visual, no colisiona) y barra
  b.deco(x0 + w, 24.2, z0 + w, x1 - 1, 24.6, z1 - w, 'metal', { cast: false });
  const r = rng(77);
  const palette = ['clothes', 'cover1', 'cover3', 'cover5', 'blanket'];
  for (let i = 0; i < 6; i++) {
    const z = z0 + 1.6 + i * 2.4;
    b.deco(x0 + 2.4, 14 + r() * 1.5, z, x1 - 2, 24.2, z + 0.9, palette[i % palette.length], { radius: 0.2 });
  }

  // Zapatos y cestos (muebles pequeños para el parkour dentro del armario)
  b.solid(x0 + 1, 0, z0 + 1, x0 + 4.2, 1.5, z0 + 3.5, 'leather', { radius: 0.5, name: 'zapato' });
  b.solid(x0 + 1, 0, z0 + 4.5, x0 + 4.2, 1.5, z0 + 7.5, 'leather', { radius: 0.5, name: 'zapato' });
  b.solid(x0 + 1, 0, z1 - 6, x0 + 5.5, 3.6, z1 - 1.2, 'basket', { radius: 0.4, name: 'cesto' });

  // Acceso: pila de cajas hasta el borde del armario (alcanza el cajón de arriba)
  b.solid(-16.5, 0, 6, -12, 2.8, 10.5, 'cardboard', { radius: 0.1, name: 'caja de acceso' });
  b.solid(-17.5, 0, 11.5, -13.5, 5.2, 14.5, 'cardboard', { radius: 0.1, name: 'caja de acceso' });
  b.solid(x1, 0, 14.5, x1 + 3.2, 7.4, 18, 'cardboard', { radius: 0.1, name: 'caja de acceso' });

  b.zone('Escondite: interior del armario', [x0 + w, 0, z0 + w], [x1, top, z1 - w], 5);
  b.zone('Zona del armario', [x0, 0, z0], [x1 + 4, top, z1], 2);
}
