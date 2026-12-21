// Materiales y texturas procedurales (canvas): sin descargas de imágenes, carga instantánea.
// Cada material guarda userData.tile = unidades de mundo por repetición de textura.
import { rng } from '../world/Props.js';

function canvas(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d')];
}
const hex = (n) => '#' + n.toString(16).padStart(6, '0');

function noise(ctx, size, seed, amount = 18, density = 0.6) {
  const r = rng(seed);
  const n = Math.floor(size * size * density * 0.06);
  for (let i = 0; i < n; i++) {
    const v = Math.floor(r() * 255);
    ctx.fillStyle = `rgba(${v},${v},${v},${(r() * amount) / 255})`;
    ctx.fillRect(r() * size, r() * size, 1 + r() * 2, 1 + r() * 2);
  }
}

const painters = {
  parquet(ctx, S) {
    const r = rng(3), rows = 4, h = S / rows;
    for (let y = 0; y < rows; y++) {
      let x = -r() * S * 0.5;
      while (x < S) {
        const w = S * (0.4 + r() * 0.3), l = 150 + Math.floor(r() * 40);
        ctx.fillStyle = `rgb(${l + 40},${l - 10},${l - 60})`;
        ctx.fillRect(x, y * h, w, h);
        ctx.strokeStyle = 'rgba(50,25,8,.55)'; ctx.lineWidth = 2; ctx.strokeRect(x, y * h, w, h);
        for (let g = 0; g < 7; g++) {
          ctx.strokeStyle = `rgba(90,45,15,${0.08 + r() * 0.12})`; ctx.lineWidth = 1;
          const gy = y * h + r() * h; ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy + (r() - 0.5) * 3); ctx.stroke();
        }
        x += w;
      }
    }
  },
  wallpaper(ctx, S) {
    ctx.fillStyle = '#cfe3dc'; ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.35)' : 'rgba(120,170,160,.25)'; ctx.fillRect((i * S) / 4, 0, S / 8, S); }
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { ctx.beginPath(); ctx.arc(x * S / 4 + S / 8, y * S / 4 + S / 8 + (x % 2) * 18, 6, 0, 7); ctx.fill(); }
    noise(ctx, S, 4, 10);
  },
  wood(ctx, S, base, dark) {
    ctx.fillStyle = base; ctx.fillRect(0, 0, S, S);
    const r = rng(base.length + dark);
    for (let i = 0; i < 46; i++) {
      ctx.strokeStyle = `rgba(${dark},${dark * 0.55},${dark * 0.25},${0.08 + r() * 0.2})`; ctx.lineWidth = 1 + r() * 2;
      ctx.beginPath(); let y = r() * S; ctx.moveTo(0, y);
      for (let x = 0; x <= S; x += 32) ctx.lineTo(x, y + Math.sin(x * 0.03 + i) * 4 + (r() - 0.5) * 2);
      ctx.stroke();
    }
  },
  cardboard(ctx, S) {
    ctx.fillStyle = '#c59a62'; ctx.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 6) { ctx.fillStyle = `rgba(110,70,30,${y % 12 ? 0.1 : 0.2})`; ctx.fillRect(0, y, S, 2); }
    noise(ctx, S, 9, 30);
  },
  fabricStripe(ctx, S, a, b) {
    ctx.fillStyle = a; ctx.fillRect(0, 0, S, S); ctx.fillStyle = b;
    for (let x = 0; x < S; x += 32) ctx.fillRect(x, 0, 16, S);
    noise(ctx, S, 11, 22);
  },
  plaid(ctx, S) {
    ctx.fillStyle = '#b03a3a'; ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = 'rgba(20,10,10,.45)';
    for (let i = 0; i < S; i += 64) { ctx.fillRect(i, 0, 14, S); ctx.fillRect(0, i, S, 14); }
    ctx.fillStyle = 'rgba(255,220,200,.3)';
    for (let i = 32; i < S; i += 64) { ctx.fillRect(i, 0, 4, S); ctx.fillRect(0, i, S, 4); }
    noise(ctx, S, 12, 25);
  },
  clothes(ctx, S) {
    const r = rng(14), cols = ['#5b7bd5', '#d55b7b', '#e7c25a', '#6ec48a', '#9b6ad5', '#e98b4d'];
    for (let i = 0; i < 26; i++) { ctx.fillStyle = cols[i % cols.length]; ctx.beginPath(); ctx.ellipse(r() * S, r() * S, 30 + r() * 40, 14 + r() * 24, r() * 3, 0, 7); ctx.fill(); }
    noise(ctx, S, 15, 25);
  },
  rug(ctx, S) {
    ctx.fillStyle = '#7a2e3a'; ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = '#e8c27a'; ctx.lineWidth = 10; ctx.strokeRect(14, 14, S - 28, S - 28);
    ctx.strokeStyle = '#2f5d6b'; ctx.lineWidth = 6; ctx.strokeRect(34, 34, S - 68, S - 68);
    ctx.fillStyle = '#e8c27a'; ctx.save(); ctx.translate(S / 2, S / 2); ctx.rotate(Math.PI / 4); ctx.fillRect(-46, -46, 92, 92); ctx.restore();
    ctx.fillStyle = '#2f5d6b'; ctx.beginPath(); ctx.arc(S / 2, S / 2, 30, 0, 7); ctx.fill();
    noise(ctx, S, 16, 30);
  },
  poster(ctx, S, kind) {
    const g = ctx.createLinearGradient(0, 0, 0, S);
    if (kind === 1) { g.addColorStop(0, '#0b1030'); g.addColorStop(1, '#2d2a6e'); } else if (kind === 2) { g.addColorStop(0, '#ffb86b'); g.addColorStop(1, '#ff6b6b'); } else { g.addColorStop(0, '#6bd5c1'); g.addColorStop(1, '#2d6fa8'); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    if (kind === 1) { const r = rng(2); ctx.fillStyle = '#fff'; for (let i = 0; i < 40; i++) ctx.fillRect(r() * S, r() * S, 2, 2); ctx.fillStyle = '#e6b85c'; ctx.beginPath(); ctx.arc(S * .55, S * .5, S * .22, 0, 7); ctx.fill(); ctx.strokeStyle = '#d9d2ff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(S * .55, S * .5, S * .36, S * .08, -0.4, 0, 7); ctx.stroke(); }
    else if (kind === 2) { ctx.fillStyle = '#3b2a4a'; ctx.beginPath(); ctx.moveTo(0, S); ctx.lineTo(S * .35, S * .4); ctx.lineTo(S * .6, S * .7); ctx.lineTo(S * .8, S * .5); ctx.lineTo(S, S); ctx.fill(); ctx.fillStyle = '#fff3c2'; ctx.beginPath(); ctx.arc(S * .72, S * .28, S * .1, 0, 7); ctx.fill(); }
    else { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(S / 2, S * .56, S * .26, S * .2, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#c98a55'; ctx.beginPath(); ctx.ellipse(S * .42, S * .5, S * .1, S * .09, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#222'; ctx.fillRect(S * .6, S * .5, 8, 8); }
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 8; ctx.strokeRect(4, 4, S - 8, S - 8);
  },
  sky(ctx, S) {
    const g = ctx.createLinearGradient(0, 0, 0, S); g.addColorStop(0, '#79b6ea'); g.addColorStop(1, '#d8efff');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (const [x, y, w] of [[40, 70, 50], [150, 120, 70], [90, 190, 55]]) { for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(x + k * w * 0.3, y + (k % 2) * 6, w * 0.3, 0, 7); ctx.fill(); } }
  },
  pages(ctx, S) { ctx.fillStyle = '#f4ead2'; ctx.fillRect(0, 0, S, S); ctx.fillStyle = 'rgba(120,100,60,.25)'; for (let y = 0; y < S; y += 6) ctx.fillRect(0, y, S, 1); },
  cover(ctx, S, c) { const g = ctx.createLinearGradient(0, 0, S, S); g.addColorStop(0, c); g.addColorStop(1, '#00000055'); ctx.fillStyle = c; ctx.fillRect(0, 0, S, S); ctx.fillStyle = g; ctx.fillRect(0, 0, S, S); ctx.strokeStyle = 'rgba(255,230,170,.5)'; ctx.lineWidth = 5; ctx.strokeRect(10, 10, S - 20, S - 20); noise(ctx, S, 17, 20); },
  keyboard(ctx, S) { ctx.fillStyle = '#2c2f36'; ctx.fillRect(0, 0, S, S); ctx.fillStyle = '#4b505c'; for (let y = 0; y < 6; y++) for (let x = 0; x < 16; x++) ctx.fillRect(6 + x * (S - 12) / 16, 6 + y * (S - 12) / 6, (S - 12) / 16 - 3, (S - 12) / 6 - 3); },
  screen(ctx, S) { const g = ctx.createLinearGradient(0, 0, S, S); g.addColorStop(0, '#3a7bd5'); g.addColorStop(1, '#00d2ff'); ctx.fillStyle = g; ctx.fillRect(0, 0, S, S); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(20, 30, S * .5, 10); ctx.fillRect(20, 54, S * .35, 10); ctx.fillRect(20, 78, S * .45, 10); },
  weave(ctx, S) { ctx.fillStyle = '#b98a4e'; ctx.fillRect(0, 0, S, S); for (let y = 0; y < S; y += 12) for (let x = 0; x < S; x += 12) { ctx.fillStyle = ((x + y) / 12) % 2 ? '#a07840' : '#c99a5e'; ctx.fillRect(x, y, 11, 11); } },
  hay(ctx, S) { ctx.fillStyle = '#d7b85b'; ctx.fillRect(0, 0, S, S); const r = rng(8); for (let i = 0; i < 160; i++) { ctx.strokeStyle = `rgba(${150 + r() * 80},${120 + r() * 60},40,.7)`; ctx.lineWidth = 2; ctx.beginPath(); const x = r() * S, y = r() * S; ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.5) * 50, y + (r() - 0.5) * 50); ctx.stroke(); } },
  sawdust(ctx, S) { ctx.fillStyle = '#e4cfa0'; ctx.fillRect(0, 0, S, S); noise(ctx, S, 21, 70, 1.5); },
  toyChest(ctx, S) { ctx.fillStyle = '#2f6fd6'; ctx.fillRect(0, 0, S, S); ctx.fillStyle = '#e8c23a'; for (let i = 0; i < 4; i++) ctx.fillRect(0, i * S / 4 + 8, S, 10); noise(ctx, S, 22, 20); },
};

export function createMaterials(THREE) {
  const mats = {};
  const tex = (draw, size = 128, repeat = true) => {
    const [c, ctx] = canvas(size); draw(ctx, size);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };
  const lam = (name, { color = 0xffffff, map = null, tile = 6, emissive = 0, emissiveIntensity = 1 } = {}) => {
    const m = new THREE.MeshLambertMaterial({ color, map, vertexColors: true, emissive, emissiveIntensity });
    m.userData.tile = tile; mats[name] = m; return m;
  };
  const basic = (name, opts) => { const m = new THREE.MeshBasicMaterial({ vertexColors: true, ...opts }); m.userData.tile = opts.tile || 6; mats[name] = m; return m; };

  lam('parquet', { map: tex(painters.parquet, 512), tile: 9 });
  lam('ceiling', { color: 0xf3efe6 });
  lam('wallpaper', { map: tex(painters.wallpaper, 128), tile: 10 });
  lam('woodLight', { map: tex((c, s) => painters.wood(c, s, '#d8b078', 130), 128), tile: 8 });
  lam('woodDark', { map: tex((c, s) => painters.wood(c, s, '#7a4a2a', 40), 128), tile: 8 });
  basic('glass', { color: 0xbfe3ff, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide });
  basic('sky', { map: tex(painters.sky, 128, false) });
  lam('metal', { color: 0x9aa3ad });
  lam('cageMetal', { color: 0xc9ced6, emissive: 0x20242a });
  basic('glow', { color: 0xfff1b8 });
  for (let i = 1; i <= 3; i++) lam('poster' + i, { map: tex((c, s) => painters.poster(c, s, i), 128, false) });
  lam('rug', { map: tex(painters.rug, 128, false) });
  lam('mattress', { map: tex((c, s) => painters.fabricStripe(c, s, '#eaf0f6', '#cfdcea'), 128), tile: 6 });
  lam('pillow', { map: tex((c, s) => { c.fillStyle = '#f5f1ea'; c.fillRect(0, 0, s, s); noise(c, s, 31, 25); }, 64), tile: 6 });
  lam('blanket', { map: tex(painters.plaid, 128), tile: 6 });
  lam('clothes', { map: tex(painters.clothes, 128), tile: 5 });
  lam('cardboard', { map: tex(painters.cardboard, 128), tile: 6 });
  lam('tape', { color: 0xe7d8aa });
  lam('toyChest', { map: tex(painters.toyChest, 64), tile: 6 });
  lam('pages', { map: tex(painters.pages, 64), tile: 2 });
  const covers = ['#b8433c', '#3d6fb3', '#3f8f5a', '#d6a73a', '#7b4aa0', '#d97a3a', '#2f8f9d', '#a04a6f'];
  covers.forEach((c, i) => lam('cover' + i, { map: tex((ctx, s) => painters.cover(ctx, s, c), 64), tile: 3 }));
  lam('terracotta', { color: 0xc4663a });
  lam('soil', { color: 0x4a3322 });
  lam('leaf', { color: 0x4fae5a });
  lam('lampShade', { color: 0xffe3a0, emissive: 0xffc860, emissiveIntensity: 0.55 });
  lam('mug', { color: 0xf1f1f1 });
  lam('keyboard', { map: tex(painters.keyboard, 128, false) });
  lam('plastic', { color: 0xdfe3ea });
  basic('screen', { map: tex(painters.screen, 128, false) });
  lam('chairSeat', { color: 0x37404e });
  lam('leather', { color: 0x6b4426 });
  lam('basket', { map: tex(painters.weave, 64), tile: 4 });
  lam('shoebox', { color: 0xe08a3a });
  lam('tray', { color: 0x3b86c4 });
  lam('sawdust', { map: tex(painters.sawdust, 64), tile: 6 });
  lam('hay', { map: tex(painters.hay, 64), tile: 4 });
  lam('ballRed', { color: 0xd2342f });
  lam('tire', { color: 0x1f2024 });
  // Cuyes
  lam('furBase', { color: 0xffffff });
  lam('whisk', { color: 0xf4efe6, emissive: 0x6a645a });
  for (const [n, c] of Object.entries({ furCream: 0xf0d9b0, furBrown: 0x9a6a3e, furWhite: 0xfaf3e8, furBlack: 0x3a3028, furGinger: 0xd98a3a, furGrey: 0x8e8a86, pink: 0xf0a8a8, eye: 0x15110f, nose: 0x6b3b3b, tooth: 0xfff6d8 })) lam(n, { color: c });
  return mats;
}
