// Sala de estar (z 25..70): sofá, sillón, mesa baja, rascador, cómoda con acuario, tele, lámpara, saco y tren de juguete.
// Todo es transitable en el test de alcance (tests/reach.test.mjs). Los elementos animados (ventilador, cortinas, peces...)
// están en src/world/Ambient.js y usan las posiciones de LOUNGE.
import { toyBlock } from '../Props.js';

export const LOUNGE = {
  fan: [0, 29.4, 46],
  cat: { x: 0, z: 58, platforms: 7 },
  tank: { x0: 15.5, x1: 24, z0: 58, z1: 66, y0: 9.6, y1: 17 },
  floorLamp: [-9, 0, 36],
  plant: [-21, 0, 66],
  tv: { x0: -8, x1: 8, z: 69.5 },
  clock: [-24.6, 22, 52],
  mobile: [8, 27, 40],
  curtains: { x: 24.5, z0: 30, z1: 56, y0: 9, y1: 28 },
};

export function buildLounge(b) {
  // ---------- Alfombra grande de lana ----------
  b.deco(-15, 0, 31, 15, 0.12, 62, 'rugWool', { cast: false, uv: 'face' });

  // ---------- Sofá contra la pared oeste (con patas: escondite debajo) ----------
  const S = { x0: -24.5, x1: -17, z0: 38, z1: 58 };
  for (const [fx, fz] of [[S.x0 + 0.4, S.z0 + 0.4], [S.x1 - 1.4, S.z0 + 0.4], [S.x0 + 0.4, S.z1 - 1.4], [S.x1 - 1.4, S.z1 - 1.4]]) {
    b.cyl(fx + 0.5, 0, fz + 0.5, 0.55, 1.6, 'woodDark', { seg: 8, collide: true, name: 'pata de sofá' });
  }
  b.solid(S.x0, 1.6, S.z0, S.x1, 3.4, S.z1, 'sofa', { radius: 0.5, name: 'base del sofá' });
  // respaldo y brazos (colisión de caja, visual redondeado con cojines)
  b.solid(S.x0, 3.4, S.z0, S.x0 + 2.2, 8, S.z1, 'sofa', { radius: 0.9, name: 'respaldo' });
  b.solid(S.x0, 3.4, S.z0, S.x1, 5.4, S.z0 + 2, 'sofa', { radius: 0.9, name: 'brazo del sofá' });
  b.solid(S.x0, 3.4, S.z1 - 2, S.x1, 5.4, S.z1, 'sofa', { radius: 0.9, name: 'brazo del sofá' });
  for (let i = 0; i < 3; i++) { // cojines del asiento (visual)
    const z = S.z0 + 2 + (S.z1 - S.z0 - 4) * (i + 0.5) / 3;
    b.sphere((S.x0 + 2.2 + S.x1) / 2, 3.75, z, 2.9, 0.75, 2.9, 'sofa', { tint: [1.05, 1.05, 1.05], seg: 12 });
  }
  b.sphere(S.x0 + 2.6, 5.2, S.z0 + 5, 0.9, 1.4, 2.2, 'curtain', { tint: [1, 0.9, 0.9] }); // cojín decorativo
  b.sphere(S.x0 + 2.6, 5.2, S.z1 - 5, 0.9, 1.4, 2.2, 'rugWool', { tint: [1, 1, 1] });
  b.zone('Escondite: bajo el sofá', [S.x0, 0, S.z0], [S.x1, 1.6, S.z1], 5);
  b.zone('El sofá', [S.x0, 0, S.z0 - 1], [S.x1 + 1, 9, S.z1 + 1], 2);
  // puf: escalón para subir al sofá
  b.cyl(-14.5, 0, 48, 2.1, 1.8, 'sofa', { seg: 14, collide: true, name: 'puf' });
  b.sphere(-14.5, 1.8, 48, 2.1, 0.35, 2.1, 'sofa', { tint: [1.1, 1.1, 1.1], seg: 12 });

  // ---------- Sillón al este ----------
  const A = { x0: 16, x1: 22.5, z0: 42, z1: 50 };
  b.solid(A.x0, 0.6, A.z0, A.x1, 3.2, A.z1, 'leather', { radius: 0.6, name: 'sillón' });
  b.solid(A.x1 - 2, 3.2, A.z0, A.x1, 7.8, A.z1, 'leather', { radius: 0.9, name: 'respaldo del sillón' });
  b.solid(A.x0, 3.2, A.z0, A.x1 - 2, 5, A.z0 + 1.6, 'leather', { radius: 0.8, name: 'brazo del sillón' });
  b.solid(A.x0, 3.2, A.z1 - 1.6, A.x1 - 2, 5, A.z1, 'leather', { radius: 0.8, name: 'brazo del sillón' });
  b.sphere((A.x0 + A.x1 - 2) / 2, 3.6, (A.z0 + A.z1) / 2, 2.4, 0.7, 2.7, 'leather', { tint: [1.15, 1.1, 1.05], seg: 12 });
  toyBlock(b, 13.2, 0, 44.5, 1.8, 'cover1', 'taburete del sillón');

  // ---------- Mesa baja de salón ----------
  const T = { x0: -6, x1: 6, z0: 40, z1: 47, top: 3.4 };
  b.solid(T.x0, T.top - 0.7, T.z0, T.x1, T.top, T.z1, 'woodLight', { radius: 0.3, name: 'tablero de la mesa baja' });
  for (const [px, pz] of [[T.x0 + 0.4, T.z0 + 0.4], [T.x1 - 1.2, T.z0 + 0.4], [T.x0 + 0.4, T.z1 - 1.2], [T.x1 - 1.2, T.z1 - 1.2]]) b.solid(px, 0, pz, px + 0.8, T.top - 0.7, pz + 0.8, 'woodDark', { radius: 0.2, name: 'pata de mesa' });
  b.zone('Escondite: bajo la mesa baja', [T.x0, 0, T.z0], [T.x1, 2.7, T.z1], 5);
  toyBlock(b, -8.2, 0, 41.5, 1.7, 'cover5', 'cubo-escalón');
  b.cyl(-3, T.top, 43, 0.5, 0.7, 'mug', { seg: 12, cast: true }); b.cyl(2.5, T.top, 44.5, 0.5, 0.7, 'terracotta', { seg: 12 });
  b.sphere(2.5, T.top + 1.2, 44.5, 0.9, 0.75, 0.9, 'leaf', { tint: [1, 1.1, 1] });
  b.book(-0.5, T.top, 41.5, 2, T.top + 0.35, 43.5, 'cover3'); b.book(-0.3, T.top + 0.35, 41.7, 1.8, T.top + 0.65, 43.3, 'cover0');

  // ---------- Rascador (torre con plataformas en espiral) ----------
  const C = LOUNGE.cat;
  b.cyl(C.x, 0, C.z, 4.4, 1.0, 'sisal', { seg: 18, collide: true, name: 'base del rascador' });
  b.cyl(C.x, 1.0, C.z, 1.0, 11.8, 'sisal', { seg: 14, collide: true, name: 'tronco del rascador' });
  for (let i = 0; i < C.platforms; i++) {
    const a = i * 1.35, top = 1.6 * (i + 1) + 0.1, px = C.x + Math.cos(a) * 3.6, pz = C.z + Math.sin(a) * 3.6;
    b.solid(px - 2.3, top - 0.5, pz - 2.3, px + 2.3, top, pz + 2.3, 'sofa', { radius: 0.5, name: 'plataforma del rascador' });
    b.cyl(px, top - 1.6, pz, 0.25, 1.1, 'sisal', { seg: 6 });
  }
  b.solid(C.x - 3, 12.7, C.z - 3, C.x + 3, 13.2, C.z + 3, 'sofa', { radius: 0.6, name: 'cima del rascador' });
  b.sphere(C.x, 13.9, C.z, 2.4, 0.8, 2.4, 'sofa', { tint: [1.1, 1.1, 1.1], seg: 12 });
  b.zone('El rascador', [C.x - 6, 0, C.z - 6], [C.x + 6, 15, C.z + 6], 3);

  // ---------- Cómoda con acuario ----------
  b.solid(12, 0, 56, 24.5, 9.6, 67, 'woodDark', { radius: 0.3, name: 'cómoda' });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { // cajones y tiradores
    const y = 0.8 + i * 2.9, z = 56.6 + j * 5.3;
    b.deco(11.85, y, z, 12.05, y + 2.5, z + 4.9, 'woodLight', { radius: 0.15 });
    b.sphere(11.7, y + 1.25, z + 2.45, 0.3, 0.3, 0.3, 'metal');
  }
  // escalones de cajones abiertos para subir
  for (let k = 1; k <= 5; k++) b.solid(12 - 2.2 * (6 - k), 0, 58.2, 12 - 2.2 * (5 - k), 1.6 * k, 62.2, k % 2 ? 'woodLight' : 'woodDark', { radius: 0.2, name: 'cajón abierto' });
  const K = LOUNGE.tank;
  b.solid(K.x0, K.y0, K.z0, K.x1, K.y0 + 1, K.z1, 'woodDark', { radius: 0.15, name: 'base del acuario' });
  b.solid(K.x0 + 0.1, K.y0 + 1, K.z0 + 0.1, K.x1 - 0.1, K.y1, K.z1 - 0.1, 'water', { radius: 0, name: 'acuario', transparent: true, cast: false });
  b.deco(K.x0 + 0.3, K.y0 + 1, K.z0 + 0.3, K.x1 - 0.3, K.y0 + 2.2, K.z1 - 0.3, 'sawdust', { radius: 0.3, cast: false });
  b.sphere(K.x0 + 2.2, K.y0 + 2.4, K.z0 + 2.2, 1.2, 1.0, 1.2, 'terracotta', { tint: [1, 0.9, 0.9] });
  b.zone('El acuario', [K.x0 - 4, 9, K.z0 - 2], [K.x1, 18, K.z1 + 2], 4);
  b.zone('La cómoda', [12, 0, 55], [24.5, 10, 67], 2);

  // ---------- Tele y mueble ----------
  const V = LOUNGE.tv;
  b.solid(V.x0 - 3, 0, 65.5, V.x1 + 3, 4.6, 69.8, 'woodDark', { radius: 0.3, name: 'mueble de la tele' });
  b.solid(V.x0, 4.6, 68.6, V.x1, 13.2, 69.5, 'metal', { radius: 0.25, name: 'televisor' });
  b.deco(V.x0 + 0.5, 5.2, 68.5, V.x1 - 0.5, 12.6, 68.6, 'tv', { cast: false, receive: false });
  b.deco(-1, 4.6, 67.8, 1, 5.6, 69, 'metal', { radius: 0.1 });

  // ---------- Saco puf gigante ----------
  b.solid(6, 0, 51, 11.4, 2.0, 56.4, 'curtain', { radius: 0.2, name: 'saco puf', visible: false });
  b.sphere(8.7, 1.7, 53.7, 3.2, 2.4, 3.2, 'curtain', { tint: [1.05, 1, 1], seg: 14 });

  // ---------- Lámpara de pie ----------
  const L = LOUNGE.floorLamp;
  b.cyl(L[0], 0, L[2], 1.6, 0.5, 'metal', { seg: 14, collide: true, name: 'base de lámpara' });
  b.cyl(L[0], 0.5, L[2], 0.22, 19, 'metal', { seg: 8 });
  b.cyl(L[0], 17.5, L[2], 2.4, 3.6, 'lampShade', { seg: 14, cast: false });

  // ---------- Planta grande (hojas animadas en Ambient.js) ----------
  const P = LOUNGE.plant;
  b.cyl(P[0], 0, P[2], 2.3, 4.6, 'terracotta', { seg: 14, collide: true, name: 'maceta grande' });
  b.cyl(P[0], 4.4, P[2], 2.0, 0.4, 'soil', { seg: 14 });

  // ---------- Estantería alta con libros ----------
  b.solid(-24.5, 0, 59, -20.5, 24, 63.8, 'woodDark', { radius: 0.25, name: 'librería' });
  for (let i = 0; i < 5; i++) {
    const y = 4 + i * 4.2;
    b.deco(-20.6, y, 59.3, -20.4, y + 0.25, 63.5, 'woodLight', { radius: 0.05 });
    for (let k = 0; k < 9; k++) {
      const h = 2.2 + ((k * 7 + i * 3) % 5) * 0.28, z = 59.5 + k * 0.45;
      b.deco(-20.55, y + 0.25, z, -20.35, y + 0.25 + h, z + 0.38, 'cover' + ((k + i) % 8), { radius: 0.02, uv: 'face' });
    }
  }
  b.zone('La librería', [-24.5, 0, 58], [-19, 25, 65], 2);

  // ---------- Tren de juguete (plataforma móvil) con vía ----------
  b.deco(-22, 0, 33.2, 22, 0.12, 33.6, 'metal', { cast: false }); b.deco(-22, 0, 35.2, 22, 0.12, 35.6, 'metal', { cast: false });
  for (let x = -22; x < 22; x += 1.6) b.deco(x, 0, 32.9, x + 0.5, 0.1, 35.9, 'woodDark', { cast: false });
  b.mover({ min: [-16, 0, 32.4], max: [-8, 2.6, 36.4], axis: [1, 0, 0], amp: 14, period: 20, name: 'tren de juguete' }, (m) => {
    m.solid(-16, 0.5, 32.4, -12, 2.6, 36.4, 'cover0', { radius: 0.4 });
    m.cyl(-14.6, 2.6, 34.4, 0.6, 1.4, 'metal', { seg: 8 });
    m.solid(-11.6, 0.5, 32.9, -8, 2.0, 35.9, 'cover3', { radius: 0.3 });
    for (const x of [-15, -13, -10.5, -9]) for (const z of [32.4, 36.4]) m.cyl(x, 0, z - (z > 34 ? 0.6 : 0), 0.7, 0.4, 'tire', { seg: 8 });
  });

  // ---------- Escondites del suelo y marcos ----------
  b.zone('Salón', [-25, 0, 25], [25, 32, 70], 1);
  // marcos y cuadros en las paredes (decoración)
  b.deco(-24.8, 14, 42, -24.7, 19, 48, 'poster3', { cast: false, uv: 'face' });
  b.deco(-5, 14, 69.8, 5, 21, 69.9, 'poster1', { cast: false, uv: 'face' });
  // dos tapas más y semillas se colocan desde World.js (missionSpots)
}
