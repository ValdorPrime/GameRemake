// Piezas reutilizables para construir el dormitorio (sin Three.js).

export function rng(seed) {
  let s = (seed * 2654435761) >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

const COVERS = ['cover0', 'cover1', 'cover2', 'cover3', 'cover4', 'cover5', 'cover6', 'cover7'];

// Pila de libros: un único colisionador y varios libros visibles con ligeras variaciones.
export function bookStack(b, x0, z0, x1, z1, y0, y1, seed = 1, name = 'libros') {
  b.collider(x0, y0, z0, x1, y1, z1, { name });
  if (!b.sink) return;
  const r = rng(seed);
  let y = y0, k = 0;
  while (y1 - y > 0.04) {
    let t = Math.min(y1 - y, 0.32 + r() * 0.3);
    if (y1 - y - t < 0.24) t = y1 - y;
    const jx0 = r() < 0.5 ? r() * 0.16 : 0, jx1 = r() < 0.5 ? r() * 0.16 : 0;
    const jz0 = r() < 0.5 ? r() * 0.16 : 0, jz1 = r() < 0.5 ? r() * 0.16 : 0;
    b.book(x0 + jx0, y, z0 + jz0, x1 - jx1, y + t, z1 - jz1, COVERS[Math.floor(r() * COVERS.length)]);
    y += t; k++;
  }
  void k;
}

// Libros de pie en una balda (decoración con colisión sencilla).
export function bookRow(b, x0, z0, depth, y0, height, count, seed = 3) {
  const r = rng(seed);
  let x = x0;
  for (let i = 0; i < count; i++) {
    const w = 0.4 + r() * 0.35, h = height * (0.78 + r() * 0.22);
    b.solid(x, y0, z0, x + w, y0 + h, z0 + depth, COVERS[Math.floor(r() * COVERS.length)],
      { radius: 0.03, name: 'libro', uv: 'face' });
    x += w + 0.02;
  }
  return x;
}

// Caja de cartón con cinta.
export function crate(b, x0, y0, z0, x1, y1, z1, o = {}) {
  b.solid(x0, y0, z0, x1, y1, z1, o.mat || 'cardboard', { radius: 0.1, name: o.name || 'caja' });
  const cx = (x0 + x1) / 2;
  b.deco(cx - 0.3, y1 - 0.005, z0 + 0.02, cx + 0.3, y1 + 0.015, z1 - 0.02, 'tape');
}

// Cubo de juguete con letra.
export function toyBlock(b, x0, y0, z0, s, mat, name = 'cubo de juguete') {
  b.solid(x0, y0, z0, x0 + s, y0 + s, z0 + s, mat, { radius: 0.14, name, uv: 'face' });
}

// Caja hueca (túnel, fuerte, casita): paredes + techo, un lado abierto.
// open: 'north' (z mínima) | 'south' (z máxima) | 'east' (x máxima) | 'west' (x mínima) | 'none'
export function hollowBox(b, { x0, z0, x1, z1, y0, y1, wall = 0.35, open = 'south', mat = 'cardboard', name = 'caja hueca', openEnds = null }) {
  const o = { radius: 0.08, name };
  const yt = y1 - wall;
  const sides = openEnds || [open];
  if (!sides.includes('west')) b.solid(x0, y0, z0, x0 + wall, yt, z1, mat, o);
  if (!sides.includes('east')) b.solid(x1 - wall, y0, z0, x1, yt, z1, mat, o);
  if (!sides.includes('north')) b.solid(x0 + wall, y0, z0, x1 - wall, yt, z0 + wall, mat, o);
  if (!sides.includes('south')) b.solid(x0 + wall, y0, z1 - wall, x1 - wall, yt, z1, mat, o);
  b.solid(x0, yt, z0, x1, y1, z1, mat, o);
}

// Tramo de peldaños (libros o cajas). Cada peldaño sube `rise` y ocupa `depth` a lo largo del eje.
export function stairs(b, { axis = 'x', start, dir = 1, depth, across, y0, rise, n, style = 'books', seed = 5, name = 'peldaño' }) {
  for (let i = 1; i <= n; i++) {
    const s0 = start + dir * depth * (i - 1), s1 = start + dir * depth * i;
    const lo = Math.min(s0, s1), hi = Math.max(s0, s1);
    const top = y0 + rise * i;
    const [a0, a1] = across;
    const [x0, x1, z0, z1] = axis === 'x' ? [lo, hi, a0, a1] : [a0, a1, lo, hi];
    if (style === 'books') bookStack(b, x0, z0, x1, z1, y0, top, seed + i, name);
    else crate(b, x0, y0, z0, x1, top, z1, { name });
  }
}

export function plant(b, cx, y0, cz, s = 1) {
  b.cyl(cx, y0, cz, 0.9 * s, 1.3 * s, 'terracotta', { collide: true, name: 'maceta' });
  b.cyl(cx, y0 + 1.25 * s, cz, 0.78 * s, 0.08, 'soil', { cast: false });
  const leaves = [[0, 2.2, 0, 0.9], [0.55, 1.9, 0.2, 0.65], [-0.5, 2.0, -0.25, 0.7], [0.1, 2.7, 0.3, 0.55], [-0.15, 2.4, 0.55, 0.5]];
  for (const [dx, dy, dz, r] of leaves) b.sphere(cx + dx * s, y0 + dy * s, cz + dz * s, r * s, r * s * 0.8, r * s, 'leaf');
}
