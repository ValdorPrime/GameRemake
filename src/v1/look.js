// Versión 1: luz de atardecer, materiales con detalle y ajustes de cámara táctil.
import { fitBody, slopePose } from './body.js';
const SENS = [0.006, 0.0076, 0.0095]; // radianes por píxel: baja, media, alta

function canvasTex(T, size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
}
const grain = (x, s, n, a) => { for (let i = 0; i < n; i++) { const v = Math.random() < 0.5 ? 0 : 255; x.fillStyle = `rgba(${v},${v},${v},${Math.random() * a})`; x.fillRect(Math.random() * s, Math.random() * s, 2, 2); } };

function planks(x, s, rows, hue) {
  const h = s / rows;
  for (let r = 0; r < rows; r++) {
    for (let px = -Math.random() * s; px < s;) {
      const w = s * (0.45 + Math.random() * 0.35), l = 36 + Math.random() * 12;
      x.fillStyle = `hsl(${hue},55%,${l + 6}%)`; x.fillRect(px, r * h, w, h);
      for (let g = 0; g < 16; g++) {
        const y = r * h + Math.random() * h;
        x.strokeStyle = `rgba(60,25,5,${0.08 + Math.random() * 0.18})`; x.lineWidth = 0.5 + Math.random() * 2;
        x.beginPath(); x.moveTo(px, y); x.bezierCurveTo(px + w * 0.3, y + 6, px + w * 0.6, y - 6, px + w, y + 2); x.stroke();
      }
      x.fillStyle = 'rgba(35,14,3,.65)'; x.fillRect(px, r * h, 3, h); x.fillRect(px, r * h, w, 3);
      x.fillStyle = 'rgba(255,225,180,.25)'; x.fillRect(px, r * h + 3, w, 2);
      px += w;
    }
  }
  grain(x, s, 5000, 0.1);
}

function paint(T, mats) {
  const set = (name, tex) => { const m = mats[name]; m.map = tex; m.needsUpdate = true; };
  set('parquet', canvasTex(T, 1024, (x, s) => planks(x, s, 6, 24)));
  set('clothes', canvasTex(T, 512, (x, s) => planks(x, s, 4, 33))); // la rampa rayada pasa a ser de madera
  set('blanket', canvasTex(T, 512, (x, s) => {
    x.fillStyle = '#34489c'; x.fillRect(0, 0, s, s); grain(x, s, 14000, 0.14);
    for (const [cx, cy, r] of [[90, 90, 46], [345, 150, 34], [200, 320, 40], [440, 410, 30]]) {
      x.fillStyle = '#e9e6ff'; x.beginPath();
      for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, k = i % 2 ? r * 0.45 : r; x.lineTo(cx + Math.cos(a) * k, cy + Math.sin(a) * k); }
      x.fill();
    }
  }));
  set('wallpaper', canvasTex(T, 512, (x, s) => {
    x.fillStyle = '#c9a6c4'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < s; i += 64) { x.fillStyle = 'rgba(255,240,245,.16)'; x.fillRect(i, 0, 28, s); }
    x.fillStyle = 'rgba(255,236,214,.55)';
    for (let i = 0; i < 16; i++) { x.beginPath(); x.arc((i % 4) * 128 + 46, Math.floor(i / 4) * 128 + 40 + (i % 2) * 40, 7, 0, 7); x.fill(); }
    grain(x, s, 6000, 0.08);
  }));
}

function lights(T, game) {
  const r = game.renderer, s = game.scene;
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.3;
  s.background = new T.Color(0x3b2a48); s.fog = new T.Fog(0x4a3352, 50, 125);
  s.traverse((o) => {
    if (o.isHemisphereLight) { o.color.set(0xaab4ff); o.groundColor.set(0x8a4e3a); o.intensity = 1.6; }
    if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true;
  });
  game.sun.color.set(0xffad5c); game.sun.intensity = 2.7;
  const c = game.sun.shadow.camera; c.left = c.bottom = -22; c.right = c.top = 22; c.updateProjectionMatrix();
  game.sun.shadow.radius = 3;
  for (const [color, power, x, y, z] of [[0xff9a52, 120, 0, 17, -21], [0x8f7bff, 45, -21, 8, 6]]) {
    const l = new T.PointLight(color, power, 40, 1.7); l.position.set(x, y, z); s.add(l);
  }
}

function sensitivityMenu(cam) {
  const anchor = document.getElementById('quality-seg');
  if (!anchor || document.getElementById('sens-seg')) return;
  const box = document.createElement('div'); box.id = 'sens-seg'; box.className = anchor.className;
  box.innerHTML = '<span>Cámara</span><div></div>';
  const row = box.lastElementChild;
  let level = 1;
  try { const v = Number(localStorage.getItem('cuy-sens') ?? 1); if (SENS[v]) level = v; } catch (e) { /* sin almacenamiento */ }
  const apply = (i) => {
    cam.sensitivity = SENS[i];
    box.querySelectorAll('button').forEach((b, j) => b.classList.toggle('on', i === j));
    try { localStorage.setItem('cuy-sens', i); } catch (e) { /* idem */ }
  };
  ['Baja', 'Media', 'Alta'].forEach((text, i) => {
    const btn = document.createElement('button'); btn.textContent = text;
    btn.addEventListener('click', () => apply(i)); row.appendChild(btn);
  });
  anchor.after(box); apply(level);
}

export function applyV1(T, game) {
  paint(T, game.mats);
  lights(T, game);
  const cam = game.cam, controls = game.controls;
  cam.pitch = 0.3; cam.targetDistance = cam.distance = 5.8;
  sensitivityMenu(cam);

  const poll = controls.poll.bind(controls);
  controls.poll = (now) => {
    const out = poll(now);
    // Menos retraso: entrega además la mitad de lo que quedaba pendiente del suavizado
    const x = controls.look.dx * 0.5, y = controls.look.dy * 0.5;
    out.lookDX += x; out.lookDY += y; controls.look.dx -= x; controls.look.dy -= y;
    return out;
  };

  const update = game.update.bind(game);
  let pitch = 0, drop = 0;
  game.update = (dt) => {
    cam.autoFollow = !game.match.get('me').armed; // al apuntar, la cámara sólo la mueve el jugador
    game.cuy.carrying = game.carryingCap;
    update(dt);
    const b = game.body, root = game.cuy.root, fx = Math.sin(root.rotation.y), fz = Math.cos(root.rotation.y);
    const world = game.world.physics;
    fitBody(world, b, fx, fz); // hocico y grupa no atraviesan muebles
    const pose = slopePose(world, b, fx, fz), s = 1 - Math.exp(-12 * dt);
    const lean = game.cuy.bip > 0.5 ? 0.35 : 1; // erguido se inclina menos
    pitch += (pose.pitch * lean - pitch) * s; drop += (pose.drop - drop) * s;
    root.rotation.order = 'YXZ'; root.rotation.x = -pitch;
    root.position.set(b.x, b.y + drop, b.z);
    game.sun.position.set(b.x + 24, 25, b.z - 17); // sol bajo de la tarde: sombras largas
    if (game.carryingCap && game.cuy.torso) {
      game.cuy.root.updateMatrixWorld(true);
      game.cuy.root.localToWorld(game.capMesh.position.set(0, 1.26, 1.1));
      game.capMesh.scale.setScalar(0.5);
    } else game.capMesh.scale.setScalar(1);
  };
  cam.snap(game.body.x, game.body.y, game.body.z);
}
