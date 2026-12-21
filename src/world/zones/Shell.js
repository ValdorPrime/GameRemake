// Cascarón del dormitorio: suelo, paredes, techo, ventana, puerta, zócalos y decoración mural.
// Habitación: x,z ∈ [-25, 25], altura 32 unidades (1 unidad ≈ 8 cm).

export const ROOM = { min: -25, max: 25, height: 32 };

export function buildShell(b) {
  const { min: A, max: B, height: H } = ROOM;

  // --- Colisiones del perímetro (invisibles) ---
  b.collider(-27, -3, -27, 27, 0, 27, { name: 'suelo' });
  b.collider(-27, H, -27, 27, H + 2, 27, { name: 'techo' });
  b.collider(-27, -3, -27, 27, H + 2, A, { name: 'pared norte' });
  b.collider(-27, -3, B, 27, H + 2, 27, { name: 'pared sur' });
  b.collider(-27, -3, -27, A, H + 2, 27, { name: 'pared oeste' });
  b.collider(B, -3, -27, 27, H + 2, 27, { name: 'pared este' });

  // --- Visual: suelo y techo ---
  b.deco(-26, -0.5, -26, 26, 0, 26, 'parquet', { cast: false });
  b.deco(-26, H, -26, 26, H + 0.5, 26, 'ceiling', { cast: false, receive: false });

  // --- Paredes (la norte tiene el hueco de la ventana) ---
  const wp = { cast: false };
  const WX0 = -6, WX1 = 6, WY0 = 11, WY1 = 27;
  b.deco(-26, 0, -26, 26, WY0, A, 'wallpaper', wp);
  b.deco(-26, WY1, -26, 26, H, A, 'wallpaper', wp);
  b.deco(-26, WY0, -26, WX0, WY1, A, 'wallpaper', wp);
  b.deco(WX1, WY0, -26, 26, WY1, A, 'wallpaper', wp);
  b.deco(-26, 0, B, 26, H, 26, 'wallpaper', wp);
  b.deco(-26, 0, -26, A, H, 26, 'wallpaper', wp);
  b.deco(B, 0, -26, 26, H, 26, 'wallpaper', wp);

  // --- Ventana ---
  b.deco(WX0 - 0.6, WY0 - 0.6, A - 0.4, WX1 + 0.6, WY0, A + 0.5, 'woodLight', wp); // alféizar inferior
  b.deco(WX0 - 0.6, WY1, A - 0.4, WX1 + 0.6, WY1 + 0.6, A + 0.5, 'woodLight', wp);
  b.deco(WX0 - 0.6, WY0, A - 0.4, WX0, WY1, A + 0.5, 'woodLight', wp);
  b.deco(WX1, WY0, A - 0.4, WX1 + 0.6, WY1, A + 0.5, 'woodLight', wp);
  b.deco(-0.2, WY0, A - 0.2, 0.2, WY1, A + 0.3, 'woodLight', wp); // travesaño vertical
  b.deco(WX0, (WY0 + WY1) / 2 - 0.2, A - 0.2, WX1, (WY0 + WY1) / 2 + 0.2, A + 0.3, 'woodLight', wp);
  b.deco(WX0, WY0, A - 0.1, WX1, WY1, A, 'glass', { radius: 0, cast: false, receive: false, transparent: true });
  b.deco(WX0 - 2, WY0 - 2, -31, WX1 + 2, WY1 + 2, -30.5, 'sky', { cast: false, receive: false });
  // barra de cortina
  b.deco(-10, 27.6, A, 10, 28.0, A + 0.5, 'metal', { cast: false });

  // --- Zócalos ---
  const bb = { cast: false };
  b.deco(A, 0, A, B, 0.8, A + 0.3, 'woodLight', bb);
  b.deco(A, 0, B - 0.3, B, 0.8, B, 'woodLight', bb);
  b.deco(A, 0, A, A + 0.3, 0.8, B, 'woodLight', bb);
  b.deco(B - 0.3, 0, A, B, 0.8, B, 'woodLight', bb);

  // --- Puerta (pared sur) ---
  b.deco(-4.6, 0, B - 0.6, 4.6, 21.4, B - 0.2, 'woodLight', bb);
  b.deco(-4.0, 0.2, B - 0.9, 4.0, 20.8, B - 0.6, 'woodDark', bb);
  b.sphere(3.1, 10.5, B - 1.3, 0.35, 0.35, 0.35, 'metal');
  // rendija luminosa bajo la puerta
  b.deco(-4.0, 0, B - 0.95, 4.0, 0.2, B - 0.6, 'glow', { cast: false, receive: false });

  // --- Pósters ---
  b.deco(A, 14, -15, A + 0.12, 25, -5, 'poster1', { cast: false, uv: 'face' });
  b.deco(8, 12, B - 0.12, 19, 23, B, 'poster2', { cast: false, uv: 'face' });
  b.deco(A + 0.1, 12, 2, A + 0.22, 22, 12, 'poster3', { cast: false, uv: 'face' });

  // --- Alfombra (plana, sin colisión) ---
  b.deco(-9, 0, -8, 9, 0.1, 6, 'rug', { cast: false, uv: 'face' });

  // Aviso de zonas del HUD
  b.zone('Dormitorio', [A, -5, A], [B, H, B], -10);
}
