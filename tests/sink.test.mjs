// Comprueba la orientación de las caras de la geometría visual (sin WebGL): node tests/sink.test.mjs
import assert from 'node:assert/strict';
import { VisualSink } from '../src/render/Sink.js';
import { createWorld } from '../src/world/World.js';
import { PhysicsWorld } from '../src/physics/Collision.js';

// THREE mínimo: sólo lo que usa VisualSink (grupos y atributos), guardando los datos en bruto.
const THREE = {
  Group: class { constructor() { this.children = []; } add(o) { this.children.push(o); } },
  BufferGeometry: class { constructor() { this.a = {}; } setAttribute(k, v) { this.a[k] = v; } setIndex(i) { this.index = i; } computeBoundingSphere() {} },
  Float32BufferAttribute: class { constructor(arr) { this.array = arr; } },
  Mesh: class { constructor(g, m) { this.geometry = g; this.material = m; this.children = []; } updateMatrix() {} },
};
const mats = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (t[k] = { userData: { tile: 6 }, name: String(k) })) });
const root = new THREE.Group();
const sink = new VisualSink(THREE, mats, root);

let tested = 0, bad = 0, degenerate = 0;
function check(label, fn) { fn(); }

// Caja con bisel, cilindro, esfera, cuñas en las cuatro orientaciones
sink.box(0, 0, 0, 4, 3, 2, 'woodLight', { radius: 0.3 });
sink.cyl(0, 0, 0, 1, 2, 'metal');
sink.sphere(0, 0, 0, 1, 1, 1, 'leaf');
for (const side of ['-x', '+x', '-z', '+z']) sink.wedge(0, 4, 0, 3, 0, 3, side, 'clothes', { steps: 10 });
// El mundo completo con el sumidero real
const world = createWorld(sink);
sink.finalize();

function visit(obj) {
  if (obj.geometry) {
    const g = obj.geometry.a, idx = obj.geometry.index;
    const P = g.position.array, N = g.normal.array;
    for (let t = 0; t < idx.length; t += 3) {
      const [a, b, c] = [idx[t], idx[t + 1], idx[t + 2]];
      const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
      const u = [P[b * 3] - ax, P[b * 3 + 1] - ay, P[b * 3 + 2] - az];
      const v = [P[c * 3] - ax, P[c * 3 + 1] - ay, P[c * 3 + 2] - az];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const len = Math.hypot(...n);
      tested++;
      if (len < 1e-9) { degenerate++; continue; }
      const dot = (n[0] * N[a * 3] + n[1] * N[a * 3 + 1] + n[2] * N[a * 3 + 2]) / len;
      if (dot < 0.05) bad++;
    }
    for (const v of P) assert.ok(Number.isFinite(v), 'vértice no finito');
  }
  for (const c of obj.children || []) visit(c);
}
visit(root);
console.log(`triángulos: ${tested}, mal orientados: ${bad}, degenerados: ${degenerate}, mallas: ${sink.stats.meshes}`);
assert.equal(bad, 0, 'hay triángulos mal orientados (caras invisibles)');
assert.ok(world.stats.colliders > 100);
console.log('ok sink');
void PhysicsWorld; void check;
