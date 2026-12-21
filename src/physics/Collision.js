// Física y colisiones de GAMEC REMAKE.
// Módulo puro (sin Three.js): se puede probar en Node y reutilizar para bots y servidor.
// Unidades del mundo: 1 unidad ≈ 8 cm. Un cuy mide ~1 unidad de largo.

export const EPS = 1e-4;

export const PHYS = {
  gravity: 38,
  maxFall: 45,
  walk: 5.5,
  run: 9.5,
  jumpVelocity: 12.6, // altura máxima ≈ 2.09 unidades
  jumpCutVelocity: 8.0, // al soltar el salto se recorta la subida (salto mínimo ≈ 0.85)
  accelGround: 60,
  accelAir: 22,
  stepUp: 0.45, // escalones que se suben caminando
  airStep: 0.7, // margen de "agarre" de borde en el aire
  coyote: 0.1,
  jumpBuffer: 0.12,
  radius: 0.46,
  height: 1.0,
  subStep: 1 / 60,
};

export class Collider {
  constructor(minX, minY, minZ, maxX, maxY, maxZ, tag = {}) {
    this.minX = minX; this.minY = minY; this.minZ = minZ;
    this.maxX = maxX; this.maxY = maxY; this.maxZ = maxZ;
    this.name = tag.name || '';
    this.noCamera = !!tag.noCamera; // la cámara lo atraviesa (barrotes, etc.)
    this.mover = null;
    this._stamp = 0;
  }
  translate(dx, dy, dz) {
    this.minX += dx; this.maxX += dx;
    this.minY += dy; this.maxY += dy;
    this.minZ += dz; this.maxZ += dz;
  }
}

// Plataforma móvil: oscila a lo largo de un eje con pausas suaves en los extremos.
export class Mover {
  constructor(collider, { axis = [1, 0, 0], amp = 1, period = 8, phase = 0, name = '' } = {}) {
    this.collider = collider;
    collider.mover = this;
    this.name = name;
    this.axis = axis;
    this.amp = amp;
    this.period = period;
    this.phase = phase;
    this.dx = 0; this.dy = 0; this.dz = 0; // desplazamiento actual respecto a la base
    this.handle = null; // objeto visual asociado (lo asigna el mundo)
  }
  offsetAt(t) {
    const p = Math.sin((2 * Math.PI * t) / this.period + this.phase);
    return this.amp * Math.sin((p * Math.PI) / 2);
  }
  // Devuelve el desplazamiento aplicado en este paso.
  update(t) {
    const e = this.offsetAt(t);
    const nx = this.axis[0] * e, ny = this.axis[1] * e, nz = this.axis[2] * e;
    const d = [nx - this.dx, ny - this.dy, nz - this.dz];
    this.dx = nx; this.dy = ny; this.dz = nz;
    this.collider.translate(d[0], d[1], d[2]);
    return d;
  }
}

export class PhysicsWorld {
  constructor() {
    this.statics = [];
    this.movers = [];
    this.grid = new Map();
    this.cell = 4;
    this._stamp = 0;
    this._tmp = [];
    this.time = 0;
  }

  _key(ix, iz) { return (ix + 64) * 256 + (iz + 64); }

  addStatic(c) {
    this.statics.push(c);
    const x0 = Math.floor(c.minX / this.cell), x1 = Math.floor(c.maxX / this.cell);
    const z0 = Math.floor(c.minZ / this.cell), z1 = Math.floor(c.maxZ / this.cell);
    for (let ix = x0; ix <= x1; ix++) {
      for (let iz = z0; iz <= z1; iz++) {
        const k = this._key(ix, iz);
        let list = this.grid.get(k);
        if (!list) { list = []; this.grid.set(k, list); }
        list.push(c);
      }
    }
    return c;
  }

  addMover(m) { this.movers.push(m); return m; }

  _cands(minX, maxX, minZ, maxZ) {
    const out = this._tmp;
    out.length = 0;
    const s = ++this._stamp;
    const x0 = Math.floor(minX / this.cell), x1 = Math.floor(maxX / this.cell);
    const z0 = Math.floor(minZ / this.cell), z1 = Math.floor(maxZ / this.cell);
    for (let ix = x0; ix <= x1; ix++) {
      for (let iz = z0; iz <= z1; iz++) {
        const list = this.grid.get(this._key(ix, iz));
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const c = list[i];
          if (c._stamp !== s) { c._stamp = s; out.push(c); }
        }
      }
    }
    for (let i = 0; i < this.movers.length; i++) out.push(this.movers[i].collider);
    return out;
  }

  // Primer colisionador que se solapa con el cuerpo colocado en (x,y,z).
  overlapBody(b, x, y, z, ignore = null) {
    const r = b.radius, h = b.height;
    const cs = this._cands(x - r, x + r, z - r, z + r);
    for (let i = 0; i < cs.length; i++) {
      const c = cs[i];
      if (c === ignore) continue;
      if (x + r > c.minX + EPS && x - r < c.maxX - EPS &&
          y + h > c.minY + EPS && y < c.maxY - EPS &&
          z + r > c.minZ + EPS && z - r < c.maxZ - EPS) return c;
    }
    return null;
  }

  // Superficie justo bajo los pies (hasta `depth` por debajo o en contacto). Evita que "en el suelo" parpadee
  // cuando el cuerpo queda a menos de EPS de la superficie.
  groundProbe(b, depth) {
    const r = b.radius;
    const cs = this._cands(b.x - r, b.x + r, b.z - r, b.z + r);
    let best = null;
    for (let i = 0; i < cs.length; i++) {
      const c = cs[i];
      if (b.x + r > c.minX + EPS && b.x - r < c.maxX - EPS && b.z + r > c.minZ + EPS && b.z - r < c.maxZ - EPS &&
          c.maxY <= b.y + EPS * 2 && c.maxY >= b.y - depth && b.y < c.maxY + depth &&
          (!best || c.maxY > best.maxY)) best = c;
    }
    return best;
  }

  // Avanza las plataformas móviles y arrastra a los cuerpos que están encima.
  updateMovers(t, bodies = []) {
    this.time = t;
    for (const m of this.movers) {
      const d = m.update(t);
      if (d[0] === 0 && d[1] === 0 && d[2] === 0) continue;
      for (const b of bodies) {
        if (b.ground === m.collider) { b.x += d[0]; b.y += d[1]; b.z += d[2]; }
      }
    }
  }

  // Rayo contra cajas (cámara, línea de visión de bots). Devuelve t del primer impacto o maxT.
  raycast(ox, oy, oz, dx, dy, dz, maxT, cameraOnly = false) {
    let best = maxT;
    const test = (c) => {
      if (cameraOnly && c.noCamera) return;
      let t0 = 0, t1 = best;
      const o = [ox, oy, oz], d = [dx, dy, dz];
      const mn = [c.minX, c.minY, c.minZ], mx = [c.maxX, c.maxY, c.maxZ];
      for (let a = 0; a < 3; a++) {
        if (Math.abs(d[a]) < 1e-9) {
          if (o[a] < mn[a] || o[a] > mx[a]) return;
        } else {
          let ta = (mn[a] - o[a]) / d[a], tb = (mx[a] - o[a]) / d[a];
          if (ta > tb) { const s = ta; ta = tb; tb = s; }
          if (ta > t0) t0 = ta;
          if (tb < t1) t1 = tb;
          if (t0 > t1) return;
        }
      }
      if (t0 > 1e-6 && t0 < best) best = t0;
    };
    for (const c of this.statics) test(c);
    for (const m of this.movers) test(m.collider);
    return best;
  }
}

export class CharacterBody {
  constructor(x = 0, y = 0, z = 0) {
    this.x = x; this.y = y; this.z = z;
    this.vx = 0; this.vy = 0; this.vz = 0;
    this.radius = PHYS.radius;
    this.height = PHYS.height;
    this.onGround = false;
    this.ground = null;
    this.coyote = 0;
    this.jumpBuf = 0;
    this.cut = false;
    this.landImpact = 0; // velocidad de caída al aterrizar en este frame (0 si no aterrizó)
    this.justJumped = false;
    // Modificadores (habilidades, objetos, misiones)
    this.speedMul = 1;   // multiplica caminar/correr
    this.jumpMul = 1;    // multiplica la velocidad inicial del salto
    this.carryMul = 1;   // lastre al transportar objetos (misiones)
    this.locked = false; // capturado u oculto: ignora la entrada
    this.baseRadius = PHYS.radius; this.baseHeight = PHYS.height;
  }
  // Cambia el tamaño del cuerpo (excavador). Devuelve false si no cabe en el espacio actual.
  resize(world, radius, height) {
    const r0 = this.radius, h0 = this.height;
    this.radius = radius; this.height = height;
    if (world && (radius > r0 || height > h0) && world.overlapBody(this, this.x, this.y, this.z)) {
      this.radius = r0; this.height = h0; return false;
    }
    return true;
  }
  teleport(x, y, z) {
    this.x = x; this.y = y; this.z = z;
    this.vx = this.vy = this.vz = 0;
    this.onGround = false; this.ground = null;
  }
}

function depenetrate(world, b) {
  for (let i = 0; i < 4; i++) {
    const c = world.overlapBody(b, b.x, b.y, b.z);
    if (!c) return;
    const r = b.radius, h = b.height;
    const opts = [
      [c.maxX - (b.x - r), 0], [(b.x + r) - c.minX, 1],
      [c.maxZ - (b.z - r), 2], [(b.z + r) - c.minZ, 3],
      [c.maxY - b.y, 4], [(b.y + h) - c.minY, 5],
    ];
    let best = opts[0];
    for (const o of opts) if (o[0] < best[0]) best = o;
    switch (best[1]) {
      case 0: b.x = c.maxX + r + EPS; break;
      case 1: b.x = c.minX - r - EPS; break;
      case 2: b.z = c.maxZ + r + EPS; break;
      case 3: b.z = c.minZ - r - EPS; break;
      case 4: b.y = c.maxY + EPS; break;
      default: b.y = c.minY - h - EPS; break;
    }
  }
}

// Mueve en un eje horizontal; sube escalones bajos y desliza contra las paredes.
function moveAxis(world, b, axis, d) {
  if (d === 0) return;
  if (axis === 0) b.x += d; else b.z += d;
  for (let i = 0; i < 4; i++) {
    const c = world.overlapBody(b, b.x, b.y, b.z);
    if (!c) return;
    const rise = c.maxY - b.y;
    const stepMax = b.onGround ? PHYS.stepUp : (b.vy <= 3 ? PHYS.airStep : 0);
    if (rise > 0 && rise <= stepMax &&
        !world.overlapBody(b, b.x, c.maxY + EPS * 2, b.z, c)) {
      b.y = c.maxY + EPS * 2;
      continue;
    }
    if (axis === 0) {
      b.x = d > 0 ? c.minX - b.radius - EPS : c.maxX + b.radius + EPS;
      b.vx = 0;
    } else {
      b.z = d > 0 ? c.minZ - b.radius - EPS : c.maxZ + b.radius + EPS;
      b.vz = 0;
    }
  }
}

function moveY(world, b, dy) {
  b.y += dy;
  b.onGround = false;
  b.ground = null;
  for (let i = 0; i < 4; i++) {
    const c = world.overlapBody(b, b.x, b.y, b.z);
    if (!c) break;
    if (dy <= 0 && c.maxY - b.y <= Math.abs(dy) + 0.06) {
      b.y = c.maxY; b.vy = 0; b.onGround = true; b.ground = c;
    } else if (dy > 0 && (b.y + b.height) - c.minY <= dy + 0.06) {
      b.y = c.minY - b.height - EPS;
      if (b.vy > 0) b.vy = 0;
    } else {
      break; // solapamiento lateral: lo resuelve depenetrate en el siguiente paso
    }
  }
  if (!b.onGround && b.vy <= 0) {
    const g = world.groundProbe(b, 0.02);
    if (g && !world.overlapBody(b, b.x, g.maxY, b.z, g)) { b.y = g.maxY; b.vy = 0; b.onGround = true; b.ground = g; }
  }
}

function subStep(world, b, inp, h) {
  depenetrate(world, b);
  const wasGround = b.onGround;
  b.coyote = wasGround ? PHYS.coyote : Math.max(0, b.coyote - h);

  const sp = (inp.run ? PHYS.run : PHYS.walk) * b.speedMul * b.carryMul;
  const tx = inp.wishX * sp, tz = inp.wishZ * sp;
  const acc = (wasGround ? PHYS.accelGround : PHYS.accelAir) * h;
  let dvx = tx - b.vx, dvz = tz - b.vz;
  const dl = Math.hypot(dvx, dvz);
  if (dl > acc) { dvx *= acc / dl; dvz *= acc / dl; }
  b.vx += dvx; b.vz += dvz;

  if (b.jumpBuf > 0 && b.coyote > 0) {
    b.vy = PHYS.jumpVelocity * b.jumpMul;
    b.jumpBuf = 0; b.coyote = 0;
    b.onGround = false; b.ground = null;
    b.cut = false; b.justJumped = true;
  }
  b.jumpBuf = Math.max(0, b.jumpBuf - h);
  if (b.vy > PHYS.jumpCutVelocity && !inp.jumpHeld && !b.cut && !b.justJumped) {
    b.vy = PHYS.jumpCutVelocity; b.cut = true;
  }

  b.vy = Math.max(b.vy - PHYS.gravity * h, -PHYS.maxFall);

  moveAxis(world, b, 0, b.vx * h);
  moveAxis(world, b, 2, b.vz * h);
  const pre = b.vy;
  moveY(world, b, b.vy * h);
  if (!wasGround && b.onGround && pre < -3) b.landImpact = Math.max(b.landImpact, -pre);
}

// inp: { wishX, wishZ (dirección en mundo, módulo 0..1), run, jump (pulsación), jumpHeld }
export function stepBody(world, b, inp, dt) {
  if (b.locked) inp = { wishX: 0, wishZ: 0, run: false, jump: false, jumpHeld: false };
  let left = Math.min(dt, 0.1);
  b.landImpact = 0;
  b.justJumped = false;
  if (inp.jump) b.jumpBuf = PHYS.jumpBuffer;
  while (left > 1e-6) {
    const h = Math.min(left, PHYS.subStep);
    subStep(world, b, inp, h);
    left -= h;
  }
}
