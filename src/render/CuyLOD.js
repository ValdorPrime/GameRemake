// Cuyes lejanos: toda su geometría visible unida en una sola malla (un draw call y una sombra).
// Los colores se toman de cada textura vértice a vértice para conservar pelaje y ropa.
const pixels = new WeakMap();

function sampler(T, map) {
  if (!map || !map.image || !map.image.getContext) return null;
  let d = pixels.get(map.image);
  if (!d) { d = map.image.getContext('2d').getImageData(0, 0, map.image.width, map.image.height); pixels.set(map.image, d); }
  const c = new T.Color(), wrap = (v) => v - Math.floor(v);
  return (u, v) => {
    const x = Math.min(d.width - 1, Math.floor(wrap(u) * d.width)), y = Math.min(d.height - 1, Math.floor((1 - wrap(v)) * d.height));
    const i = (y * d.width + x) * 4;
    return c.setRGB(d.data[i] / 255, d.data[i + 1] / 255, d.data[i + 2] / 255, T.SRGBColorSpace);
  };
}

// Postura de reposo: la foto fija nunca debe capturar un parpadeo, un salto ni una deformación
function rest(cuy) {
  cuy.body.scale.set(1, 1, 1); cuy.body.position.y = 0; cuy.body.rotation.x = 0;
  cuy.head.rotation.x = 0; cuy.eyes.scale.set(1, 1, 1);
  for (const leg of cuy.legs) { leg.rotation.x = 0; leg.position.y = 0.42; }
}

export function mergeCuy(T, cuy) {
  rest(cuy);
  cuy.root.updateMatrixWorld(true);
  const toRoot = cuy.root.matrixWorld.clone().invert(), m = new T.Matrix4(), nm = new T.Matrix3(), v = new T.Vector3();
  const pos = [], nor = [], col = [];
  const visit = (o) => {
    if (!o.visible || o.isSprite) return;
    if (o.isMesh) {
      const g = o.geometry, a = g.attributes, mat = o.material;
      m.multiplyMatrices(toRoot, o.matrixWorld); nm.getNormalMatrix(m);
      const tex = sampler(T, mat.map), idx = g.index, n = idx ? idx.count : a.position.count;
      for (let k = 0; k < n; k++) {
        const i = idx ? idx.getX(k) : k;
        v.fromBufferAttribute(a.position, i).applyMatrix4(m); pos.push(v.x, v.y, v.z);
        v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
        let r = mat.color.r, gg = mat.color.g, b = mat.color.b;
        if (mat.vertexColors && a.color) { r *= a.color.getX(i); gg *= a.color.getY(i); b *= a.color.getZ(i); }
        if (tex && a.uv) { const c = tex(a.uv.getX(i), a.uv.getY(i)); r *= c.r; gg *= c.g; b *= c.b; }
        col.push(r, gg, b);
      }
    }
    o.children.forEach(visit);
  };
  cuy.root.children.forEach(visit);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  mat.onBeforeCompile = cuy.furMat.onBeforeCompile; // mismo borde de luz que de cerca
  const mesh = new T.Mesh(geo, mat); mesh.castShadow = true; mesh.name = 'cuy-lod';
  return mesh;
}

export class CuyLOD {
  constructor(T, actors, { near = 6, maxNear = 3, tagFar = 30 } = {}) {
    this.T = T; this.near = near; this.maxNear = maxNear; this.tagFar = tagFar;
    this.items = [...actors.values()].filter((a) => a.id !== 'me').map((a) => ({ cuy: a.cuy, mesh: null, hidden: null, armed: false }));
  }

  _detail(it, on) {
    if (on) {
      if (it.hidden) { for (const [o, was] of it.hidden) o.visible = was; it.hidden = null; }
      if (it.mesh) it.mesh.visible = false;
      return;
    }
    if (it.mesh && it.armed !== it.cuy.armed) { it.mesh.geometry.dispose(); it.cuy.root.remove(it.mesh); it.mesh = null; this._detail(it, true); }
    if (!it.mesh) {
      const tilt = it.cuy.root.rotation.z; it.mesh = mergeCuy(this.T, it.cuy); it.armed = it.cuy.armed;
      it.cuy.root.rotation.z = tilt; it.cuy.root.add(it.mesh);
    }
    if (!it.hidden) {
      it.hidden = it.cuy.root.children.filter((o) => o !== it.mesh && !o.isSprite).map((o) => [o, o.visible]);
      for (const [o] of it.hidden) o.visible = false;
    }
    it.mesh.visible = true;
  }

  update(eye) {
    const order = this.items.map((it) => [it, it.cuy.root.position.distanceTo(eye)]).sort((a, b) => a[1] - b[1]);
    order.forEach(([it, d], i) => {
      this._detail(it, i < this.maxNear && d < this.near);
      for (const o of it.cuy.root.children) if (o.isSprite) o.visible = d < this.tagFar;
    });
  }
}

// Piezas diminutas (ojos, bigotes, dedos) no aportan a la sombra y sí un dibujo más
export function trimShadows(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    if (o.geometry.boundingSphere.radius < 0.45) o.castShadow = false;
  });
}
