// Ajustes del cuerpo del jugador (sin Three.js): hocico y grupa no atraviesan, e inclinación en pendientes.
const free = (world, b, x, z, off, half, fx, fz) =>
  !world.overlapBody({ radius: half, height: 0.25 }, x + fx * off, b.y + 0.8, z + fz * off); // por encima de escalones y rampas

export function fitBody(world, b, fx, fz) {
  if (!b.onGround || b.locked || b.radius < b.baseRadius - 0.01) return false; // encogido en madrigueras: sin sondas
  let moved = false;
  for (const [off, half, dir] of [[0.85, 0.3, -1], [-0.55, 0.34, 1]]) {
    for (let i = 0; i < 16 && !free(world, b, b.x, b.z, off, half, fx, fz); i++) {
      const nx = b.x + fx * dir * 0.06, nz = b.z + fz * dir * 0.06;
      if (world.overlapBody(b, nx, b.y, nz)) break; // sin sitio detrás: no empujar contra otra cosa
      b.x = nx; b.z = nz; moved = true;
    }
  }
  return moved;
}

const heightAt = (world, x, y, z) => { const t = world.raycast(x, y + 1.2, z, 0, -1, 0, 2.4); return t < 2.4 ? y + 1.2 - t : null; };

// Devuelve { pitch (rad, + = morro arriba), drop (cuánto bajar el dibujo) }
export function slopePose(world, b, fx, fz) {
  const flat = { pitch: 0, drop: 0 };
  if (!b.onGround) return flat;
  const d = 0.7;
  const hf = heightAt(world, b.x + fx * d, b.y, b.z + fz * d), hb = heightAt(world, b.x - fx * d, b.y, b.z - fz * d);
  if (hf === null || hb === null || Math.abs(hf - b.y) > 0.95 || Math.abs(hb - b.y) > 0.95) return flat; // bordes
  return { pitch: Math.max(-0.65, Math.min(0.65, Math.atan2(hf - hb, d * 2))), drop: Math.max(-0.45, Math.min(0, (hf + hb) / 2 - b.y)) };
}
