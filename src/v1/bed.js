// Versión 1: rincón de la cama. Sólo usa el constructor del mundo (colisión incluida).
export function buildBedDecor(b) {
  // Túnel de cartón: escondite con dos entradas
  const card = (x0, y0, z0, x1, y1, z1) => b.solid(x0, y0, z0, x1, y1, z1, 'cardboard', { radius: 0.06, name: 'túnel de cartón' });
  card(-6.2, 0, -3, -5.8, 2.7, 1.6); card(-2.6, 0, -3, -2.2, 2.7, 1.6); card(-6.2, 2.7, -3, -2.2, 3.1, 1.6);
  b.sphere(-4.2, 2.0, 1.66, 0.34, 0.3, 0.05, 'woodDark');
  for (const [dx, dy] of [[-0.45, 0.35], [-0.15, 0.55], [0.18, 0.55], [0.48, 0.35]]) b.sphere(-4.2 + dx, 2 + dy, 1.66, 0.13, 0.16, 0.05, 'woodDark');

  // Oso de peluche sobre la cama (decorativo)
  const fur = (x, y, z, r, tint = [0.85, 0.55, 0.3]) => b.sphere(x, y, z, r, r, r, 'mug', { tint, seg: 16, cast: true });
  fur(-12, 8.3, -16.5, 1.7); fur(-12, 10.9, -16.3, 1.35); fur(-13.1, 12, -16.4, 0.5); fur(-10.9, 12, -16.4, 0.5);
  fur(-12, 10.5, -15.1, 0.55, [1, 0.85, 0.65]); fur(-13.7, 8.4, -15.6, 0.7); fur(-10.3, 8.4, -15.6, 0.7);
  fur(-13, 7.4, -14.8, 0.75); fur(-11, 7.4, -14.8, 0.75);
  for (const x of [-12.5, -11.5]) fur(x, 11.2, -15.05, 0.14, [0.03, 0.02, 0.02]);
  fur(-12, 10.65, -14.55, 0.18, [0.08, 0.04, 0.03]);
  b.sphere(-12, 9.6, -16.2, 1.5, 0.3, 1.4, 'ballRed', { seg: 16 });

  // Bloques de juguete
  [[2.4, -3.2, 'ballRed'], [3.8, -2.6, 'cover1'], [5.2, -2.9, 'cover3'], [3.1, -2.9, 'cover2', 1.2]].forEach(([x, z, m, y = 0]) =>
    b.solid(x, y, z, x + 1.2, y + 1.2, z + 1.2, m, { radius: 0.1, name: 'bloque' }));

  // Pelota grande de juguete
  b.collider(-7.3, 0, 3.9, -4.7, 2.8, 6.5, { name: 'pelota' });
  b.sphere(-6, 1.7, 5.2, 1.75, 1.75, 1.75, 'mug', { tint: [0.1, 0.65, 0.6], seg: 24, cast: true });
  b.sphere(-6, 1.7, 5.2, 1.79, 0.28, 1.79, 'mug', { tint: [1, 0.75, 0.1], seg: 24 });

  // Guirnalda de luces sobre la cama
  for (let i = 0; i <= 24; i++) {
    const x = -24.3 + i * 0.75, y = 17.5 - Math.abs(Math.sin(i * Math.PI / 8)) * 1.3;
    b.sphere(x, y, -24.6, 0.22, 0.28, 0.22, 'glow');
  }
}
