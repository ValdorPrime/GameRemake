// Zona de cajas y juguetes + túnel + plataforma móvil horizontal.
import { crate, toyBlock, hollowBox, bookStack } from '../Props.js';

export function buildToys(b) {
  // "Edificio" de cajas escalable con bloques de juguete como peldaños
  toyBlock(b, -10, 0, 8.6, 1.6, 'cover0');
  b.solid(-8.4, 0, 8.6, -6.8, 3.2, 10.2, 'cover3', { radius: 0.14, name: 'cubo grande' });
  crate(b, -6, 0, 8, -1, 4, 13, { name: 'caja grande' });
  b.solid(-5.9, 4, 9, -4.0, 5.8, 10.9, 'cover5', { radius: 0.14, name: 'cubo sobre la caja' });
  crate(b, -3.5, 4, 9, -1, 7.2, 12, { name: 'caja de arriba' });
  b.deco(-3.2, 7.2, 9.6, -1.3, 8.3, 11.6, 'cover2', { radius: 0.3 });
  // Fuerte de cartón con una entrada: escondite
  hollowBox(b, { x0: -12, z0: -1, x1: -9, z1: 3, y0: 0, y1: 3.2, open: 'none', openEnds: ['east'], name: 'caja casita' });
  b.zone('Escondite: caja casita', [-12, 0, -1], [-9, 3, 3], 5);

  // Túnel entre cajas (recorre el eje x, abierto por ambos extremos)
  hollowBox(b, { x0: -11, z0: 16, x1: 0, z1: 20, y0: 0, y1: 4, wall: 0.35, openEnds: ['west', 'east'], mat: 'cardboard', name: 'túnel de cajas' });
  b.deco(-10.7, 3.4, 17.1, -0.3, 3.6, 18.9, 'tape', { cast: false });
  b.zone('Túnel de cajas', [-11, 0, 16], [0, 4, 20], 4);
  // Techo del túnel: pelota y cubos
  b.sphere(-4.5, 5.0, 18, 1.0, 1.0, 1.0, 'ballRed');
  toyBlock(b, -2.6, 4, 17.2, 1.5, 'cover4');
  // Libros de bloqueo que estrechan la salida oeste del túnel
  bookStack(b, -14.6, 17, -11.2, 19, 0, 1.2, 41, 'libros');

  // Carrito de juguete: plataforma móvil horizontal sobre el suelo
  b.mover({ min: [-3, 0, 21], max: [1, 1.6, 24], axis: [1, 0, 0], amp: 6, period: 11, name: 'carrito de juguete' }, (m) => {
    m.solid(-3, 0.5, 21, 1, 1.6, 24, 'cover2', { radius: 0.3 });
    m.cyl(-2, 0, 21, 0.5, 0.5, 'tire', {}); m.cyl(-2, 0, 24, 0.5, 0.5, 'tire', {});
    m.cyl(0, 0, 21, 0.5, 0.5, 'tire', {}); m.cyl(0, 0, 24, 0.5, 0.5, 'tire', {});
  });
  b.zone('Cajas y juguetes', [-14, 0, 6], [6, 9, 25], 2);
}
