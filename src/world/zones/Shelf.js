// Estantería alta (pared este) con pisos conectados por escaleras de libros, y la cima secreta.
import { bookStack, bookRow, stairs } from '../Props.js';

export const SHELF = { x0: 18, x1: 25, z0: -5, z1: 5, boards: [6, 12, 18, 24], t: 0.6 };

export function buildShelf(b) {
  const { x0, x1, z0, z1, boards, t } = SHELF;
  const side = 0.6;
  // Laterales y trasera
  b.solid(x0, 0, z0, x1, 24, z0 + side, 'woodLight', { radius: 0.1, name: 'lateral de estantería' });
  b.solid(x0, 0, z1 - side, x1, 24, z1, 'woodLight', { radius: 0.1, name: 'lateral de estantería' });
  b.solid(x1 - 0.5, 0, z0, x1, 24, z1, 'woodDark', { radius: 0.05, name: 'trasera de estantería' });

  // Baldas con un hueco de paso alternado
  const holes = [null, [z0 + side, -1.2], [1.2, z1 - side], [z0 + side, -1.2]];
  boards.forEach((y, i) => {
    const h = holes[i];
    const inner0 = z0 + side, inner1 = z1 - side;
    if (!h) b.solid(x0, y - t, inner0, x1 - 0.5, y, inner1, 'woodLight', { radius: 0.1, name: 'balda' });
    else if (h[0] === inner0) b.solid(x0, y - t, h[1], x1 - 0.5, y, inner1, 'woodLight', { radius: 0.1, name: 'balda' }); // hueco en z negativa
    else b.solid(x0, y - t, inner0, x1 - 0.5, y, h[0], 'woodLight', { radius: 0.1, name: 'balda' });
  });

  // Escalones de libros: del suelo a la primera balda
  stairs(b, { axis: 'x', start: 13, dir: 1, depth: 1.9, across: [-2.5, 2.5], y0: 0, rise: 1.8, n: 3, seed: 51, name: 'escalera de libros' });
  bookStack(b, 16.8, -2.5, 18, 2.5, 0, 5.4, 58, 'escalera de libros');

  // Escaleras internas (suben por el hueco de cada balda)
  const flight = (y0, towardNeg) => {
    // El último peldaño queda dentro del hueco de la balda superior para no golpearse la cabeza.
    const a = towardNeg
      ? [[1.0, 3.0], [-2.8, 1.0], [-4.4, -2.8]]
      : [[-3.0, -1.0], [-1.0, 2.8], [2.8, 4.4]];
    a.forEach(([za, zb], k) => bookStack(b, 19, za, 22.2, zb, y0, y0 + 1.8 * (k + 1), 60 + k + y0, 'escalera interior'));
  };
  flight(6, true);
  flight(12, false);
  flight(18, true);

  // Decoración de las baldas
  bookRow(b, 22.5, -3.8, 3.0, 12, 4.6, 3, 71); // libros de pie al fondo, sin tapar los escalones
  b.deco(24.0, 6, -1.5, 24.4, 9.4, 1.5, 'poster3', { cast: false });
  b.sphere(21, 19.1, 1.4, 1.1, 1.1, 1.1, 'ballRed');
  b.solid(20, 18, -3.8, 21.6, 19.6, -2.6, 'cover6', { radius: 0.2, name: 'peluche' });
  b.solid(22, 24, -4, 24.4, 25.6, 4, 'cover7', { radius: 0.2, name: 'caja del tesoro' });

  b.zone('Estantería alta', [x0, 0, z0], [x1, 24, z1], 3);
  b.zone('Cima de la estantería (secreto)', [x0, 24, z0], [x1, 28, z1], 6);
}
