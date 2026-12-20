const startButton = document.querySelector('#start');
const menu = document.querySelector('#menu');
const controls = document.querySelector('#controls');
const hud = document.querySelector('#hud');
const nameInput = document.querySelector('#playerName');

const status = document.createElement('p');
status.id = 'startupStatus';
status.hidden = true;
status.style.cssText = 'margin:14px 0 0;padding:12px;border:1px solid #e98f62;border-radius:12px;background:#2a1b1b;color:#ffe2c7;font-size:12px;white-space:pre-wrap;overflow-wrap:anywhere';
menu.querySelector('.panel').appendChild(status);

let game = null;
let starting = false;

startButton.addEventListener('click', async () => {
  if (starting) return;
  starting = true;
  startButton.disabled = true;
  startButton.textContent = 'CARGANDO HABITACIÓN...';
  status.hidden = true;

  try {
    // Importación al pulsar: cualquier fallo de descarga o inicialización
    // se captura y se muestra en pantalla, en lugar de dejar el botón inerte.
    const { Game } = await import('./core/Game.js');
    game = new Game(document.querySelector('#game'));
    game.resize();
    window.addEventListener('resize', () => game?.resize());
    game.run();

    const name = (nameInput.value || 'Cuy aventurero').trim().slice(0, 14);
    game.start(name);
    menu.hidden = true;
    controls.hidden = false;
    hud.hidden = false;
  } catch (error) {
    console.error('No se pudo iniciar GameC:', error);
    status.textContent = 'No se pudo cargar el juego. Detalle: ' +
      (error?.message || String(error)) +
      '\\nRevisa tu conexión e inténtalo de nuevo.';
    status.hidden = false;
    startButton.disabled = false;
    startButton.textContent = 'REINTENTAR';
    starting = false;
  }
});
