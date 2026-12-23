// Colisión para elementos que antes sólo se dibujaban, y recorrido del tren dentro de la habitación.
export function fixCollisions(b) {
  for (const m of b.movers) if (m.name === 'tren de juguete') m.amp = 8.4; // antes salía por la pared oeste
  const c = (x0, y0, z0, x1, y1, z1, name) => b.collider(x0, y0, z0, x1, y1, z1, { name });
  c(21.5, 1.6, -8.6, 24.2, 3.5, -6.5, 'planta');
  c(-3.2, 7.2, 9.6, -1.3, 8.3, 11.6, 'libro');
  c(-5.3, 4, 17.2, -3.7, 5.8, 18.8, 'pelota');
  // Los cojines de asiento quedan sin caja: sobre ellos hay una semilla y una tapa de misión
  c(-22.8, 4.4, 41, -21, 6.4, 45, 'cojín'); c(-22.8, 4.4, 51, -21, 6.4, 55, 'cojín');
  c(-3.5, 3.4, 42.5, -2.5, 4.1, 43.5, 'taza'); c(2, 3.4, 44, 3, 4.1, 45, 'maceta'); c(1.8, 4.1, 43.8, 3.2, 5.2, 45.2, 'planta');
  c(-13.6, 6.8, -17.6, -10.4, 12, -14.6, 'oso de peluche');
}
