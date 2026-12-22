// Cascarón del dormitorio: suelo, paredes, techo, ventana, puerta, zócalos y decoración mural.
// Habitación: x ∈ [-25, 25], z ∈ [-25, 70] (dormitorio + sala de estar), altura 32 unidades (1 unidad ≈ 8 cm).

export const ROOM = { x0: -25, x1: 25, z0: -25, z1: 70, height: 32 };

export function buildShell(b) {
  const { x0: A, x1: X1, z0: Z0, z1: B, height: H } = ROOM;
  const AZ = Z0; // pared norte
  // --- Colisiones del perímetro (invisibles) ---
  b.collider(-27, -3, -27, 27, 0, B + 2, { name: 'suelo' });
  b.collider(-27, H, -27, 27, H + 2, B + 2, { name: 'techo' });
  b.collider(-27, -3, -27, 27, H + 2, AZ, { name: 'pared norte' });
  b.collider(-27, -3, B, 27, H + 2, B + 2, { name: 'pared sur' });
  b.collider(-27, -3, -27, A, H + 2, B + 2, { name: 'pared oeste' });
  b.collider(X1, -3, -27, 27, H + 2, B + 2, { name: 'pared este' });

  // --- Visual: suelo y techo ---
  b.deco(-26, -0.5, -26, 26, 0, B + 1, 'parquet', { cast: false });
  b.deco(-26, H, -26, 26, H + 0.5, B + 1, 'ceiling', { cast: false, receive: false });

  // --- Paredes (norte y este con ventana) ---
  const wp = { cast: false };
  const WX0 = -6, WX1 = 6, WY0 = 11, WY1 = 27;
  b.deco(-26, 0, -26, 26, WY0, AZ, 'wallpaper', wp);
  b.deco(-26, WY1, -26, 26, H, AZ, 'wallpaper', wp);
  b.deco(-26, WY0, -26, WX0, WY1, AZ, 'wallpaper', wp);
  b.deco(WX1, WY0, -26, 26, WY1, AZ, 'wallpaper', wp);
  b.deco(-26, 0, B, 26, H, B + 1, 'wallpaper', wp);
  b.deco(-26, 0, -26, A, H, B + 1, 'wallpaper', wp);
  // pared este con ventana grande sobre la sala de estar
  const EZ0 = 30, EZ1 = 56, EY0 = 9, EY1 = 27;
  b.deco(X1, 0, -26, 26, H, EZ0, 'wallpaper', wp);
  b.deco(X1, 0, EZ1, 26, H, B + 1, 'wallpaper', wp);
  b.deco(X1, 0, EZ0, 26, EY0, EZ1, 'wallpaper', wp);
  b.deco(X1, EY1, EZ0, 26, H, EZ1, 'wallpaper', wp);
  const ef = (z0, z1, y0, y1) => b.deco(X1 - 0.5, y0, z0, X1 + 0.1, y1, z1, 'woodLight', wp);
  ef(EZ0 - 0.7, EZ0, EY0 - 0.7, EY1 + 0.7); ef(EZ1, EZ1 + 0.7, EY0 - 0.7, EY1 + 0.7);
  ef(EZ0, EZ1, EY0 - 0.7, EY0); ef(EZ0, EZ1, EY1, EY1 + 0.7);
  ef((EZ0 + EZ1) / 2 - 0.2, (EZ0 + EZ1) / 2 + 0.2, EY0, EY1);
  ef(EZ0, EZ1, (EY0 + EY1) / 2 - 0.2, (EY0 + EY1) / 2 + 0.2);
  b.deco(X1 - 0.1, EY0, EZ0, X1, EY1, EZ1, 'glass', { radius: 0, cast: false, receive: false, transparent: true });
  b.deco(31, EY0 - 4, EZ0 - 4, 31.5, EY1 + 4, EZ1 + 4, 'sky', { cast: false, receive: false });
  b.deco(X1 - 0.6, 27.7, EZ0 - 3, X1 + 0.1, 28.1, EZ1 + 3, 'metal', { cast: false });

  // --- Ventana norte ---
  b.deco(WX0 - 0.6, WY0 - 0.6, AZ - 0.4, WX1 + 0.6, WY0, AZ + 0.5, 'woodLight', wp);
  b.deco(WX0 - 0.6, WY1, AZ - 0.4, WX1 + 0.6, WY1 + 0.6, AZ + 0.5, 'woodLight', wp);
  b.deco(WX0 - 0.6, WY0, AZ - 0.4, WX0, WY1, AZ + 0.5, 'woodLight', wp);
  b.deco(WX1, WY0, AZ - 0.4, WX1 + 0.6, WY1, AZ + 0.5, 'woodLight', wp);
  b.deco(-0.2, WY0, AZ - 0.2, 0.2, WY1, AZ + 0.3, 'woodLight', wp);
  b.deco(WX0, (WY0 + WY1) / 2 - 0.2, AZ - 0.2, WX1, (WY0 + WY1) / 2 + 0.2, AZ + 0.3, 'woodLight', wp);
  b.deco(WX0, WY0, AZ - 0.1, WX1, WY1, AZ, 'glass', { radius: 0, cast: false, receive: false, transparent: true });
  b.deco(WX0 - 2, WY0 - 2, -31, WX1 + 2, WY1 + 2, -30.5, 'sky', { cast: false, receive: false });
  b.deco(-10, 27.6, AZ, 10, 28.0, AZ + 0.5, 'metal', { cast: false });

  // --- Zócalos y molduras ---
  const bb = { cast: false };
  b.deco(A, 0, AZ, X1, 0.8, AZ + 0.3, 'woodLight', bb);
  b.deco(A, 0, B - 0.3, X1, 0.8, B, 'woodLight', bb);
  b.deco(A, 0, AZ, A + 0.3, 0.8, B, 'woodLight', bb);
  b.deco(X1 - 0.3, 0, AZ, X1, 0.8, B, 'woodLight', bb);
  b.deco(A, H - 1, AZ, X1, H, AZ + 0.4, 'woodLight', bb); b.deco(A, H - 1, B - 0.4, X1, H, B, 'woodLight', bb);
  b.deco(A, H - 1, AZ, A + 0.4, H, B, 'woodLight', bb); b.deco(X1 - 0.4, H - 1, AZ, X1, H, B, 'woodLight', bb);

  // --- Puerta (pared sur, lejos de la jaula) ---
  b.deco(-4.6, 0, B - 0.6, 4.6, 21.4, B - 0.2, 'woodLight', bb);
  b.deco(-4.0, 0.2, B - 0.9, 4.0, 20.8, B - 0.6, 'woodDark', bb);
  b.sphere(3.1, 10.5, B - 1.3, 0.35, 0.35, 0.35, 'metal');
  b.deco(-4.0, 0, B - 0.95, 4.0, 0.2, B - 0.6, 'glow', { cast: false, receive: false });

  // --- Pósters ---
  b.deco(A, 14, -15, A + 0.12, 25, -5, 'poster1', { cast: false, uv: 'face' });
  b.deco(8, 12, -25, 19, 23, -24.88, 'poster2', { cast: false, uv: 'face' });
  b.deco(A + 0.1, 12, 2, A + 0.22, 22, 12, 'poster3', { cast: false, uv: 'face' });
  b.deco(A + 0.1, 11, 30, A + 0.22, 21, 40, 'poster2', { cast: false, uv: 'face' });
  b.deco(X1 - 0.22, 12, 5, X1 - 0.1, 22, 14, 'poster1', { cast: false, uv: 'face' });

  // --- Alfombra del dormitorio (plana, sin colisión) ---
  b.deco(-9, 0, -8, 9, 0.1, 6, 'rug', { cast: false, uv: 'face' });

  b.zone('Dormitorio', [A, -5, AZ], [X1, H, B], -10);
}
