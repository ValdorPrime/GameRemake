// Constructor del mundo: crea colisionadores y delega lo visual en un "sink" (VisualSink).
// Sin Three.js aquí: así el diseño del escenario se puede probar en Node (modo sin gráficos).
import { Collider, Mover } from '../physics/Collision.js';

export class Builder {
  constructor(physics, sink = null) {
    this.physics = physics;
    this.sink = sink;
    this.group = null; // grupo visual activo (plataformas móviles)
    this.zones = [];
    this.spawns = [];
    this.movers = [];
    this.stats = { colliders: 0 };
  }

  _o(o) { return this.group ? { ...o, group: this.group } : o; }

  // Colisionador estático (sin visual).
  collider(x0, y0, z0, x1, y1, z1, o = {}) {
    if (this.group) return null;
    const c = new Collider(x0, y0, z0, x1, y1, z1, { name: o.name, noCamera: o.noCamera });
    this.physics.addStatic(c);
    this.stats.colliders++;
    return c;
  }

  // Caja sólida: colisión + visual.
  solid(x0, y0, z0, x1, y1, z1, mat, o = {}) {
    if (o.collide !== false) this.collider(x0, y0, z0, x1, y1, z1, o);
    if (this.sink && o.visible !== false) this.sink.box(x0, y0, z0, x1, y1, z1, mat, this._o(o));
  }

  // Caja solo visual.
  deco(x0, y0, z0, x1, y1, z1, mat, o = {}) {
    if (this.sink) this.sink.box(x0, y0, z0, x1, y1, z1, mat, this._o({ radius: 0, cast: false, ...o }));
  }

  // Libro tumbado (solo visual): tapas, lomo y páginas visibles por tres lados.
  book(x0, y0, z0, x1, y1, z1, coverMat, o = {}) {
    if (!this.sink) return;
    const c = Math.min(0.06, (y1 - y0) * 0.25);
    const g = { radius: 0, cast: o.cast !== false, ...o };
    this.sink.box(x0, y1 - c, z0, x1, y1, z1, coverMat, this._o(g));
    this.sink.box(x0, y0, z0, x1, y0 + c, z1, coverMat, this._o(g));
    this.sink.box(x0, y0 + c, z0, x1, y1 - c, z0 + c * 1.6, coverMat, this._o(g)); // lomo
    this.sink.box(x0 + 0.03, y0 + c, z0 + c * 1.6, x1 - 0.03, y1 - c, z1 - 0.03, 'pages', this._o(g));
  }

  // Cilindro vertical. collide: true => caja inscrita como colisionador.
  cyl(cx, y0, cz, r, h, mat, o = {}) {
    if (o.collide) {
      const k = r * 0.85;
      this.collider(cx - k, y0, cz - k, cx + k, y0 + h, cz + k, o);
    }
    if (this.sink) this.sink.cyl(cx, y0, cz, r, h, mat, this._o(o));
  }

  beam(x0, y0, z0, x1, y1, z1, r, mat, o = {}) {
    if (this.sink) this.sink.beam(x0, y0, z0, x1, y1, z1, r, mat, this._o(o));
  }

  sphere(cx, cy, cz, rx, ry, rz, mat, o = {}) {
    if (this.sink) this.sink.sphere(cx, cy, cz, rx, ry, rz, mat, this._o(o));
  }

  // Cuña inclinada transitable (montón de ropa, rampas). highSide: '-x' | '+x' | '-z' | '+z'
  wedge(x0, x1, z0, z1, yLow, yHigh, highSide, mat, o = {}) {
    const n = o.steps || Math.ceil((yHigh - yLow) / 0.3);
    const alongX = highSide === '-x' || highSide === '+x';
    const len = alongX ? x1 - x0 : z1 - z0;
    const dn = len / n;
    const highAtStart = highSide === '-x' || highSide === '-z';
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n; // fracción recorrida desde el inicio del eje
      // La altura se mide en el centro de cada peldaño para que el colisionador siga la pendiente visible.
      const top = highAtStart ? yHigh - f * (yHigh - yLow) : yLow + f * (yHigh - yLow);
      const a = alongX ? x0 + dn * i : z0 + dn * i;
      const bnd = a + dn;
      if (alongX) this.collider(a, yLow, z0, bnd, top, z1, { name: o.name || 'rampa' });
      else this.collider(x0, yLow, a, x1, top, bnd, { name: o.name || 'rampa' });
    }
    if (this.sink) this.sink.wedge(x0, x1, z0, z1, yLow, yHigh, highSide, mat, this._o(o));
  }

  // Plataforma móvil. draw(b) dibuja su parte visual en coordenadas de la posición inicial.
  mover(cfg, draw) {
    const [x0, y0, z0] = cfg.min, [x1, y1, z1] = cfg.max;
    const c = new Collider(x0, y0, z0, x1, y1, z1, { name: cfg.name });
    const m = new Mover(c, { axis: cfg.axis, amp: cfg.amp, period: cfg.period, phase: cfg.phase || 0, name: cfg.name });
    this.physics.addMover(m);
    this.movers.push(m);
    if (this.sink) {
      m.handle = this.sink.beginGroup();
      this.group = m.handle;
      if (draw) draw(this);
      this.sink.endGroup();
      this.group = null;
    }
    return m;
  }

  zone(name, min, max, priority = 0) { this.zones.push({ name, min, max, priority }); }
  spawn(x, y, z) { this.spawns.push([x, y, z]); }
}
