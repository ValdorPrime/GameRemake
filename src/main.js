// Punto de entrada: orquesta el flujo de pantallas. Three.js se carga bajo demanda
// para que la bienvenida y los menús aparezcan al instante y se pueda reintentar si falla la red.
import { UI } from './ui/UI.js';

const ui = new UI();
let game = null;
let THREE = null;
const $ = (id) => document.getElementById(id);

ui.show('splash');

$('btn-begin').addEventListener('click', () => ui.show('menu'));
$('btn-solo').addEventListener('click', () => ui.show('char'));
$('btn-char-back').addEventListener('click', () => ui.show('menu'));
$('btn-help').addEventListener('click', () => ui.overlay('help', true));
$('btn-help-close').addEventListener('click', () => ui.overlay('help', false));
$('btn-enter').addEventListener('click', () => enterGame());
$('btn-retry').addEventListener('click', () => enterGame());

async function enterGame() {
  ui.show('load');
  ui.startLoading();
  try {
    ui.setProgress(0.01, 'Descargando el motor 3D');
    if (!THREE) THREE = await import('three');
    const { Game } = await import('./core/Game.js');
    if (game) { location.reload(); return; }
    // Aspecto nuevo de la versión 1 (añade ?clasico a la dirección para ver el anterior)
    const v1 = !new URLSearchParams(location.search).has('clasico');
    const { applyV1 } = await import('./v1/look.js');
    if (v1) (await import('./v1/cuy.js')).installCuy();
    game = new Game(THREE, {
      canvas: $('game'),
      touchRoot: $('play'),
      onZone: (z) => ui.setZone(z),
      onFps: (f) => ui.setFps(f),
      onPause: (on) => { ui.overlay('pause', on); if (on) ui.setQualityButtons(game.quality.level); },
      onQuality: (q) => ui.setQualityButtons(q.level),
      onHud: (h) => ui.updateHud(h),
      onToast: (t) => t && ui.toast(t),
      onEnd: (r) => ui.showEnd(r),
      onDamage: () => ui.flashDamage(),
    });
    window.__game = game; // depuración y pruebas
    await game.init((f, label) => ui.setProgress(f, label), { name: ui.playerName(), typeIndex: ui.selected, forceRole: ui.role, style: ui.style });
    if (v1) applyV1(THREE, game);
    ui.setHud(ui.playerName());
    ui.stopLoading();
    ui.showPlay();
    game.start();
    ui.toast(game.myRole === 'impostor' ? 'Eres IMPOSTOR: captura a los supervivientes' : 'Eres SUPERVIVIENTE: completa las misiones');
  } catch (err) {
    console.error(err);
    game = null;
    const net = /import|fetch|network|Failed|module/i.test(String(err && err.message));
    ui.loadError(net
      ? 'No se pudo descargar el motor 3D (Three.js). Comprueba tu conexión a Internet y reintenta.'
      : 'Ocurrió un error al preparar el juego: ' + (err && err.message ? err.message : err));
  }
}

// Pausa
$('btn-resume').addEventListener('click', () => game && game.pause(false));
$('btn-respawn').addEventListener('click', () => {
  if (!game) return;
  const s = game.world.spawns[0];
  game.teleport(s[0], s[1] + 0.2, s[2]);
  game.pause(false);
});
$('btn-end-menu').addEventListener('click', () => location.reload());
$('btn-quit').addEventListener('click', () => location.reload());
document.querySelectorAll('#quality-seg button').forEach((b) => b.addEventListener('click', () => game && game.setQuality(Number(b.dataset.q))));
document.addEventListener('visibilitychange', () => { if (document.hidden && game && game.running && !game.paused) game.pause(true); });

// Pantalla completa + bloqueo en horizontal (donde el navegador lo permita)
async function toggleFullscreen() {
  const el = document.documentElement;
  try {
    if (!document.fullscreenElement) {
      await (el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: 'hide' });
      if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape').catch(() => {});
    } else {
      if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
      await document.exitFullscreen();
    }
  } catch (e) { /* algunos navegadores (iOS) no lo permiten */ }
}
const canFull = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
for (const id of ['btn-full', 'btn-full-menu']) {
  const b = document.getElementById(id);
  if (!b) continue;
  if (!canFull) b.style.display = 'none';
  else b.addEventListener('click', toggleFullscreen);
}
