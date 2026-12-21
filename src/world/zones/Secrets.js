// Rutas secretas: el alféizar de la ventana (se llega desde la cama) y el rincón tras la cajonera.
import { bookStack } from '../Props.js';

export function buildSecrets(b) {
  // Pila de libros sobre la cama: trampolín hacia el alféizar
  bookStack(b, -10.8, -24, -8.4, -21.6, 6.9, 10, 91, 'torre de libros');
  // Alféizar profundo (secreto)
  b.solid(-6.6, 10, -25, 6.6, 11, -22, 'woodLight', { radius: 0.12, name: 'alféizar' });
  b.solid(-5.6, 11, -24.6, -3.6, 12.6, -23.2, 'cover6', { radius: 0.2, name: 'maceta pequeña' });
  b.zone('Alféizar (secreto)', [-6.6, 11, -25], [6.6, 14, -22], 6);

  // Rincón tras la cajonera: pasadizo estrecho entre cama y escritorio por la pared norte
  b.solid(2, 0, -25, 7.4, 1.5, -20, 'cardboard', { radius: 0.1, name: 'caja del rincón' });
  b.deco(2.8, 1.5, -24, 6.6, 1.55, -21, 'tape', { cast: false });
  // Madriguera del excavador: el rincón norte queda cerrado; sólo una rendija de 0.7 deja pasar a un cuy encogido
  b.solid(-8.5, 0, -25, -7.5, 2.4, -15.6, 'cardboard', { radius: 0.05, name: 'tabique oeste' });
  b.solid(-7.5, 0, -16.4, -0.35, 3.2, -15.6, 'cardboard', { radius: 0.05, name: 'tabique sur' });
  b.solid(0.35, 0, -16.4, 8, 3.2, -15.6, 'cardboard', { radius: 0.05, name: 'tabique sur' });
  b.solid(-0.35, 3.2 - 0.5, -16.4, 0.35, 3.2, -15.6, 'cardboard', { radius: 0.05, name: 'dintel de la rendija' });
  b.zone('Madriguera (secreto)', [-7.5, 0, -25], [8, 4, -16.4], 7);
  b.zone('Rincón escondido', [-8, 0, -25], [8, 5, -17], 5);
}
